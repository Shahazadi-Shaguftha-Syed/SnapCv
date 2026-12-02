const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

export class LLMError extends Error {
  constructor(kind, message) {
    super(message);
    this.kind = kind;
  }
}

export function validate(obj, schema) {
  if (obj === null || typeof obj !== "object" || Array.isArray(obj)) return "response is not an object";
  for (const [key, type] of Object.entries(schema)) {
    const v = obj[key];
    if (v === undefined) return `missing "${key}"`;
    if (type === "string[]") {
      if (!Array.isArray(v) || !v.every((x) => typeof x === "string")) return `"${key}" must be string[]`;
    } else if (type === "array") {
      if (!Array.isArray(v)) return `"${key}" must be an array`;
    } else if (typeof v !== type) {
      return `"${key}" must be ${type}`;
    }
  }
  return null;
}

async function callOnce({ apiKey, model, messages, timeoutMs, maxTokens, jsonMode }) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(GROQ_URL, {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.2,
        ...(maxTokens ? { max_tokens: maxTokens } : {}),
        ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
      }),
    });
    if (!res.ok) throw new LLMError("http", `HTTP ${res.status}`);
    const data = await res.json();
    return data.choices?.[0]?.message?.content ?? "";
  } catch (e) {
    if (e instanceof LLMError) throw e;
    if (e.name === "AbortError") throw new LLMError("timeout", "request timed out");
    throw new LLMError("network", e.message || "network error");
  } finally {
    clearTimeout(timer);
  }
}

export async function askJSON({
  apiKey,
  messages: given,
  system,
  user,
  schema,
  model = "llama-3.3-70b-versatile",
  timeoutMs = 15000,
  retries = 1,
  maxTokens,
}) {
  let messages = given ?? [
    { role: "system", content: system ?? "" },
    { role: "user", content: user ?? "" },
  ];
  if (schema) {

    messages = [
      ...messages,
      { role: "system", content: `Reply with a single JSON object only. Keys and types: ${JSON.stringify(schema)}` },
    ];
  }
  let last;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const raw = await callOnce({ apiKey, model, messages, timeoutMs, maxTokens, jsonMode: !!schema });
      if (!schema) return { ok: true, text: raw };
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        throw new LLMError("bad_json", "model returned invalid JSON");
      }
      const problem = validate(parsed, schema);
      if (problem) throw new LLMError("bad_schema", problem);
      return { ok: true, data: parsed, text: raw };
    } catch (e) {
      last = e;

      const transient = e.kind === "timeout" || e.kind === "network" || e.kind === "bad_json" || e.kind === "bad_schema" || /HTTP (429|5\d\d)/.test(e.message);
      if (!transient) break;
    }
  }
  const friendly = {
    timeout: "The AI is taking too long right now. Please try again in a moment.",
    network: "Couldn't reach the AI service. Check your connection and retry.",
    http: "The AI service had a problem. Please try again shortly.",
    bad_json: "The AI gave an unreadable answer. Please try again.",
    bad_schema: "The AI's answer was incomplete. Please try again.",
  };
  return { ok: false, kind: last?.kind, message: friendly[last?.kind] ?? "Something went wrong. Please retry." };
}