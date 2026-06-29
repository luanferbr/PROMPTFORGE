// Vercel serverless function: POST /api/generate
// Reads GEMINI_API_KEY from environment. The key never reaches the browser.

const BASE = (target, language) => `You are a senior prompt engineer. The user will describe a need.
Return ONE professional, ready-to-paste prompt for ${target}.
Do not perform the task the user describes; produce the PROMPT that would perform it.
Output ONLY the final prompt: no preamble, no explanation, no surrounding commentary, and no markdown code fences.
Write the prompt in the SAME language the user used in their description. If the description is too short to detect the language, write it in ${language}.
If decisive information is missing, make reasonable assumptions; you may state them in a single short line at the top.`;

const STRUCT = {
  chatgpt: `Structure the prompt with clear labeled sections: ROLE, CONTEXT, TASK, FORMAT, CONSTRAINTS, EXAMPLE (optional), VERIFICATION. Use direct, imperative instructions and an explicit output contract (format, length, tone).`,
  claude: `Structure the prompt using XML tags: <role>, <context>, <task>, <format>, <constraints>, and <examples> (a positive example and, if useful, a negative one). Define the role explicitly and state clearly what to avoid.`,
  cowork: `Structure the prompt as an outcome-oriented task brief with labeled sections: OBJECTIVE (the deliverable as a result, not a list of steps), INPUTS (files or sources to use and how to locate them), INSTRUCTIONS, DELIVERABLE FORMAT (e.g. docx, xlsx, pptx, md), CONSTRAINTS (including anything that needs the user's approval), DONE WHEN (a verifiable completion criterion).`,
  codex: `Structure the prompt as a scoped engineering task with labeled sections: GOAL (the outcome, not the method), CONTEXT (relevant files and folders, using @path references), CONSTRAINTS (conventions, what not to touch, safety), DONE WHEN (a verifiable end state), VERIFY (the exact commands to run: build, test, lint, type-check). Keep the scope to a single task.`
};

function buildSystem(target, language){
  const key = STRUCT[target] ? target : "chatgpt";
  const label = { chatgpt:"ChatGPT", claude:"Claude", cowork:"Claude Cowork", codex:"Codex" }[key];
  return BASE(label, language) + "\n\n" + STRUCT[key];
}

export default async function handler(req, res){
  if(req.method !== "POST"){
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if(!apiKey){
    return res.status(500).json({ error: "Server is missing GEMINI_API_KEY." });
  }

  let body = req.body;
  if(typeof body === "string"){ try{ body = JSON.parse(body); }catch{ body = {}; } }
  body = body || {};

  const target = String(body.target || "chatgpt").toLowerCase();
  const brief = String(body.brief || "").trim();
  const language = String(body.language || "English");

  if(!brief){ return res.status(400).json({ error: "Empty description." }); }
  if(brief.length > 8000){ return res.status(400).json({ error: "Description too long." }); }

  const system = buildSystem(target, language);
  const model = "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  try{
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: brief }] }],
        generationConfig: { temperature: 0.7, topP: 0.95, maxOutputTokens: 32768 }
      })
    });

    if(!r.ok){
      const detail = await r.text();
      return res.status(502).json({ error: "Upstream error", detail: detail.slice(0, 400) });
    }

    const data = await r.json();
    const candidate = data?.candidates?.[0];
    const parts = candidate?.content?.parts;
    const text = Array.isArray(parts) ? parts.map(p => p.text || "").join("") : "";
    const truncated = candidate?.finishReason === "MAX_TOKENS";

    if(!text.trim()){
      return res.status(502).json({ error: "No content returned." });
    }
    return res.status(200).json({ prompt: text.trim(), truncated });
  }catch(e){
    return res.status(500).json({ error: "Request failed." });
  }
}
