// src/app/api/gemini/route.ts
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/authorize";
import { generateWithGemini } from "@/lib/gemini";

/**
 * POST /api/ai/gemini
 * Temporary test endpoint for Gemini
 */
export async function POST(req: NextRequest) {
  try {
    await requireAuth();

    const body = await req.json();
    const prompt = body?.prompt;

    if (!prompt || typeof prompt !== "string") {
      return NextResponse.json(
        { error: "Prompt is required" },
        { status: 400 }
      );
    }

    const text = await generateWithGemini(prompt);

    return NextResponse.json({ text });
  } catch (err: any) {
    console.error("Gemini API error:", err);
    return NextResponse.json(
      { error: err.message || "AI error" },
      { status: 500 }
    );
  }
}
