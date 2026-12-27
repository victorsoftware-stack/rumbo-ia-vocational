import { NextRequest, NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { CAREER_MAP, DIMENSION_CODES, DIMENSION_MAP } from "@/data/vocational-data";
import { buildCareerRecommendations, getHollandCode } from "@/lib/scoring";
import { checkRateLimit, pdfRequestSchema } from "@/lib/security";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`pdf:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many PDF requests." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = pdfRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid PDF payload" }, { status: 400 });
    }

    const { locale, result } = parsed.data;
    const scores = result.dimensionScores;
    const hollandCode = getHollandCode(scores);
    const topCareers = buildCareerRecommendations(scores, undefined, 5);

    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595.28, 841.89]); // A4
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);

    const primary = rgb(0.24, 0.29, 0.85);
    const dark = rgb(0.1, 0.12, 0.18);
    const muted = rgb(0.38, 0.42, 0.5);

    let y = 790;
    page.drawRectangle({ x: 0, y: 745, width: 595.28, height: 97, color: primary });
    page.drawText("RumboIA", {
      x: 42,
      y: 795,
      size: 24,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    page.drawText(
      locale === "es"
        ? "Reporte de Orientación Vocacional (Modelo RIASEC)"
        : "Vocational Guidance Report (RIASEC Model)",
      { x: 42, y: 772, size: 12, font: fontReg, color: rgb(0.9, 0.92, 1) }
    );
    page.drawText(`${locale === "es" ? "Código Holland" : "Holland Code"}: ${hollandCode}`, {
      x: 410,
      y: 785,
      size: 13,
      font: fontBold,
      color: rgb(1, 1, 1),
    });

    y = 708;
    page.drawText(
      locale === "es" ? "Puntajes por Dimensión RIASEC" : "RIASEC Dimension Scores",
      { x: 42, y, size: 14, font: fontBold, color: dark }
    );
    y -= 24;

    for (const code of DIMENSION_CODES) {
      const dim = DIMENSION_MAP[code];
      const val = scores[code] ?? 0;
      const label = locale === "es" ? dim.nameEs : dim.nameEn;
      page.drawText(`${code} - ${label}`, { x: 42, y, size: 11, font: fontBold, color: dark });
      page.drawRectangle({
        x: 185,
        y: y - 2,
        width: 280,
        height: 11,
        color: rgb(0.92, 0.94, 0.97),
      });
      page.drawRectangle({
        x: 185,
        y: y - 2,
        width: Math.max(4, (val / 100) * 280),
        height: 11,
        color: primary,
      });
      page.drawText(`${val.toFixed(1)}%`, { x: 478, y, size: 11, font: fontBold, color: dark });
      y -= 26;
    }

    y -= 18;
    page.drawText(
      locale === "es" ? "Top 5 Carreras Recomendadas" : "Top 5 Recommended Careers",
      { x: 42, y, size: 14, font: fontBold, color: dark }
    );
    y -= 24;

    for (let i = 0; i < topCareers.length; i++) {
      const rec = topCareers[i];
      const career = CAREER_MAP[rec.slug];
      if (!career) continue;
      const name = locale === "es" ? career.nameEs : career.nameEn;
      const exp = locale === "es" ? rec.explanationEs : rec.explanationEn;

      page.drawRectangle({
        x: 42,
        y: y - 48,
        width: 511,
        height: 60,
        color: rgb(0.96, 0.97, 0.99),
      });
      page.drawText(`${i + 1}. ${name}`, {
        x: 54,
        y: y - 6,
        size: 12,
        font: fontBold,
        color: dark,
      });
      page.drawText(`${rec.affinity.toFixed(1)}%`, {
        x: 496,
        y: y - 6,
        size: 12,
        font: fontBold,
        color: primary,
      });
      page.drawText(exp.slice(0, 95), {
        x: 54,
        y: y - 26,
        size: 9.5,
        font: fontReg,
        color: muted,
      });
      if (exp.length > 95) {
        page.drawText(exp.slice(95, 190), {
          x: 54,
          y: y - 39,
          size: 9.5,
          font: fontReg,
          color: muted,
        });
      }
      y -= 74;
    }

    page.drawText(
      locale === "es"
        ? "Aviso: Herramienta orientativa educativa basada en RIASEC. No sustituye un diagnóstico psicológico clínico."
        : "Note: Educational guidance tool based on RIASEC. Does not replace a clinical psychological diagnosis.",
      { x: 42, y: 40, size: 8.5, font: fontReg, color: muted }
    );

    const bytes = await pdfDoc.save();
    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="rumboia-report-${hollandCode}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to generate PDF report." }, { status: 500 });
  }
}
