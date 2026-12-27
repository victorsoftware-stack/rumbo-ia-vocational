import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "rumbo-ia-vocational",
    databaseConfigured: isDatabaseConfigured(),
    timestamp: new Date().toISOString(),
  });
}
