import type { Training, Progress, DeptCode, MonthAbbr } from "./types";
import { MONTHS, DEPT_CODES, monthIdx } from "./departments";

// Bulan "sekarang" untuk hitung overdue. 2026 = tahun rencana.
export function currentMonthIdx(now = new Date()): number {
  const y = now.getFullYear();
  if (y === 2026) return now.getMonth();
  if (y > 2026) return 11;
  return -1; // 2026 belum mulai
}

export function isExecuted(t: Training): boolean {
  return t.executed;
}

// Overdue = belum executed & bulan rencananya sudah lewat.
export function isOverdue(t: Training, cmi = currentMonthIdx()): boolean {
  if (t.executed) return false;
  const mi = monthIdx(t.month);
  return mi >= 0 && cmi >= 0 && mi < cmi;
}

// Pending masa depan = belum executed & bulan belum lewat.
export function isFuturePending(t: Training, cmi = currentMonthIdx()): boolean {
  if (t.executed) return false;
  const mi = monthIdx(t.month);
  return mi >= 0 && (cmi < 0 || mi >= cmi);
}

export interface OverviewStats {
  total: number;
  executed: number;
  planned: number;
  overdue: number;
  future: number;
  completionPct: number;
  additional: number;
  additionalExecuted: number;
}

export function computeStats(rows: Training[]): OverviewStats {
  const cmi = currentMonthIdx();
  const total = rows.length;
  const executed = rows.filter(isExecuted).length;
  const overdue = rows.filter((r) => isOverdue(r, cmi)).length;
  const future = rows.filter((r) => isFuturePending(r, cmi)).length;
  const add = rows.filter((r) => r.source === "MONITORING_ADDITIONAL");
  return {
    total,
    executed,
    planned: total - executed,
    overdue,
    future,
    completionPct: total ? Math.round((executed / total) * 100) : 0,
    additional: add.length,
    additionalExecuted: add.filter(isExecuted).length,
  };
}

export function byDept(rows: Training[], code: DeptCode): Training[] {
  return rows.filter((r) => r.deptCode === code);
}

export function byMonth(rows: Training[], m: MonthAbbr): Training[] {
  return rows.filter((r) => r.month === m);
}

export interface DeptStat {
  code: DeptCode;
  total: number;
  executed: number;
  overdue: number;
  pct: number;
}

export function deptStats(rows: Training[]): DeptStat[] {
  return DEPT_CODES.map((code) => {
    const recs = byDept(rows, code);
    const executed = recs.filter(isExecuted).length;
    return {
      code,
      total: recs.length,
      executed,
      overdue: recs.filter((r) => isOverdue(r)).length,
      pct: recs.length ? Math.round((executed / recs.length) * 100) : 0,
    };
  }).filter((d) => d.total > 0);
}

export interface MonthStat {
  month: MonthAbbr;
  total: number;
  executed: number;
}

export function monthStats(rows: Training[]): MonthStat[] {
  return MONTHS.map((month) => {
    const recs = byMonth(rows, month);
    return { month, total: recs.length, executed: recs.filter(isExecuted).length };
  });
}

export function categoryCounts(rows: Training[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of rows) out[r.category] = (out[r.category] ?? 0) + 1;
  return out;
}

// Section = 3 tipe training (port dari prototipe sectionCounts).
export interface SectionCounts { corp: number; dept: number; add: number; }

function sectionOf(cat: string): "corp" | "dept" | "add" {
  const c = cat.toUpperCase();
  if (c.indexOf("COORPORATE") >= 0 || c.indexOf("CORPORATE") >= 0) return "corp";
  if (c.indexOf("ADDITIONAL") >= 0) return "add";
  return "dept";
}

export function sectionCounts(rows: Training[]): SectionCounts {
  const out: SectionCounts = { corp: 0, dept: 0, add: 0 };
  for (const r of rows) out[sectionOf(r.category)]++;
  return out;
}

export interface SectionExec {
  corp: number; dept: number; add: number;
  corpExec: number; deptExec: number; addExec: number;
}
export function sectionCountsExec(rows: Training[]): SectionExec {
  const o: SectionExec = { corp: 0, dept: 0, add: 0, corpExec: 0, deptExec: 0, addExec: 0 };
  for (const r of rows) {
    const s = sectionOf(r.category);
    o[s]++;
    if (r.executed) o[`${s}Exec` as "corpExec" | "deptExec" | "addExec"]++;
  }
  return o;
}

export function modeCounts(rows: Training[]): { online: number; offline: number } {
  let online = 0, offline = 0;
  for (const r of rows) {
    const m = (r.mode ?? "").toLowerCase();
    if (m.includes("online")) online++;
    else if (m.includes("offline")) offline++;
  }
  return { online, offline };
}

export interface TrainerAgg { name: string; deptCode: DeptCode; sessions: number; hours: number; pax: number; lastDate: string | null; }
export function trainerAgg(rows: Training[]): TrainerAgg[] {
  const map: Record<string, TrainerAgg> = {};
  for (const r of rows) {
    const name = (r.trainer ?? r.facilitator ?? "").trim();
    if (!name) continue;
    if (!map[name]) map[name] = { name, deptCode: r.deptCode, sessions: 0, hours: 0, pax: 0, lastDate: null };
    const t = map[name];
    t.sessions++;
    t.hours += r.hours ?? 0;
    t.pax += r.targetPax ?? 0;
    const d = r.actualDate ?? r.planDate;
    if (d && (!t.lastDate || d > t.lastDate)) t.lastDate = d;
  }
  return Object.values(map).sort((a, b) => b.sessions - a.sessions);
}

export interface SubjectAgg { subject: string; count: number; depts: DeptCode[]; lastDate: string | null; }
export function subjectAgg(rows: Training[]): SubjectAgg[] {
  const map: Record<string, SubjectAgg & { deptSet: Set<DeptCode> }> = {};
  for (const r of rows) {
    const key = r.subject.trim().toLowerCase();
    if (!map[key]) map[key] = { subject: r.subject, count: 0, depts: [], deptSet: new Set(), lastDate: null };
    const s = map[key];
    s.count++;
    s.deptSet.add(r.deptCode);
    const d = r.actualDate ?? r.planDate;
    if (d && (!s.lastDate || d > s.lastDate)) s.lastDate = d;
  }
  return Object.values(map).map((s) => ({ subject: s.subject, count: s.count, depts: Array.from(s.deptSet), lastDate: s.lastDate }))
    .sort((a, b) => b.count - a.count);
}

export type MonthStatus = "empty" | "green" | "yellow" | "red" | "current" | "future";

// Status sel bulan (port persis dari prototipe monthCellStatus).
export function monthCellStatus(rows: Training[], month: MonthAbbr, cmi = currentMonthIdx()): MonthStatus {
  const recs = byMonth(rows, month);
  if (recs.length === 0) return "empty";
  const executed = recs.filter(isExecuted).length;
  if (executed === recs.length) return "green";
  if (executed > 0) return "yellow";
  const overdue = recs.filter((r) => isOverdue(r, cmi)).length;
  if (overdue > 0) return "red";
  const mi = monthIdx(month);
  if (mi === cmi) return "current";
  return "future";
}

export function monthBadge(status: MonthStatus): { text: string; bg: string } | null {
  switch (status) {
    case "red": return { text: "Belum", bg: "var(--red)" };
    case "green": return { text: "✓", bg: "var(--green)" };
    case "yellow": return { text: "½", bg: "var(--yellow)" };
    case "current": return { text: "•", bg: "var(--blue)" };
    default: return null;
  }
}

// progress terbaru per dept (dari bulan tertinggi yang tersedia).
export function latestProgressByDept(progress: Progress[]): Record<string, number> {
  const best: Record<string, { mi: number; v: number }> = {};
  for (const p of progress) {
    const mi = monthIdx(p.month);
    if (!best[p.deptCode] || mi > best[p.deptCode].mi) {
      best[p.deptCode] = { mi, v: p.progress };
    }
  }
  const out: Record<string, number> = {};
  for (const k in best) out[k] = best[k].v;
  return out;
}
