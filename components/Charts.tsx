"use client";

import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
  PieChart, Pie, Legend, CartesianGrid, ComposedChart, Area, Line,
} from "recharts";

const TOOLTIP = {
  contentStyle: { background: "#1F2937", border: "none", borderRadius: 6, padding: 10, fontSize: 12 },
  labelStyle: { color: "#fff", fontWeight: 600, fontSize: 13 },
  itemStyle: { color: "#E5E7EB" },
};
const TICK = { fontSize: 11, fill: "#4B5563" };

/** Jumlah Sesi per Departemen — horizontal bar, warna per dept, tanpa legend. */
export function DeptTotalBar({
  data,
}: {
  data: { name: string; total: number; color: string }[];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ left: 4, right: 20, top: 4, bottom: 4 }}>
        <CartesianGrid horizontal={false} stroke="#F3F4F6" />
        <XAxis type="number" tick={TICK} allowDecimals={false} />
        <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: "#4B5563" }} width={130} />
        <Tooltip {...TOOLTIP} cursor={{ fill: "rgba(0,0,0,.03)" }} />
        <Bar dataKey="total" name="Jumlah Sesi" radius={[0, 4, 4, 0]} maxBarSize={26}>
          {data.map((d, i) => <Cell key={i} fill={d.color} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Progress per Departemen — vertical stacked: Terlaksana (hijau) + Belum (abu). */
export function DeptProgressBar({
  data,
}: {
  data: { short: string; executed: number; remaining: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ left: 0, right: 8, top: 4, bottom: 4 }}>
        <CartesianGrid vertical={false} stroke="#F3F4F6" />
        <XAxis dataKey="short" tick={TICK} />
        <YAxis tick={TICK} allowDecimals={false} />
        <Tooltip {...TOOLTIP} cursor={{ fill: "rgba(0,0,0,.03)" }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="executed" stackId="a" name="Terlaksana" fill="#16A34A" maxBarSize={36} radius={[0, 0, 0, 0]} />
        <Bar dataKey="remaining" stackId="a" name="Belum" fill="#E5E7EB" maxBarSize={36} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Progress YTD per Bulan — kumulatif Plan (dashed) vs Actual (area, warna dept). */
export function DeptYTDLine({
  data, color,
}: {
  data: { month: string; plan: number; actual: number | null }[];
  color: string;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 4 }}>
        <CartesianGrid vertical={false} stroke="#F3F4F6" />
        <XAxis dataKey="month" tick={TICK} />
        <YAxis tick={TICK} allowDecimals={false} />
        <Tooltip {...TOOLTIP} />
        <Legend verticalAlign="top" align="right" wrapperStyle={{ fontSize: 12 }} />
        <Area type="monotone" dataKey="actual" name="Actual (Kumulatif)" stroke={color} fill={color} fillOpacity={0.13} strokeWidth={2} connectNulls={false} dot={{ r: 3, fill: color }} />
        <Line type="monotone" dataKey="plan" name="Plan (Kumulatif)" stroke="#9CA3AF" strokeDasharray="4 4" strokeWidth={2} dot={{ r: 2, fill: "#9CA3AF" }} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

/** MTD Actual per Bulan — grouped bar Plan (abu) vs Actual (warna dept). */
export function DeptMTDBar({
  data, color,
}: {
  data: { month: string; plan: number; actual: number }[];
  color: string;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 4 }}>
        <CartesianGrid vertical={false} stroke="#F3F4F6" />
        <XAxis dataKey="month" tick={TICK} />
        <YAxis tick={TICK} allowDecimals={false} />
        <Tooltip {...TOOLTIP} cursor={{ fill: "rgba(0,0,0,.03)" }} />
        <Legend verticalAlign="top" align="right" wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="plan" name="Plan" fill="#E5E7EB" maxBarSize={22} radius={[3, 3, 0, 0]} />
        <Bar dataKey="actual" name="Actual" fill={color} maxBarSize={22} radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

type Serie = { key: string; name: string; color: string };

/** Grouped/stacked bar generik. xKey = kolom label. */
export function MultiBar({
  data, xKey, series, stacked = false, height,
}: {
  data: Record<string, string | number>[];
  xKey: string;
  series: Serie[];
  stacked?: boolean;
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height ?? "100%"}>
      <BarChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 4 }}>
        <CartesianGrid vertical={false} stroke="#F3F4F6" />
        <XAxis dataKey={xKey} tick={TICK} />
        <YAxis tick={TICK} allowDecimals={false} />
        <Tooltip {...TOOLTIP} cursor={{ fill: "rgba(0,0,0,.03)" }} />
        <Legend verticalAlign="top" align="right" wrapperStyle={{ fontSize: 12 }} />
        {series.map((s, i) => (
          <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} stackId={stacked ? "a" : undefined}
            maxBarSize={40} radius={stacked ? (i === series.length - 1 ? [3, 3, 0, 0] : [0, 0, 0, 0]) : [3, 3, 0, 0]} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Horizontal bar 1 seri (label + value), warna tunggal. */
export function HBar({
  data, color, height,
}: {
  data: { label: string; value: number }[];
  color: string;
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height ?? "100%"}>
      <BarChart data={data} layout="vertical" margin={{ left: 4, right: 20, top: 4, bottom: 4 }}>
        <CartesianGrid horizontal={false} stroke="#F3F4F6" />
        <XAxis type="number" tick={TICK} allowDecimals={false} />
        <YAxis type="category" dataKey="label" tick={{ fontSize: 11, fill: "#4B5563" }} width={150} />
        <Tooltip {...TOOLTIP} cursor={{ fill: "rgba(0,0,0,.03)" }} />
        <Bar dataKey="value" name="Sesi" fill={color} radius={[0, 4, 4, 0]} maxBarSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Section donut — Department / Corporate / Additional. */
export function SectionDonut({
  data,
}: {
  data: { name: string; value: number }[];
}) {
  const COLORS = ["#E67E22", "#33436B", "#0F766E"]; // Department, Corporate, Additional
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius="65%" outerRadius="92%" paddingAngle={1}>
          {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="none" />)}
        </Pie>
        <Legend verticalAlign="bottom" wrapperStyle={{ fontSize: 12 }} />
        <Tooltip {...TOOLTIP} />
      </PieChart>
    </ResponsiveContainer>
  );
}
