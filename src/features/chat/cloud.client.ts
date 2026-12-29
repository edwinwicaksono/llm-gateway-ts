const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

export async function callCloud(message: string) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY belum diset");

  const model = process.env.GEMINI_MODEL ?? "gemini-2.5-flash";
  const r = await fetch(GEMINI_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: message }],
    }),
  });
  if (!r.ok) throw new Error(`gemini error ${r.status}: ${await r.text()}`);

  const data = await r.json();
  return {
    model,
    message: data.choices[0].message as { role: string; content: string },
    promptTokens: data.usage?.prompt_tokens ?? 0,
    completionTokens: data.usage?.completion_tokens ?? 0,
  };
}