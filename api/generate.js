export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: req.body.messages,
        max_tokens: 1000,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "Groq API error",
      });
    }

    if (!data.choices || !data.choices[0]) {
      return res.status(500).json({ error: "Invalid Groq response structure" });
    }

    return res.status(200).json({
      content: [{ text: data.choices[0].message.content }],
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}