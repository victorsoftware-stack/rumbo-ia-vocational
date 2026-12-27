import { NextRequest, NextResponse } from "next/server";
import { CAREERS } from "@/data/vocational-data";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const level = searchParams.get("level") || "all";

  const filtered = CAREERS.filter((c) => {
    const matchesLevel = level === "all" || c.level === level;
    const matchesQuery =
      !q ||
      c.nameEs.toLowerCase().includes(q) ||
      c.nameEn.toLowerCase().includes(q) ||
      c.areaEs.toLowerCase().includes(q) ||
      c.areaEn.toLowerCase().includes(q);
    return matchesLevel && matchesQuery;
  });

  return NextResponse.json({
    count: filtered.length,
    careers: filtered,
  });
}
