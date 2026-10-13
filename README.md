# AI-Powered Resume Analyzer

Streamlit app that extracts text from uploaded resumes, detects technical and soft skills, compares them with a job description, scores the resume, highlights missing skills, recommends learning resources, generates interview questions, and stores users plus analysis results in SQLite.

## Features

- Upload PDF, DOCX, TXT, MD, or CSV resumes.
- NLP-style skill extraction with technical and soft skill taxonomies.
- Job description comparison and resume scoring.
- Missing skill detection with learning resource links.
- Interview question generation from detected skills.
- Optional OpenAI or Gemini analysis when an API key is set.
- SQLite persistence in `resume_analyzer.db`.
- Streamlit tabs for analysis, saved history, and dashboard insights.

## Run

Open the browser dashboard directly:

```powershell
start index.html
```

Optional local Node server for the web page and AI proxy:

```powershell
node server.js
```

Then open `http://localhost:3000`.

On Windows you can also double-click:

```text
start-web-dashboard.bat
```

Keep the command window open while using the web dashboard.

SQL-backed Streamlit dashboard:

```powershell
pip install -r requirements.txt
streamlit run app.py
```

Optional AI enrichment:

```powershell
$env:OPENAI_API_KEY="your_api_key_here"
$env:OPENAI_MODEL="gpt-4.1-mini"
streamlit run app.py
```

For the browser dashboard, create a `.env` file beside `server.js`:

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4.1-mini
PORT=3000
```

Then run `node server.js`, open `http://localhost:3000`, turn on "Use AI API through local Node server", and select Gemini or OpenAI.

The app works without an API key by using deterministic local analysis.
