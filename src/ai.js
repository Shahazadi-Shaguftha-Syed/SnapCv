async function callAI(prompt, schema) {
  let response;
  try {
    response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [{ role: "user", content: prompt }],
        ...(schema ? { schema } : {}),
      }),
    });
  } catch {
    throw new Error("Couldn't reach the server. Check your connection and retry.");
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("The server sent an unreadable response. Please try again.");
  }

  if (!response.ok) {
    throw new Error(data.error || `Server error: ${response.status}`);
  }

  if (schema) {
    if (!data.data) throw new Error("The AI's answer was incomplete. Please try again.");
    return data.data;
  }

  const text = data.content?.[0]?.text;
  if (!text) throw new Error("The AI's answer was empty. Please try again.");
  return text;
}

export async function rewriteWithAI(section, content) {
  return await callAI(`You are a professional resume writer. Rewrite the following "${section}" section into strong, ATS-optimized resume content using action verbs and quantified results where possible. Keep it concise and impactful. Return only the rewritten content, nothing else.

Content to rewrite:
${content}`);
}

export async function checkATS(resumeData, jobDescription) {
  const resumeText = Object.entries(resumeData)
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");

  return await callAI(
    `You are an ATS expert. Compare this resume against the job description and return a JSON object:
{
  "score": <number 0-100>,
  "matchedKeywords": ["keyword1", "keyword2"],
  "missingKeywords": ["keyword1", "keyword2"],
  "suggestion": "<one short sentence tip>"
}

Resume:
${resumeText}

Job Description:
${jobDescription}`,
    {
      score: "number",
      matchedKeywords: "string[]",
      missingKeywords: "string[]",
      suggestion: "string",
    }
  );
}

export async function roastResume(resumeData) {
  const resumeText = Object.entries(resumeData)
    .filter(([, v]) => v.trim() !== "")
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");

  const data = await callAI(
    `You are a brutally honest senior software engineer doing a resume review. Roast this resume hard but helpfully. Be specific, funny, and direct. For each problem, give the exact fix. Return a JSON object with one key "items", an array of:
{ "roast": "your roast here", "fix": "exact fix here" }

Resume:
${resumeText}`,
    { items: "array" }
  );

  return data.items.filter(
    (i) => i && typeof i.roast === "string" && typeof i.fix === "string"
  );
}

export async function analyzeJob(resumeData, jobDescription) {
  const resumeText = Object.entries(resumeData)
    .filter(([, v]) => v.trim() !== "")
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");

  return await callAI(
    `You are a senior career coach. Analyze this job description against the candidate's resume and return a JSON object:
{
  "companyVibe": "<what this company really wants in 1 sentence>",
  "highlight": ["skill to emphasize 1", "skill 2", "skill 3"],
  "remove": ["thing to remove 1", "thing 2"],
  "rewrittenSummary": "<summary tailored for this job>",
  "verdict": "<one honest sentence: are they a good fit and why>"
}

Resume:
${resumeText}

Job Description:
${jobDescription}`,
    {
      companyVibe: "string",
      highlight: "string[]",
      remove: "string[]",
      rewrittenSummary: "string",
      verdict: "string",
    }
  );
}