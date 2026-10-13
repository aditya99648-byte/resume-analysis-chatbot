const http = require("http");
const fs = require("fs");
const path = require("path");

loadEnvFile();

const port = Number(process.env.PORT || 3000);
const openaiApiKey = process.env.OPENAI_API_KEY;
const openaiModel = process.env.OPENAI_MODEL || "gpt-4.1-mini";
const geminiApiKey = process.env.GEMINI_API_KEY;
const geminiModel = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const root = __dirname;

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8"
};

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "POST" && req.url === "/api/analyze") {
      await handleAnalyze(req, res);
      return;
    }

    if (req.method !== "GET") {
      sendJson(res, 405, { error: "Method not allowed" });
      return;
    }

    const requestedPath = req.url === "/" ? "/index.html" : req.url.split("?")[0];
    const filePath = path.join(root, path.normalize(requestedPath));

    if (!filePath.startsWith(root)) {
      sendJson(res, 403, { error: "Forbidden" });
      return;
    }

    fs.readFile(filePath, (error, content) => {
      if (error) {
        sendJson(res, 404, { error: "Not found" });
        return;
      }

      res.writeHead(200, { "Content-Type": mimeTypes[path.extname(filePath)] || "application/octet-stream" });
      res.end(content);
    });
  } catch (error) {
    sendJson(res, 500, { error: "Server error" });
  }
});

async function handleAnalyze(req, res) {
  const body = await readBody(req);
  const { resume = "", role = "target role", provider = "openai" } = JSON.parse(body || "{}");

  if (!resume.trim()) {
    sendJson(res, 400, { error: "Resume text is required" });
    return;
  }

  if (provider === "gemini") {
    await handleGeminiAnalyze(res, resume, role);
    return;
  }

  await handleOpenAiAnalyze(res, resume, role);
}

async function handleOpenAiAnalyze(res, resume, role) {
  if (!openaiApiKey) {
    sendJson(res, 500, { error: "Missing OPENAI_API_KEY" });
    return;
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${openaiApiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: openaiModel,
      input: [
        {
          role: "system",
          content:
            "You are a practical resume coach. Return only valid JSON with keys: score, strengths, improvements, skills, courses, rewriteTips. Keep every list short and specific."
        },
        {
          role: "user",
          content: `Target role: ${role}\n\nResume:\n${resume}`
        }
      ],
      text: {
        format: {
          type: "json_schema",
          name: "resume_analysis",
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              score: { type: "number" },
              strengths: { type: "array", items: { type: "string" } },
              improvements: { type: "array", items: { type: "string" } },
              skills: { type: "array", items: { type: "string" } },
              courses: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    skill: { type: "string" },
                    title: { type: "string" }
                  },
                  required: ["skill", "title"]
                }
              },
              rewriteTips: { type: "array", items: { type: "string" } }
            },
            required: ["score", "strengths", "improvements", "skills", "courses", "rewriteTips"]
          }
        }
      }
    })
  });

  const data = await response.json();

  if (!response.ok) {
    sendJson(res, response.status, { error: data.error?.message || "AI API error" });
    return;
  }

  const output = data.output_text || data.output?.flatMap((item) => item.content || []).find((item) => item.text)?.text;
  sendJson(res, 200, JSON.parse(output));
}

async function handleGeminiAnalyze(res, resume, role) {
  if (!geminiApiKey) {
    sendJson(res, 500, { error: "Missing GEMINI_API_KEY" });
    return;
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": geminiApiKey
    },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [
            {
              text:
                "You are a practical resume coach. Return only valid JSON with keys: score, strengths, improvements, skills, courses, rewriteTips. " +
                "score must be a number from 0 to 100. strengths, improvements, skills, and rewriteTips must be short string arrays. courses must be an array of objects with skill and title.\n\n" +
                `Target role and job description: ${role}\n\nResume:\n${resume}`
            }
          ]
        }
      ],
      generationConfig: {
        responseMimeType: "application/json"
      }
    })
  });

  const data = await response.json();

  if (!response.ok) {
    sendJson(res, response.status, { error: data.error?.message || "Gemini API error" });
    return;
  }

  const output = data.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("").trim();
  if (!output) {
    sendJson(res, 502, { error: "Gemini returned an empty response" });
    return;
  }

  sendJson(res, 200, JSON.parse(stripJsonFence(output)));
}

function stripJsonFence(text) {
  return text.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/i, "").trim();
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 900000) {
        req.destroy();
        reject(new Error("Body too large"));
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

function sendJson(res, status, payload) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function loadEnvFile() {
  const envPath = path.join(__dirname, ".env");
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, "utf8");
  content.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) return;

    const key = trimmed.slice(0, separatorIndex).trim();
    const rawValue = trimmed.slice(separatorIndex + 1).trim();
    const value = rawValue.replace(/^["']|["']$/g, "");

    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  });
}

server.listen(port, () => {
  console.log(`Resume analyser running at http://localhost:${port}`);
});
