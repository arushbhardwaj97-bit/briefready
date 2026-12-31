import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { runDeterministicScan, enforceQuoteGate } from "./rules.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "250kb" }));

const MAX_INPUT_LENGTH = 8000;
const GEMINI_MODELS = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"];

function isKeyConfigured() {
  const k = process.env.GEMINI_API_KEY;
  return Boolean(k && k !== "your_gemini_api_key_here" && k.trim().length > 10);
}

async function callGeminiWithFallback({ prompt, jsonMode = false, temperature = 0 }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!isKeyConfigured()) {
    throw new Error("GEMINI_API_KEY missing or not configured.");
  }

  let lastError = null;
  for (const model of GEMINI_MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const body = {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature }
      };
      if (jsonMode) {
        body.generationConfig.responseMimeType = "application/json";
      }

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        lastError = new Error(`Gemini ${model} (${res.status}): ${errText.slice(0, 120)}`);
        continue;
      }

      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (rawText) {
        return rawText;
      }
      lastError = new Error(`Gemini ${model} returned empty text.`);
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error("All Gemini models failed.");
}

function dedupeByItem(list) {
  const seen = new Set();
  return list.filter((entry) => {
    const key = String(entry.item || "").toLowerCase().trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

app.get("/api/health", (req, res) => {
  res.json({ ok: true, aiConfigured: isKeyConfigured() });
});

app.post("/api/analyze", async (req, res) => {
  const rawMessage = String(req.body?.message || "").trim();
  if (!rawMessage) {
    return res.status(400).json({ error: "Please paste a client message first." });
  }
  if (rawMessage.length > MAX_INPUT_LENGTH) {
    return res.status(400).json({ error: `Message is too long. Max ${MAX_INPUT_LENGTH} characters.` });
  }

  const ruleScan = runDeterministicScan(rawMessage);
  let mode = "ai+rules";
  let notice = "";
  let confirmed = [];
  let unclear = [...ruleScan.unclear];
  let missing = [...ruleScan.missing];
  let downgradedCount = 0;

  try {
    const prompt = `
You are BriefReady, a strict project brief reviewer.
Extract requirements ONLY from the client message below.
NEVER invent features, budgets, timelines, or pages that are not written.
For every "confirmed" and "unclear" item, "quote" MUST be an exact word-for-word substring copied from the client message.

Return ONLY valid JSON matching this exact shape:
{
  "confirmed": [{ "item": "...", "quote": "...", "reason": "..." }],
  "unclear": [{ "item": "...", "quote": "...", "reason": "...", "question": "...", "priority": 1 }],
  "missing": [{ "item": "...", "reason": "...", "question": "...", "priority": 1 }]
}

Priority: 1 = high scope/cost impact, 2 = medium, 3 = low.

Client message:
"""
${rawMessage}
"""
`;

    const rawText = await callGeminiWithFallback({ prompt, jsonMode: true, temperature: 0 });
    const aiRaw = JSON.parse(rawText);
    const verified = enforceQuoteGate(rawMessage, aiRaw);

    confirmed = verified.confirmed;
    unclear = dedupeByItem([...verified.unclear, ...ruleScan.unclear]);
    missing = dedupeByItem([...verified.missing, ...ruleScan.missing]);
    downgradedCount = verified.downgradedCount;
  } catch (err) {
    console.error("Analyze fallback triggered:", err.message);
    mode = "fallback-rules-only";
    notice = "AI service is unavailable or rate-limited right now. Showing deterministic vague-word flags and missing-item checklist.";
  }

  const allQuestions = [...unclear, ...missing]
    .filter((x) => x.question)
    .sort((a, b) => (a.priority || 2) - (b.priority || 2))
    .map((x, idx) => ({
      id: idx + 1,
      text: x.question,
      priority: x.priority || 2,
      from: x.item
    }));

  res.json({
    mode,
    notice,
    stats: {
      confirmed: confirmed.length,
      unclear: unclear.length,
      missing: missing.length,
      downgradedByQuoteGate: downgradedCount
    },
    confirmed,
    unclear,
    missing,
    questions: allQuestions
  });
});

app.post("/api/chat", async (req, res) => {
  const { question, message, result } = req.body || {};
  if (!question || !message) {
    return res.status(400).json({ error: "Question and client message are required." });
  }

  const confirmedCount = result?.confirmed?.length || 0;
  const openCount = (result?.unclear?.length || 0) + (result?.missing?.length || 0);

  const confirmedSummary =
    (result?.confirmed || []).map((c) => `- ${c.item} ("${c.quote}")`).join("\n") || "None yet";
  const openSummary =
    [...(result?.unclear || []), ...(result?.missing || [])]
      .map((m) => `- ${m.item}`)
      .join("\n") || "None";

  if (!isKeyConfigured()) {
    return res.json({
      reply: `Quick Breakdown (Offline Smart Mode):\n• Situation: ${confirmedCount} confirmed item(s) aur ${openCount} open gap(s) hain.\n• Option A (Safe): Sirf confirmed items ka chhota MVP quote karo.\n• Option B (Buffer): Full scope ke liye +30% buffer aur 2 revision rounds fix karo.\n• Final Suggestion: Pehle Top 3 questions bhej kar deadline, budget aur pages confirm karo, phir hi code shuru karo.`
    });
  }

  try {
    const prompt = `You are BriefReady Scope Advisor — a sharp, friendly freelancing mentor.
Reply in the SAME language the user writes in (English, Hindi, or Hinglish).
Write naturally like a helpful AI chat, with a crisp structure:
1. Direct answer (what to do)
2. Options / types (Option A vs Option B)
3. Final suggestion (1 clear line)
STRICT RULE: Never invent project requirements that are not in Confirmed items.

Client Message:
"""${message}"""

Confirmed (Quote-verified):
${confirmedSummary}

Open / Missing:
${openSummary}

User Question: ${question}`;

    const reply = await callGeminiWithFallback({ prompt, jsonMode: false, temperature: 0.4 });
    res.json({ reply: reply.trim() });
  } catch (err) {
    console.error("Chat error:", err.message);
    res.json({
      reply: `Smart Fallback Advice:\n• Situation: ${confirmedCount} confirmed aur ${openCount} open gaps hain.\n• Option A (Safe): Sirf confirmed items quote karo.\n• Option B (Buffer): +25–30% buffer aur fixed revision limit rakho.\n• Final Suggestion: Pehle deadline, budget aur exact features client se confirm karao, uske baad hi fixed price do.`
    });
  }
});

app.post("/api/audit-repo", async (req, res) => {
  const { repoUrl, result } = req.body || {};
  const match = String(repoUrl || "").match(/github\.com\/([^/]+)\/([^/]+)/i);
  if (!match) {
    return res.status(400).json({
      error: "Please enter a valid public GitHub repo URL (e.g., https://github.com/user/repo)."
    });
  }

  const owner = match[1];
  const repo = match[2].replace(/\.git$/, "").split(/[?#]/)[0];

  try {
    const ghRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents`, {
      headers: { "User-Agent": "BriefReady-App" }
    });
    if (!ghRes.ok) {
      return res.status(404).json({
        error: "Could not read GitHub repo. Make sure the repository is PUBLIC."
      });
    }

    const files = await ghRes.json();
    const fileNames = Array.isArray(files) ? files.map((f) => f.name.toLowerCase()) : [];

    let readmeText = "";
    const readmeFile = Array.isArray(files)
      ? files.find((f) => f.name.toLowerCase().startsWith("readme"))
      : null;
    if (readmeFile?.download_url) {
      const rRes = await fetch(readmeFile.download_url);
      if (rRes.ok) readmeText = (await rRes.text()).toLowerCase();
    }

    const haystack = `${fileNames.join(" ")} ${readmeText}`;
    const itemsToCheck = [...(result?.confirmed || []), ...(result?.missing || [])].slice(0, 8);

    const report = itemsToCheck.map((entry) => {
      const keywords = String(entry.item || "")
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, "")
        .split(/\s+/)
        .filter((w) => w.length > 3);
      const found = keywords.some((kw) => haystack.includes(kw));
      return {
        item: entry.item,
        status: found ? "found" : "missing",
        note: found
          ? "Matching keyword/file spotted in repo."
          : "No clear mention in root files or README yet."
      };
    });

    const foundCount = report.filter((r) => r.status === "found").length;
    const coverage = report.length ? Math.round((foundCount / report.length) * 100) : 0;

    res.json({ repo: `${owner}/${repo}`, fileCount: fileNames.length, coverage, report });
  } catch (err) {
    console.error("Repo audit error:", err.message);
    res.status(500).json({ error: "Failed to audit GitHub repo right now." });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`BriefReady backend running on http://localhost:${PORT}`));