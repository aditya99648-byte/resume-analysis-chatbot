from __future__ import annotations

import json
import os
import re
import urllib.error
import urllib.request
from dataclasses import dataclass
from io import BytesIO
from typing import Iterable


TECHNICAL_SKILLS = {
    "Programming": [
        "Python",
        "Java",
        "JavaScript",
        "TypeScript",
        "C++",
        "C#",
        "Go",
        "Ruby",
        "PHP",
        "R",
        "SQL",
        "HTML",
        "CSS",
    ],
    "Data & AI": [
        "Machine Learning",
        "Deep Learning",
        "NLP",
        "Natural Language Processing",
        "Computer Vision",
        "Pandas",
        "NumPy",
        "Scikit-learn",
        "TensorFlow",
        "PyTorch",
        "LangChain",
        "RAG",
        "Vector Databases",
        "Tableau",
        "Power BI",
        "Excel",
        "Statistics",
    ],
    "Backend & Cloud": [
        "Node.js",
        "Express",
        "Django",
        "Flask",
        "FastAPI",
        "Spring Boot",
        "REST API",
        "GraphQL",
        "Microservices",
        "Docker",
        "Kubernetes",
        "AWS",
        "Azure",
        "GCP",
        "CI/CD",
        "Git",
        "Linux",
    ],
    "Databases": [
        "SQLite",
        "PostgreSQL",
        "MySQL",
        "MongoDB",
        "Redis",
        "Oracle",
        "ETL",
        "Data Warehousing",
    ],
    "Frontend": [
        "React",
        "Angular",
        "Vue",
        "Next.js",
        "Streamlit",
        "Tailwind",
        "Bootstrap",
        "Accessibility",
    ],
}

SOFT_SKILLS = [
    "Communication",
    "Leadership",
    "Problem Solving",
    "Critical Thinking",
    "Teamwork",
    "Collaboration",
    "Adaptability",
    "Time Management",
    "Creativity",
    "Presentation",
    "Stakeholder Management",
    "Mentoring",
    "Ownership",
    "Analytical Thinking",
]

LEARNING_RESOURCES = {
    "Python": ("Python for Everybody", "https://www.py4e.com/"),
    "SQL": ("SQLBolt Interactive SQL", "https://sqlbolt.com/"),
    "Machine Learning": ("Google Machine Learning Crash Course", "https://developers.google.com/machine-learning/crash-course"),
    "NLP": ("Hugging Face NLP Course", "https://huggingface.co/learn/nlp-course"),
    "Natural Language Processing": ("Hugging Face NLP Course", "https://huggingface.co/learn/nlp-course"),
    "React": ("React Official Learn", "https://react.dev/learn"),
    "JavaScript": ("MDN JavaScript Guide", "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide"),
    "TypeScript": ("TypeScript Handbook", "https://www.typescriptlang.org/docs/"),
    "Docker": ("Docker Get Started", "https://docs.docker.com/get-started/"),
    "AWS": ("AWS Skill Builder", "https://skillbuilder.aws/"),
    "Git": ("GitHub Git Handbook", "https://guides.github.com/introduction/git-handbook/"),
    "Power BI": ("Microsoft Power BI Learning", "https://learn.microsoft.com/en-us/training/powerplatform/power-bi"),
    "Tableau": ("Tableau Free Training", "https://www.tableau.com/learn/training"),
    "Streamlit": ("Streamlit Documentation", "https://docs.streamlit.io/"),
    "FastAPI": ("FastAPI Tutorial", "https://fastapi.tiangolo.com/tutorial/"),
    "Communication": ("Coursera Communication Skills", "https://www.coursera.org/courses?query=communication%20skills"),
    "Leadership": ("edX Leadership Courses", "https://www.edx.org/learn/leadership"),
}


@dataclass
class AnalysisResult:
    score: int
    technical_skills: list[str]
    soft_skills: list[str]
    job_skills: list[str]
    matched_skills: list[str]
    missing_skills: list[str]
    strengths: list[str]
    improvements: list[str]
    resources: list[dict[str, str]]
    interview_questions: list[str]
    ai_summary: str

    def as_dict(self) -> dict:
        return {
            "score": self.score,
            "technical_skills": self.technical_skills,
            "soft_skills": self.soft_skills,
            "job_skills": self.job_skills,
            "matched_skills": self.matched_skills,
            "missing_skills": self.missing_skills,
            "strengths": self.strengths,
            "improvements": self.improvements,
            "resources": self.resources,
            "interview_questions": self.interview_questions,
            "ai_summary": self.ai_summary,
        }


def extract_text_from_upload(uploaded_file) -> str:
    name = uploaded_file.name.lower()
    raw = uploaded_file.getvalue()

    if name.endswith(".pdf"):
        return _extract_pdf_text(raw)
    if name.endswith(".docx"):
        return _extract_docx_text(raw)
    if name.endswith((".txt", ".md", ".csv")):
        return raw.decode("utf-8", errors="ignore")

    raise ValueError("Unsupported file type. Upload PDF, DOCX, TXT, MD, or CSV.")


def analyze_resume(resume_text: str, job_description: str, target_role: str = "") -> AnalysisResult:
    resume_text = clean_text(resume_text)
    job_description = clean_text(job_description)
    role_text = clean_text(target_role)

    technical_skills = extract_skills(resume_text, flatten_skills(TECHNICAL_SKILLS))
    soft_skills = extract_skills(resume_text, SOFT_SKILLS)
    job_skills = extract_skills(f"{role_text} {job_description}", flatten_skills(TECHNICAL_SKILLS) + SOFT_SKILLS)

    if not job_skills:
        job_skills = infer_role_skills(role_text)

    matched = sorted({skill for skill in job_skills if skill in technical_skills or skill in soft_skills})
    missing = sorted({skill for skill in job_skills if skill not in matched})
    score = calculate_score(resume_text, technical_skills, soft_skills, job_skills, matched)
    strengths = build_strengths(resume_text, technical_skills, soft_skills, matched, score)
    improvements = build_improvements(resume_text, missing, job_description)
    resources = recommend_resources(missing)
    questions = generate_interview_questions(sorted(set(technical_skills + soft_skills + matched)), target_role)
    ai_summary = maybe_generate_ai_summary(resume_text, job_description, target_role, score, matched, missing)

    return AnalysisResult(
        score=score,
        technical_skills=technical_skills,
        soft_skills=soft_skills,
        job_skills=job_skills,
        matched_skills=matched,
        missing_skills=missing,
        strengths=strengths,
        improvements=improvements,
        resources=resources,
        interview_questions=questions,
        ai_summary=ai_summary,
    )


def clean_text(text: str) -> str:
    return re.sub(r"\s+", " ", text or "").strip()


def flatten_skills(skill_groups: dict[str, list[str]]) -> list[str]:
    return [skill for skills in skill_groups.values() for skill in skills]


def extract_skills(text: str, skills: Iterable[str]) -> list[str]:
    found = []
    normalized = normalize(text)
    aliases = {
        "Node.js": ["nodejs", "node js"],
        "Next.js": ["nextjs", "next js"],
        "Scikit-learn": ["sklearn", "scikit learn"],
        "REST API": ["rest", "restful api", "apis"],
        "CI/CD": ["ci cd", "continuous integration", "continuous deployment"],
        "C++": ["c++", "cpp"],
        "C#": ["c#", "c sharp"],
        "NLP": ["nlp", "natural language processing"],
        "Power BI": ["powerbi", "power bi"],
        "GCP": ["google cloud", "google cloud platform"],
    }

    for skill in skills:
        candidates = [skill.lower(), normalize(skill), *aliases.get(skill, [])]
        if any(_contains_skill(normalized, candidate) for candidate in candidates):
            found.append(skill)

    return sorted(dict.fromkeys(found))


def normalize(text: str) -> str:
    return re.sub(r"[^a-z0-9+#.\s/-]", " ", text.lower())


def _contains_skill(text: str, skill: str) -> bool:
    escaped = re.escape(skill.lower()).replace("\\ ", r"\s+")
    return re.search(rf"(^|[^a-z0-9]){escaped}([^a-z0-9]|$)", text) is not None


def infer_role_skills(role_text: str) -> list[str]:
    role = normalize(role_text)
    role_map = {
        "data analyst": ["SQL", "Excel", "Python", "Tableau", "Power BI", "Statistics", "Communication"],
        "data scientist": ["Python", "SQL", "Machine Learning", "Statistics", "Pandas", "Scikit-learn", "Communication"],
        "ai engineer": ["Python", "Machine Learning", "Deep Learning", "NLP", "PyTorch", "TensorFlow", "Docker"],
        "frontend": ["HTML", "CSS", "JavaScript", "React", "TypeScript", "Accessibility", "Git"],
        "backend": ["Python", "Java", "SQL", "REST API", "Docker", "AWS", "Git"],
        "full stack": ["JavaScript", "React", "Node.js", "SQL", "REST API", "Git", "Docker"],
        "java": ["Java", "Spring Boot", "SQL", "REST API", "Microservices", "Git"],
    }
    for keyword, skills in role_map.items():
        if keyword in role:
            return skills
    return ["Communication", "Problem Solving", "SQL", "Git", "Excel", "Presentation"]


def calculate_score(
    resume_text: str,
    technical_skills: list[str],
    soft_skills: list[str],
    job_skills: list[str],
    matched: list[str],
) -> int:
    text = normalize(resume_text)
    score = 20
    checks = [
        ("@", 7),
        ("linkedin", 5),
        ("github", 5),
        ("summary", 7),
        ("experience", 10),
        ("project", 10),
        ("education", 7),
        ("certification", 5),
    ]
    score += sum(points for keyword, points in checks if keyword in text)
    if re.search(r"\d+%|\d+x|\$?\d+[km]?\+?", text):
        score += 12
    score += min(18, len(technical_skills) * 3)
    score += min(8, len(soft_skills) * 2)

    if job_skills:
        score += round((len(matched) / len(job_skills)) * 26)
    else:
        score += 10

    if len(resume_text) > 1200:
        score += 6

    return max(0, min(100, score))


def build_strengths(
    resume_text: str,
    technical_skills: list[str],
    soft_skills: list[str],
    matched: list[str],
    score: int,
) -> list[str]:
    strengths = []
    if matched:
        strengths.append(f"Matches {len(matched)} job requirement(s): {', '.join(matched[:8])}.")
    if technical_skills:
        strengths.append(f"Shows technical breadth across {len(technical_skills)} detected skill(s).")
    if soft_skills:
        strengths.append(f"Includes soft skills such as {', '.join(soft_skills[:4])}.")
    if re.search(r"\d+%|\d+x|\$?\d+[km]?\+?", resume_text.lower()):
        strengths.append("Uses measurable outcomes, which improves recruiter confidence.")
    if score >= 80:
        strengths.append("Overall profile is strongly aligned with the target job description.")
    return strengths or ["The resume has enough content to begin building a targeted application profile."]


def build_improvements(resume_text: str, missing: list[str], job_description: str) -> list[str]:
    text = normalize(resume_text)
    improvements = []
    if missing:
        improvements.append(f"Add evidence for missing job skills: {', '.join(missing[:10])}.")
    if "summary" not in text and "profile" not in text:
        improvements.append("Add a 3-4 line summary that mirrors the target role and strongest skills.")
    if not re.search(r"\d+%|\d+x|\$?\d+[km]?\+?", text):
        improvements.append("Rewrite project or experience bullets with measurable results.")
    if "github" not in text and "portfolio" not in text:
        improvements.append("Include GitHub, portfolio, or deployed project links where relevant.")
    if job_description and len(job_description.split()) > 30 and not missing:
        improvements.append("Keep tailoring keyword phrasing to each job posting before applying.")
    return improvements or ["Resume is well aligned. Focus on concise wording and proof of impact."]


def recommend_resources(missing_skills: list[str]) -> list[dict[str, str]]:
    resources = []
    for skill in missing_skills[:8]:
        title, url = LEARNING_RESOURCES.get(
            skill,
            (f"{skill} beginner learning path", f"https://www.coursera.org/search?query={skill.replace(' ', '%20')}"),
        )
        resources.append({"skill": skill, "title": title, "url": url})
    return resources


def generate_interview_questions(skills: list[str], target_role: str = "") -> list[str]:
    selected = skills[:10] or infer_role_skills(target_role)
    questions = []
    for skill in selected:
        if skill in SOFT_SKILLS:
            questions.append(f"Tell me about a time you demonstrated {skill.lower()} under pressure.")
        else:
            questions.append(f"How have you used {skill} in a real project, and what trade-offs did you handle?")
    questions.extend(
        [
            "Walk me through the most impactful project on your resume.",
            "Which skill gap are you currently improving, and how are you measuring progress?",
        ]
    )
    return questions[:12]


def maybe_generate_ai_summary(
    resume_text: str,
    job_description: str,
    target_role: str,
    score: int,
    matched: list[str],
    missing: list[str],
) -> str:
    if os.getenv("GEMINI_API_KEY"):
        return generate_gemini_summary(resume_text, job_description, target_role, score, matched, missing)

    if not os.getenv("OPENAI_API_KEY"):
        return "AI summary is disabled because GEMINI_API_KEY or OPENAI_API_KEY is not set. Deterministic NLP analysis was used."

    try:
        from openai import OpenAI

        client = OpenAI()
        prompt = {
            "target_role": target_role,
            "score": score,
            "matched_skills": matched,
            "missing_skills": missing,
            "resume_excerpt": resume_text[:2500],
            "job_description_excerpt": job_description[:2000],
        }
        response = client.responses.create(
            model=os.getenv("OPENAI_MODEL", "gpt-4.1-mini"),
            input=[
                {
                    "role": "system",
                    "content": "You are a concise resume coach. Summarize fit, risks, and next actions in 4 sentences.",
                },
                {"role": "user", "content": json.dumps(prompt)},
            ],
        )
        return response.output_text.strip()
    except Exception as exc:
        return f"AI summary could not be generated: {exc}. Deterministic NLP analysis was used."


def generate_gemini_summary(
    resume_text: str,
    job_description: str,
    target_role: str,
    score: int,
    matched: list[str],
    missing: list[str],
) -> str:
    model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    payload = {
        "contents": [
            {
                "role": "user",
                "parts": [
                    {
                        "text": (
                            "You are a concise resume coach. Summarize fit, risks, and next actions in 4 sentences.\n\n"
                            + json.dumps(
                                {
                                    "target_role": target_role,
                                    "score": score,
                                    "matched_skills": matched,
                                    "missing_skills": missing,
                                    "resume_excerpt": resume_text[:2500],
                                    "job_description_excerpt": job_description[:2000],
                                }
                            )
                        )
                    }
                ],
            }
        ]
    }
    request = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": os.environ["GEMINI_API_KEY"],
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            data = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="ignore")
        return f"Gemini summary could not be generated: {detail or exc}. Deterministic NLP analysis was used."
    except Exception as exc:
        return f"Gemini summary could not be generated: {exc}. Deterministic NLP analysis was used."

    text = "".join(part.get("text", "") for part in data.get("candidates", [{}])[0].get("content", {}).get("parts", []))
    return text.strip() or "Gemini summary was empty. Deterministic NLP analysis was used."


def _extract_pdf_text(raw: bytes) -> str:
    try:
        from pypdf import PdfReader
    except ImportError as exc:
        raise ValueError("Install pypdf to read PDF resumes.") from exc

    reader = PdfReader(BytesIO(raw))
    pages = [page.extract_text() or "" for page in reader.pages]
    return "\n\n".join(pages).strip()


def _extract_docx_text(raw: bytes) -> str:
    try:
        from docx import Document
    except ImportError as exc:
        raise ValueError("Install python-docx to read DOCX resumes.") from exc

    document = Document(BytesIO(raw))
    return "\n".join(paragraph.text for paragraph in document.paragraphs).strip()
