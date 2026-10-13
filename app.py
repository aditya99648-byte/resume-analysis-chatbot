from __future__ import annotations

import pandas as pd
import streamlit as st

from database import init_db, load_analyses, load_analysis, save_analysis, upsert_user
from resume_analyzer import analyze_resume, extract_text_from_upload


st.set_page_config(page_title="AI Resume Analyzer", page_icon="resume", layout="wide")
init_db()


def main() -> None:
    st.title("AI-Powered Resume Analyzer")
    st.caption("Extract resume text, detect skills, compare against job descriptions, store results in SQL, and prepare for interviews.")

    analyze_tab, history_tab, dashboard_tab = st.tabs(["Analyze", "History", "Dashboard"])
    with analyze_tab:
        render_analyzer()
    with history_tab:
        render_history()
    with dashboard_tab:
        render_dashboard()


def render_analyzer() -> None:
    left, right = st.columns([0.42, 0.58], gap="large")

    with left:
        st.subheader("Candidate")
        name = st.text_input("Name", value="Demo Candidate")
        email = st.text_input("Email", value="demo@example.com")
        target_role = st.text_input("Target role", value="Data Analyst")
        uploaded_file = st.file_uploader("Upload resume", type=["pdf", "docx", "txt", "md", "csv"])
        pasted_resume = st.text_area("Or paste resume text", height=260)
        job_description = st.text_area(
            "Job description",
            height=220,
            value="We need a Data Analyst with SQL, Python, Excel, Power BI, statistics, communication, and dashboarding experience.",
        )
        run_analysis = st.button("Analyze Resume", type="primary", use_container_width=True)

    with right:
        if not run_analysis:
            st.info("Upload or paste a resume, add the job description, then run the analysis.")
            return

        try:
            resume_text = extract_text_from_upload(uploaded_file) if uploaded_file else pasted_resume
        except ValueError as exc:
            st.error(str(exc))
            return

        if not resume_text.strip():
            st.error("Please upload a resume or paste resume text.")
            return

        result = analyze_resume(resume_text, job_description, target_role)
        user_id = upsert_user(name, email)
        analysis_id = save_analysis(user_id, target_role, resume_text, job_description, result.as_dict())
        st.success(f"Analysis saved to SQL with ID #{analysis_id}.")
        render_result(result.as_dict())


def render_result(result: dict) -> None:
    metric_cols = st.columns(4)
    metric_cols[0].metric("Resume score", f"{result['score']}/100")
    metric_cols[1].metric("Matched skills", len(result["matched_skills"]))
    metric_cols[2].metric("Missing skills", len(result["missing_skills"]))
    metric_cols[3].metric("Interview questions", len(result["interview_questions"]))

    st.progress(result["score"] / 100)
    st.write(result["ai_summary"])

    a, b = st.columns(2, gap="large")
    with a:
        st.subheader("Detected Technical Skills")
        st.write(", ".join(result["technical_skills"]) or "No technical skills detected.")
        st.subheader("Strengths")
        for item in result["strengths"]:
            st.write(f"- {item}")
    with b:
        st.subheader("Detected Soft Skills")
        st.write(", ".join(result["soft_skills"]) or "No soft skills detected.")
        st.subheader("Improvements")
        for item in result["improvements"]:
            st.write(f"- {item}")

    st.subheader("Skill Gap")
    gap_frame = pd.DataFrame(
        {
            "Skill": result["job_skills"],
            "Status": ["Matched" if skill in result["matched_skills"] else "Missing" for skill in result["job_skills"]],
        }
    )
    st.dataframe(gap_frame, hide_index=True, use_container_width=True)

    st.subheader("Recommended Learning Resources")
    if result["resources"]:
        for resource in result["resources"]:
            st.markdown(f"- **{resource['skill']}**: [{resource['title']}]({resource['url']})")
    else:
        st.write("No urgent learning gaps found.")

    st.subheader("Generated Interview Questions")
    for index, question in enumerate(result["interview_questions"], start=1):
        st.write(f"{index}. {question}")


def render_history() -> None:
    frame = load_analyses(200)
    if frame.empty:
        st.info("No saved analyses yet.")
        return

    st.dataframe(
        frame.assign(
            technical_skills=frame["technical_skills"].apply(lambda values: ", ".join(values)),
            soft_skills=frame["soft_skills"].apply(lambda values: ", ".join(values)),
            matched_skills=frame["matched_skills"].apply(lambda values: ", ".join(values)),
            missing_skills=frame["missing_skills"].apply(lambda values: ", ".join(values)),
        ),
        hide_index=True,
        use_container_width=True,
    )

    selected_id = st.number_input("Open saved analysis ID", min_value=1, step=1)
    if st.button("Load Analysis"):
        record = load_analysis(int(selected_id))
        if record:
            st.subheader(f"Analysis #{record['id']} for {record['name']}")
            render_result(record)
        else:
            st.warning("No analysis found with that ID.")


def render_dashboard() -> None:
    frame = load_analyses(500)
    if frame.empty:
        st.info("Analyze at least one resume to populate the dashboard.")
        return

    col1, col2, col3 = st.columns(3)
    col1.metric("Total analyses", len(frame))
    col2.metric("Average score", f"{frame['score'].mean():.1f}")
    col3.metric("Top score", int(frame["score"].max()))

    st.subheader("Scores by Target Role")
    role_scores = frame.groupby("target_role", as_index=False)["score"].mean().sort_values("score", ascending=False)
    st.bar_chart(role_scores, x="target_role", y="score", use_container_width=True)

    st.subheader("Most Common Missing Skills")
    missing_counts = count_list_values(frame["missing_skills"])
    if not missing_counts.empty:
        st.bar_chart(missing_counts.head(15), x="Skill", y="Count", use_container_width=True)
    else:
        st.write("No missing skills recorded.")

    st.subheader("Recent SQL Records")
    st.dataframe(frame[["id", "name", "email", "target_role", "score", "created_at"]], hide_index=True, use_container_width=True)


def count_list_values(series: pd.Series) -> pd.DataFrame:
    counts: dict[str, int] = {}
    for values in series:
        for value in values:
            counts[value] = counts.get(value, 0) + 1
    if not counts:
        return pd.DataFrame(columns=["Skill", "Count"])
    return pd.DataFrame([{"Skill": key, "Count": value} for key, value in counts.items()]).sort_values("Count", ascending=False)


if __name__ == "__main__":
    main()
