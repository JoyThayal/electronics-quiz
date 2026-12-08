import { NextResponse } from "next/server";

const MODELS = [
  "gemini-3.5-flash-lite", // 15 RPM, 500 RPD
  "gemini-3.1-flash-lite", // 15 RPM, 500 RPD
  "gemini-3.8-flash", // 5 RPM, 20 RPD
  "gemini-3.6-flash", // 5 RPM, 20 RPD
  "gemini-3-flash", // 5 RPM, 20 RPD
  "gemini-4-hydrogen", // 5 RPM, 20 RPD
];

export async function POST(req: Request) {
  try {
    const { question, modelAnswer, userAnswer } = await req.json();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          fallback: true,
          reason: "GEMINI_API_KEY পাওয়া যায়নি (Redeploy করো)",
        },
        { status: 200 },
      );
    }

    const prompt = `You are an electronics teacher grading a student's short answer.
Question: ${question}
Reference Answer: ${modelAnswer}
Student's Answer: ${userAnswer}

Evaluate if the student's answer captures the core technical concept accurately. Be lenient with spelling, grammar, and language (accept Bengali, English, or Banglish).
Respond ONLY in valid JSON format with two keys:
- "isCorrect": boolean (true if conceptually correct, false otherwise)
- "feedback": string (a helpful 1-2 sentence explanation in simple Bengali script explaining why it is right or what was missed)`;

    let lastError = "";

    for (const model of MODELS) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: "application/json",
              },
            }),
          },
        );
        clearTimeout(timeoutId);

        if (response.ok) {
          const data = await response.json();
          const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawText) {
            const cleanedJson = rawText
              .replace(/^```json\s*/i, "")
              .replace(/```\s*$/, "")
              .trim();
            const result = JSON.parse(cleanedJson);
            return NextResponse.json({
              isCorrect: Boolean(result.isCorrect),
              feedback: result.feedback || "মূল্যায়ন সম্পন্ন হয়েছে।",
              modelUsed: model,
            });
          }
        } else {
          lastError = `${model} (${response.status})`;
        }
      } catch (innerErr) {
        lastError = `${model} (${String(innerErr)})`;
      }
    }

    return NextResponse.json(
      { fallback: true, reason: `সব মডেলেই সাময়িক ব্যস্ততা: ${lastError}` },
      { status: 200 },
    );
  } catch (err) {
    return NextResponse.json(
      { fallback: true, reason: String(err) },
      { status: 200 },
    );
  }
}
