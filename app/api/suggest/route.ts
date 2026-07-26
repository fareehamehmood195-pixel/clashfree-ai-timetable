import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const { courses, hasClash, clashDetails } = await req.json();

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "AI service is not configured. Please set GEMINI_API_KEY in .env.local." },
      { status: 500 }
    );
  }

  const prompt = hasClash
    ? `You are a helpful academic scheduling assistant. A student has the following timetable with clashes:

${JSON.stringify(courses, null, 2)}

The detected clashes are:
${JSON.stringify(clashDetails || [], null, 2)}

Explain clearly which courses are clashing and suggest a practical way to resolve it, such as changing a section, moving a class, or dropping one course if necessary. Keep the answer short, friendly, and in 3-4 sentences.`
    : `You are a helpful study productivity coach. A student has the following timetable with no clashes:

${JSON.stringify(courses, null, 2)}

Analyze the timetable and provide personalized study tips, productivity advice, and free time recommendations that fit the schedule. Keep the answer short, friendly, and in 3-4 sentences.`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const detail = data?.error?.message || data?.error || `Gemini API request failed with status ${response.status}`;
      console.error("Gemini API error:", JSON.stringify(data, null, 2));

      const isQuotaExceeded =
        response.status === 429 ||
        data?.error?.status === "RESOURCE_EXHAUSTED" ||
        /quota|resource_exhausted|rate limit/i.test(String(detail));

      if (isQuotaExceeded) {
        return NextResponse.json({
          suggestion: "⚠️ Gemini AI is temporarily unavailable due to API quota limits.\n\nSuggested Schedule Advice:\n• Move overlapping classes to another available time.\n• Keep at least 30 minutes between consecutive classes.\n• Reserve free time for revision and self-study.",
        });
      }

      return NextResponse.json(
        { error: `AI request failed: ${detail}` },
        { status: response.status }
      );
    }

    const suggestion = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";

    if (!suggestion) {
      console.error("Gemini response did not contain text:", JSON.stringify(data, null, 2));
      return NextResponse.json(
        { error: "Gemini returned an empty response." },
        { status: 500 }
      );
    }

    console.log("Gemini response:", JSON.stringify(data, null, 2));
    return NextResponse.json({ suggestion });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Error contacting AI service.";
    console.error("Gemini request failed:", errorMessage);
    return NextResponse.json(
      { error: `AI request failed: ${errorMessage}` },
      { status: 500 }
    );
  }
}