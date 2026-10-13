const candidateName = document.querySelector("#candidateName");
const resumeText = document.querySelector("#resumeText");
const targetRole = document.querySelector("#targetRole");
const jobDescription = document.querySelector("#jobDescription");
const resumeFile = document.querySelector("#resumeFile");
const useApi = document.querySelector("#useApi");
const apiProvider = document.querySelector("#apiProvider");
const analyzeBtn = document.querySelector("#analyzeBtn");
const sampleBtn = document.querySelector("#sampleBtn");
const clearBtn = document.querySelector("#clearBtn");
const clearHistoryBtn = document.querySelector("#clearHistoryBtn");
const dashboardTitle = document.querySelector("#dashboardTitle");
const statusPill = document.querySelector("#statusPill");
const scoreValue = document.querySelector("#scoreValue");
const matchedValue = document.querySelector("#matchedValue");
const missingValue = document.querySelector("#missingValue");
const questionsValue = document.querySelector("#questionsValue");
const summaryText = document.querySelector("#summaryText");
const scoreCanvas = document.querySelector("#scoreCanvas");
const coverageBars = document.querySelector("#coverageBars");
const strengthsList = document.querySelector("#strengthsList");
const improvementsList = document.querySelector("#improvementsList");
const technicalList = document.querySelector("#technicalList");
const softList = document.querySelector("#softList");
const skillMatrix = document.querySelector("#skillMatrix");
const coursesList = document.querySelector("#coursesList");
const rewriteList = document.querySelector("#rewriteList");
const questionsList = document.querySelector("#questionsList");
const historyList = document.querySelector("#historyList");

const historyKey = "resumeAnalyzer.history.v2";

const technicalSkills = {
  "Programming": ["Python", "Java", "JavaScript", "TypeScript", "C++", "C#", "Go", "R", "SQL", "HTML", "CSS"],
  "Data & AI": ["Machine Learning", "Deep Learning", "NLP", "Pandas", "NumPy", "Scikit-learn", "TensorFlow", "PyTorch", "Power BI", "Tableau", "Excel", "Statistics"],
  "Backend & Cloud": ["Node.js", "Express", "Django", "Flask", "FastAPI", "Spring Boot", "REST API", "GraphQL", "Docker", "Kubernetes", "AWS", "Azure", "Git", "CI/CD"],
  "Frontend": ["React", "Angular", "Vue", "Next.js", "Streamlit", "Tailwind", "Bootstrap", "Accessibility"],
  "Databases": ["SQLite", "PostgreSQL", "MySQL", "MongoDB", "Redis", "ETL", "Data Warehousing"]
};

const softSkills = [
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
  "Ownership"
];

const roleSkillMap = {
  "data analyst": ["SQL", "Excel", "Python", "Power BI", "Tableau", "Statistics", "Communication", "Presentation"],
  "data scientist": ["Python", "SQL", "Machine Learning", "Statistics", "Pandas", "Scikit-learn", "Communication"],
  "ai engineer": ["Python", "Machine Learning", "Deep Learning", "NLP", "PyTorch", "TensorFlow", "Docker", "Git"],
  frontend: ["HTML", "CSS", "JavaScript", "React", "TypeScript", "Accessibility", "Git", "REST API"],
  backend: ["Python", "Java", "SQL", "REST API", "Docker", "AWS", "Git", "Microservices"],
  "full stack": ["JavaScript", "React", "Node.js", "SQL", "REST API", "Git", "Docker"],
  "java developer": ["Java", "Spring Boot", "SQL", "REST API", "Microservices", "Git", "Problem Solving"],
  default: ["Communication", "Problem Solving", "Git", "SQL", "Excel", "Presentation", "Critical Thinking"]
};

const learningCatalog = {
  Python: ["Python for Everybody", "https://www.py4e.com/"],
  SQL: ["SQLBolt Interactive SQL", "https://sqlbolt.com/"],
  JavaScript: ["MDN JavaScript Guide", "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide"],
  TypeScript: ["TypeScript Handbook", "https://www.typescriptlang.org/docs/"],
  React: ["React Official Learn", "https://react.dev/learn"],
  "Power BI": ["Microsoft Power BI Learning Path", "https://learn.microsoft.com/en-us/training/powerplatform/power-bi"],
  Tableau: ["Tableau Free Training Videos", "https://www.tableau.com/learn/training"],
  "Machine Learning": ["Google Machine Learning Crash Course", "https://developers.google.com/machine-learning/crash-course"],
  NLP: ["Hugging Face NLP Course", "https://huggingface.co/learn/nlp-course"],
  Docker: ["Docker Get Started", "https://docs.docker.com/get-started/"],
  AWS: ["AWS Skill Builder", "https://skillbuilder.aws/"],
  Git: ["GitHub Git Handbook", "https://guides.github.com/introduction/git-handbook/"],
  Communication: ["Communication Skills Courses", "https://www.coursera.org/courses?query=communication%20skills"]
};

const sampleResume = `Aarav Sharma
Data Analyst
Email: aarav@example.com | LinkedIn: linkedin.com/in/aarav | GitHub: github.com/aarav

Summary
Data analyst with experience building SQL reports, Power BI dashboards, Excel models, and Python data cleaning workflows.

Projects
Sales Insights Dashboard - Built a Power BI dashboard using SQL and Excel. Improved weekly reporting time by 45%.
Customer Churn Analysis - Used Python, Pandas, statistics, and visualization to identify retention patterns.

Skills
Python, SQL, Excel, Power BI, Pandas, Communication, Presentation, Git

Education
B.Tech Computer Science, 2025`;

const sampleJob = `We are hiring a Data Analyst with strong SQL, Python, Excel, Power BI, statistics, dashboarding, communication, and stakeholder presentation skills. Experience with Tableau and data cleaning is preferred.`;

function normalise(text) {
  return (text || "").toLowerCase().replace(/[^a-z0-9+#.\s/-]/g, " ");
}

function allTechnicalSkills() {
  return Object.values(technicalSkills).flat();
}

function hasSkill(text, skill) {
  const aliases = {
    "Node.js": ["nodejs", "node js"],
    "Next.js": ["nextjs", "next js"],
    "Scikit-learn": ["sklearn", "scikit learn"],
    "REST API": ["rest", "restful api", "apis"],
    "CI/CD": ["ci cd", "continuous integration"],
    "C++": ["cpp", "c++"],
    "C#": ["c sharp", "c#"],
    "Power BI": ["powerbi", "power bi"],
    NLP: ["nlp", "natural language processing"]
  };
  const candidates = [skill.toLowerCase(), normalise(skill), ...(aliases[skill] || [])];
  return candidates.some((candidate) => {
    const escaped = candidate.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
    return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").test(text);
  });
}

function extractSkills(text, skills) {
  const lower = normalise(text);
  return [...new Set(skills.filter((skill) => hasSkill(lower, skill)))].sort();
}

function chooseRoleSkills(role, jd) {
  const combined = normalise(`${role} ${jd}`);
  const explicit = extractSkills(combined, [...allTechnicalSkills(), ...softSkills]);
  if (explicit.length) return explicit;
  const roleKey = Object.keys(roleSkillMap).find((key) => key !== "default" && combined.includes(key));
  return roleSkillMap[roleKey || "default"];
}

function scoreResume(text, technical, soft, jobSkills, matched) {
  const lower = normalise(text);
  let score = 20;
  const checks = [
    { pass: lower.includes("@"), points: 7 },
    { pass: lower.includes("linkedin"), points: 5 },
    { pass: lower.includes("github") || lower.includes("portfolio"), points: 5 },
    { pass: lower.includes("summary") || lower.includes("profile"), points: 8 },
    { pass: lower.includes("project") || lower.includes("experience") || lower.includes("internship"), points: 12 },
    { pass: lower.includes("education") || lower.includes("degree"), points: 7 },
    { pass: /\d+%|\d+x|improved|reduced|increased|automated|saved/.test(lower), points: 13 },
    { pass: text.length > 1000, points: 5 }
  ];
  score += checks.reduce((total, check) => total + (check.pass ? check.points : 0), 0);
  score += Math.min(18, technical.length * 3);
  score += Math.min(8, soft.length * 2);
  score += jobSkills.length ? Math.round((matched.length / jobSkills.length) * 25) : 8;
  return Math.min(100, score);
}

function buildAnalysis() {
  const text = resumeText.value.trim();
  const role = targetRole.value.trim() || "Target Role";
  const jd = jobDescription.value.trim();

  if (!text) {
    renderEmpty("Paste or upload a resume first.");
    return;
  }

  if (useApi.checked) {
    buildApiAnalysis(text, role, jd);
    return;
  }

  renderAndSave(buildLocalAnalysis(text, role, jd));
}

function buildLocalAnalysis(text, role, jd) {
  const technical = extractSkills(text, allTechnicalSkills());
  const soft = extractSkills(text, softSkills);
  const jobSkills = chooseRoleSkills(role, jd);
  const present = new Set([...technical, ...soft]);
  const matched = jobSkills.filter((skill) => present.has(skill));
  const missing = jobSkills.filter((skill) => !present.has(skill));
  const score = scoreResume(text, technical, soft, jobSkills, matched);
  const coverage = buildCoverage(jobSkills, matched);

  const strengths = [
    matched.length ? `Matches ${matched.length} target requirement(s): ${matched.slice(0, 8).join(", ")}.` : "Resume has a base profile that can be tailored to the role.",
    technical.length ? `Detected ${technical.length} technical skill(s), including ${technical.slice(0, 6).join(", ")}.` : "Add a focused technical skills section.",
    soft.length ? `Shows soft skills such as ${soft.slice(0, 4).join(", ")}.` : "Add soft skills through project and teamwork examples.",
    /\d+%|\d+x|improved|reduced|increased|automated|saved/i.test(text) ? "Includes measurable impact, which strengthens recruiter confidence." : "Add measurable impact to make achievements more credible."
  ];

  const improvements = [
    missing.length && `Close skill gaps for this job: ${missing.slice(0, 10).join(", ")}.`,
    !/summary|profile|objective/i.test(text) && "Add a short role-aligned professional summary.",
    !/github|portfolio|linkedin/i.test(text) && "Add LinkedIn, GitHub, or portfolio links near contact details.",
    !/\d+%|\d+x|improved|reduced|increased|automated|saved/i.test(text) && "Rewrite bullets with action, tool, and measurable result.",
    text.length < 1000 && "Add more detail to projects, responsibilities, tools, and outcomes."
  ].filter(Boolean);

  return {
    id: globalThis.crypto && globalThis.crypto.randomUUID ? globalThis.crypto.randomUUID() : String(Date.now()),
    candidate: candidateName.value.trim() || "Unnamed Candidate",
    role,
    createdAt: new Date().toISOString(),
    score,
    technical,
    soft,
    jobSkills,
    matched,
    missing,
    coverage,
    strengths,
    improvements,
    courses: buildCourses(missing),
    rewriteTips: buildRewriteTips(role),
    questions: buildInterviewQuestions([...new Set([...matched, ...technical, ...soft])], role),
    summary: buildSummary(score, role, matched, missing)
  };
}

async function buildApiAnalysis(text, role, jd) {
  analyzeBtn.disabled = true;
  analyzeBtn.textContent = "Analyzing...";
  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resume: text, role: `${role}\n\nJob description:\n${jd}`, provider: apiProvider.value })
    });
    if (!response.ok) throw new Error("API unavailable");
    const apiResult = await response.json();
    const local = buildLocalAnalysis(text, role, jd);
    local.score = Number(apiResult.score) || local.score;
    local.strengths = arrayOrDefault(apiResult.strengths, local.strengths);
    local.improvements = arrayOrDefault(apiResult.improvements, local.improvements);
    local.rewriteTips = arrayOrDefault(apiResult.rewriteTips, local.rewriteTips);
    renderAndSave(local);
  } catch (error) {
    renderAndSave(buildLocalAnalysis(text, role, jd));
    statusPill.textContent = `${apiProvider.value === "gemini" ? "Gemini" : "OpenAI"} unavailable, local NLP used`;
  } finally {
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = "Analyze Resume";
  }
}

function arrayOrDefault(value, fallback) {
  return Array.isArray(value) && value.length ? value : fallback;
}

function buildCoverage(jobSkills, matched) {
  const matchedSet = new Set(matched);
  return Object.entries(technicalSkills).map(([category, skills]) => {
    const categorySkills = jobSkills.filter((skill) => skills.includes(skill));
    const count = categorySkills.filter((skill) => matchedSet.has(skill)).length;
    return { category, total: categorySkills.length, matched: count };
  }).filter((item) => item.total);
}

function buildCourses(missing) {
  return missing.slice(0, 8).map((skill) => {
    const [title, url] = learningCatalog[skill] || [`${skill} beginner learning path`, `https://www.coursera.org/search?query=${encodeURIComponent(skill)}`];
    return { skill, title, url };
  });
}

function buildRewriteTips(role) {
  return [
    `Start the summary with the target role: ${role}.`,
    "Use bullet formula: action + tool + business or user result.",
    "Group skills into technical, tools, databases, cloud, and soft skills.",
    "Move the most relevant projects for this job above less relevant experience.",
    "Mirror important job-description keywords naturally in project bullets."
  ];
}

function buildInterviewQuestions(skills, role) {
  const selected = skills.slice(0, 10);
  const questions = selected.map((skill) =>
    softSkills.includes(skill)
      ? `Tell me about a time you demonstrated ${skill.toLowerCase()} while working on a difficult task.`
      : `How have you used ${skill} in a real project, and what result did it produce?`
  );
  questions.push(`Walk me through the strongest project on your resume for a ${role} role.`);
  questions.push("Which missing skill are you learning now, and how are you measuring progress?");
  return questions.slice(0, 12);
}

function buildSummary(score, role, matched, missing) {
  if (score >= 80) return `Strong fit for ${role}. Keep polishing proof points and add any missing keyword evidence.`;
  if (score >= 60) return `Good base for ${role}. Add stronger outcomes and close the biggest skill gaps: ${missing.slice(0, 4).join(", ") || "role-specific keywords"}.`;
  return `Needs more targeting for ${role}. Build clearer structure, add measurable project evidence, and cover missing skills.`;
}

function renderAndSave(result) {
  renderResults(result);
  saveHistory(result);
  renderHistory();
}

function renderResults(result) {
  dashboardTitle.textContent = `${result.candidate} for ${result.role}`;
  statusPill.textContent = result.score >= 80 ? "Strong match" : result.score >= 60 ? "Good base" : "Needs targeting";
  scoreValue.textContent = `${result.score}/100`;
  matchedValue.textContent = result.matched.length;
  missingValue.textContent = result.missing.length;
  questionsValue.textContent = result.questions.length;
  summaryText.textContent = result.summary;
  drawScore(result.score);
  renderCoverage(result.coverage, result.matched.length, result.jobSkills.length);
  fillList(strengthsList, result.strengths);
  fillList(improvementsList, result.improvements);
  fillTags(technicalList, result.technical, "No technical skills detected");
  fillTags(softList, result.soft, "No soft skills detected");
  renderSkillMatrix(result.jobSkills, result.matched);
  renderCourses(result.courses);
  fillList(rewriteList, result.rewriteTips);
  renderQuestions(result.questions);
}

function drawScore(score) {
  const context = scoreCanvas.getContext("2d");
  const center = 110;
  const radius = 82;
  context.clearRect(0, 0, 220, 220);
  context.lineWidth = 18;
  context.strokeStyle = "#e8edf0";
  context.beginPath();
  context.arc(center, center, radius, 0, Math.PI * 2);
  context.stroke();
  context.strokeStyle = score >= 80 ? "#1f8a5f" : score >= 60 ? "#d49a2a" : "#c84d42";
  context.beginPath();
  context.arc(center, center, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (score / 100));
  context.stroke();
  context.fillStyle = "#182026";
  context.font = "800 34px Inter, sans-serif";
  context.textAlign = "center";
  context.fillText(score, center, center + 5);
  context.font = "700 13px Inter, sans-serif";
  context.fillStyle = "#64717a";
  context.fillText("score", center, center + 28);
}

function renderCoverage(items, matchedCount, totalCount) {
  coverageBars.innerHTML = "";
  const overall = document.createElement("div");
  overall.className = "bar-row";
  overall.innerHTML = `<span>Overall</span><div><i style="width:${totalCount ? (matchedCount / totalCount) * 100 : 0}%"></i></div><strong>${matchedCount}/${totalCount}</strong>`;
  coverageBars.appendChild(overall);
  items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "bar-row";
    row.innerHTML = `<span>${item.category}</span><div><i style="width:${(item.matched / item.total) * 100}%"></i></div><strong>${item.matched}/${item.total}</strong>`;
    coverageBars.appendChild(row);
  });
}

function renderSkillMatrix(jobSkills, matched) {
  const matchedSet = new Set(matched);
  skillMatrix.innerHTML = "";
  jobSkills.forEach((skill) => {
    const item = document.createElement("div");
    item.className = matchedSet.has(skill) ? "skill-row matched" : "skill-row missing";
    item.innerHTML = `<strong>${skill}</strong><span>${matchedSet.has(skill) ? "Matched" : "Missing"}</span>`;
    skillMatrix.appendChild(item);
  });
}

function renderCourses(courses) {
  coursesList.innerHTML = "";
  if (!courses.length) {
    coursesList.innerHTML = '<p class="empty-note">No urgent learning gaps found.</p>';
    return;
  }
  courses.forEach((course) => {
    const card = document.createElement("a");
    card.className = "course";
    card.href = course.url;
    card.target = "_blank";
    card.rel = "noreferrer";
    card.innerHTML = `<strong>${course.skill}</strong><span>${course.title}</span>`;
    coursesList.appendChild(card);
  });
}

function renderQuestions(questions) {
  questionsList.innerHTML = "";
  questions.forEach((question) => {
    const li = document.createElement("li");
    li.textContent = question;
    questionsList.appendChild(li);
  });
}

function fillList(target, items) {
  target.innerHTML = "";
  items.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    target.appendChild(li);
  });
}

function fillTags(target, items, fallback) {
  target.innerHTML = "";
  const values = items.length ? items : [fallback];
  values.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    target.appendChild(li);
  });
}

function saveHistory(result) {
  const history = loadHistory().filter((item) => item.id !== result.id);
  history.unshift(result);
  localStorage.setItem(historyKey, JSON.stringify(history.slice(0, 12)));
}

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(historyKey) || "[]");
  } catch {
    return [];
  }
}

function renderHistory() {
  const history = loadHistory();
  historyList.innerHTML = "";
  if (!history.length) {
    historyList.innerHTML = '<p class="empty-note">No saved browser analyses yet.</p>';
    return;
  }
  history.forEach((item) => {
    const card = document.createElement("button");
    card.className = "history-card";
    card.type = "button";
    card.innerHTML = `<strong>${item.candidate}</strong><span>${item.role}</span><em>${item.score}/100</em>`;
    card.addEventListener("click", () => renderResults(item));
    historyList.appendChild(card);
  });
}

function renderEmpty(message) {
  dashboardTitle.textContent = "No analysis yet";
  statusPill.textContent = "Waiting for resume";
  scoreValue.textContent = "--";
  matchedValue.textContent = "0";
  missingValue.textContent = "0";
  questionsValue.textContent = "0";
  summaryText.textContent = message;
  drawScore(0);
  renderCoverage([], 0, 0);
  fillList(strengthsList, []);
  fillList(improvementsList, []);
  fillTags(technicalList, [], "No technical skills detected");
  fillTags(softList, [], "No soft skills detected");
  skillMatrix.innerHTML = '<p class="empty-note">Run an analysis to view job-match skills.</p>';
  renderCourses([]);
  fillList(rewriteList, []);
  renderQuestions([]);
}

resumeFile.addEventListener("change", async (event) => {
  const [file] = event.target.files;
  if (!file) return;
  if (file.name.match(/\.pdf$/i)) {
    try {
      resumeText.value = await extractPdfText(file);
      statusPill.textContent = "PDF text extracted";
    } catch {
      statusPill.textContent = "Could not read PDF";
    }
    return;
  }
  if (!file.type.includes("text") && !file.name.match(/\.(txt|md)$/i)) {
    statusPill.textContent = "Paste DOCX text manually";
    return;
  }
  resumeText.value = await file.text();
  statusPill.textContent = "Resume loaded";
});

async function extractPdfText(file) {
  const pdfjsLib = globalThis.pdfjsLib;
  if (!pdfjsLib) throw new Error("PDF reader is not loaded");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  const pages = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    pages.push(content.items.map((item) => item.str).join(" "));
  }
  return pages.join("\n\n").trim();
}

document.querySelectorAll(".tab-btn").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((item) => item.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    document.querySelector(`#${button.dataset.tab}Tab`).classList.add("active");
  });
});

analyzeBtn.addEventListener("click", buildAnalysis);
sampleBtn.addEventListener("click", () => {
  candidateName.value = "Aarav Sharma";
  targetRole.value = "Data Analyst";
  jobDescription.value = sampleJob;
  resumeText.value = sampleResume;
  buildAnalysis();
});
clearBtn.addEventListener("click", () => {
  candidateName.value = "";
  targetRole.value = "";
  jobDescription.value = "";
  resumeText.value = "";
  renderEmpty("Add a resume and job description to calculate fit.");
});
clearHistoryBtn.addEventListener("click", () => {
  localStorage.removeItem(historyKey);
  renderHistory();
});

renderEmpty("Add a resume and job description to calculate fit.");
renderHistory();
