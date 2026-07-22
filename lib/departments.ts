import type { DeptCode, MonthAbbr } from "./types";

export interface DeptMeta {
  name: string;
  short: string;
  color: string;
}

// Port dari prototipe Katalog_Training_2026.html.
export const DEPARTMENTS: Record<DeptCode, DeptMeta> = {
  SM:  { name: "Sales & Marketing",       short: "S&M",     color: "#E67E22" },
  IT:  { name: "Information Technology",  short: "IT",      color: "#2B6E71" },
  FIN: { name: "Finance / Accounting",    short: "Finance", color: "#33436B" },
  FBP: { name: "F&B Product (Kitchen)",   short: "FBP",     color: "#9C7A26" },
  FO:  { name: "Front Office",            short: "FO",      color: "#C0392B" },
  HK:  { name: "Housekeeping",            short: "HK",      color: "#16A085" },
  FBS: { name: "F&B Service",             short: "FBS",     color: "#D68910" },
  ENG: { name: "Engineering",             short: "ENG",     color: "#4A5568" },
  HR:  { name: "Human Resources",         short: "HR",      color: "#7B4B94" },
  GEN: { name: "Generic / All Dept",      short: "Generic", color: "#5A6C7D" },
};

export const DEPT_CODES = Object.keys(DEPARTMENTS) as DeptCode[];

export const MONTHS: MonthAbbr[] = [
  "Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec",
];

export const MONTHS_ID: Record<MonthAbbr, string> = {
  Jan:"Januari", Feb:"Februari", Mar:"Maret", Apr:"April", May:"Mei", Jun:"Juni",
  Jul:"Juli", Aug:"Agustus", Sep:"September", Oct:"Oktober", Nov:"November", Dec:"Desember",
};

export function monthIdx(m: string): number {
  return MONTHS.indexOf(m as MonthAbbr);
}

export function deptMeta(code: DeptCode): DeptMeta {
  return DEPARTMENTS[code] ?? { name: code, short: code, color: "#6B7280" };
}
