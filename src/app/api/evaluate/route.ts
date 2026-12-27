import { NextRequest, NextResponse } from "next/server";
import { evaluateAssessment } from "@/lib/scoring";
import { checkRateLimit, evaluateRequestSchema } from "@/lib/security";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`eval:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = evaluateRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid answers payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const assessmentId = parsed.data.assessmentId || crypto.randomUUID();
    // Always compute scores and recommendations exclusively on the server
    const result = evaluateAssessment(assessmentId, parsed.data.answers);

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to process evaluation request." },
      { status: 400 }
    );
  }
}
