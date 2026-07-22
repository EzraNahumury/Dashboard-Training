// Skema data inti — cerminan sheet DATA / PROGRESS di Google Sheets.

export type DeptCode =
  | "SM" | "IT" | "FIN" | "FBP" | "FO"
  | "HK" | "FBS" | "ENG" | "HR" | "GEN";

export type TrainingSource = "PLAN" | "MONITORING" | "MONITORING_ADDITIONAL";

export type MonthAbbr =
  | "Jan" | "Feb" | "Mar" | "Apr" | "May" | "Jun"
  | "Jul" | "Aug" | "Sep" | "Oct" | "Nov" | "Dec";

// Satu baris = satu training (di sheet DATA).
export interface Training {
  id: string;
  deptCode: DeptCode;
  category: string;            // MANDATORY COORPORATE | MANDATORY DEPARTMENT | ADDITIONAL
  month: MonthAbbr;
  mode: string | null;         // Online | Offline
  subject: string;
  trainer: string | null;
  planDate: string | null;     // ISO YYYY-MM-DD
  targetPax: number | null;
  hours: number | null;
  executed: boolean;
  actualDate: string | null;   // ISO YYYY-MM-DD
  facilitator: string | null;
  source: TrainingSource;
}

// Sheet PROGRESS: % realisasi per (bulan, dept).
export interface Progress {
  month: MonthAbbr;
  deptCode: DeptCode;
  progress: number;            // 0..1
}

export interface DataSet {
  data: Training[];
  progress: Progress[];
  meta?: {
    generatedAt?: string;
    source?: string;
    totalTrainings?: number;
    monitoringFiles?: number;
  };
}
