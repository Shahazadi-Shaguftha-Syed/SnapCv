import { askJSON } from "./safeLLM.js";

const schema = { summary: "string", score: "number" };
const base = { apiKey: "x", system: "s", user: "u", schema, timeoutMs: 100, retries: 1 };
const reply = (content) => ({ ok: true, json: async () => ({ choices: [{ message: { content } }] }) });
let n = 0;
const check = (name, cond) => { console.log(cond ? "PASS" : "FAIL", name); if (!cond) process.exitCode = 1; };

globalThis.fetch = async () => reply('{"summary":"hi","score":7}');
let r = await askJSON(base);
check("valid JSON returns ok", r.ok && r.data.score === 7);

n = 0;
globalThis.fetch = (url, { signal }) => { n++; return new Promise((_, rej) => signal.addEventListener("abort", () => rej(Object.assign(new Error("a"), { name: "AbortError" })))); };
r = await askJSON(base);
check("timeout fails politely", !r.ok && r.kind === "timeout" && /try again/i.test(r.message));
check("timeout retried once", n === 2);

n = 0;
globalThis.fetch = async () => (++n === 1 ? reply('{"summary":"hi"}') : reply('{"summary":"hi","score":3}'));
r = await askJSON(base);
check("bad schema retried then ok", r.ok && n === 2);

globalThis.fetch = async () => reply("not json");
r = await askJSON(base);
check("garbage JSON fails politely", !r.ok && r.kind === "bad_json");

n = 0;
globalThis.fetch = async () => { n++; return { ok: false, status: 401 }; };
r = await askJSON(base);
check("401 not retried", !r.ok && n === 1);

globalThis.fetch = async () => { throw new Error("offline"); };
r = await askJSON(base);
check("network error polite", !r.ok && r.kind === "network");

let sent;
globalThis.fetch = async (u, { body }) => { sent = JSON.parse(body); return reply("hello"); };
r = await askJSON({ apiKey: "x", messages: [{ role: "user", content: "hi" }], maxTokens: 1000 });
check("plain text mode", r.ok && r.text === "hello" && !sent.response_format && sent.max_tokens === 1000);

globalThis.fetch = async (u, { body }) => { sent = JSON.parse(body); return reply('{"summary":"a","score":1}'); };
r = await askJSON({ ...base, messages: [{ role: "user", content: "hi" }] });
check("schema mode uses json_object", r.ok && sent.response_format?.type === "json_object");

globalThis.fetch = async () => reply('{"items":[{"roast":"a","fix":"b"}]}');
r = await askJSON({ ...base, schema: { items: "array" } });
check("array type ok", r.ok && r.data.items.length === 1);
globalThis.fetch = async () => reply('{"items":"nope"}');
r = await askJSON({ ...base, schema: { items: "array" } });
check("array type rejects string", !r.ok && r.kind === "bad_schema");