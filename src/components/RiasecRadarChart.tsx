"use client";

import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { DIMENSION_CODES, DIMENSION_MAP } from "@/data/vocational-data";
import type { CareerItem, DimensionCode, Locale } from "@/lib/types";

interface Props {
  scores: Record<DimensionCode, number>;
  overlayCareer?: CareerItem | null;
  locale: Locale;
  dark: boolean;
  userLabel: string;
}

export function RiasecRadarChart({
  scores,
  overlayCareer,
  locale,
  dark,
  userLabel,
}: Props) {
  const data = DIMENSION_CODES.map((code) => {
    const dim = DIMENSION_MAP[code];
    return {
      dimension: `${code} · ${locale === "es" ? dim.nameEs : dim.nameEn}`,
      user: Math.round(scores[code] ?? 0),
      career: overlayCareer ? Math.round((overlayCareer.weights[code] ?? 0) * 100) : undefined,
    };
  });

  const gridColor = dark ? "#334155" : "#cbd5e1";
  const textColor = dark ? "#cbd5e1" : "#334155";

  return (
    <div className="h-[340px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke={gridColor} />
          <PolarAngleAxis
            dataKey="dimension"
            tick={{ fill: textColor, fontSize: 12, fontWeight: 500 }}
          />
          <PolarRadiusAxis
            angle={30}
            domain={[0, 100]}
            tick={{ fill: textColor, fontSize: 10 }}
          />
          <Radar
            name={userLabel}
            dataKey="user"
            stroke="#4f46e5"
            fill="#6366f1"
            fillOpacity={0.38}
            strokeWidth={2.5}
          />
          {overlayCareer && (
            <Radar
              name={locale === "es" ? overlayCareer.nameEs : overlayCareer.nameEn}
              dataKey="career"
              stroke="#10b981"
              fill="#10b981"
              fillOpacity={0.2}
              strokeWidth={2}
              strokeDasharray="4 4"
            />
          )}
          <Tooltip
            contentStyle={{
              backgroundColor: dark ? "#0f172a" : "#ffffff",
              borderColor: dark ? "#334155" : "#e2e8f0",
              borderRadius: "10px",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
