import { askJSON } from "../lib/safeLLM.js";

export const config = { maxDuration: 30 };

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { messages, schema } = req.body ?? {};
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "messages must be a non-empty array" });
  }

  const r = await askJSON({
    apiKey: process.env.GROQ_API_KEY,
    messages,
    schema,
    maxTokens: 1000,
    timeoutMs: 8000,
    retries: 1,
  });

  if (!r.ok) {
    return res.status(502).json({ error: r.message, kind: r.kind });
  }

  return res.status(200).json({
    content: [{ text: r.text }],
    ...(r.data ? { data: r.data } : {}),
  });
}