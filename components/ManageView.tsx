"use client";

import { useMemo, useState } from "react";
import type { Training } from "@/lib/types";
import { DEPARTMENTS, DEPT_CODES, MONTHS, MONTHS_ID, deptMeta } from "@/lib/departments";
import { isOverdue } from "@/lib/stats";

const SECTIONS = [
  { v: "MANDATORY DEPARTMENT", l: "Mandatory Department" },
  { v: "MANDATORY COORPORATE", l: "Mandatory Corporate" },
  { v: "ADDITIONAL", l: "Additional" },
];

export default function ManageView({ data }: { data: Training[] }) {
  const [fDept, setFDept] = useState("");
  const [fMonth, setFMonth] = useState("");
  const [fSection, setFSection] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [fSearch, setFSearch] = useState("");

  const rows = useMemo(() => {
    let r = data.slice();
    if (fDept) r = r.filter((x) => x.deptCode === fDept);
    if (fMonth) r = r.filter((x) => x.month === fMonth);
    if (fSection) r = r.filter((x) => x.category.toUpperCase() === fSection);
    if (fStatus) r = r.filter((x) => (fStatus === "executed" ? x.executed : !x.executed));
    if (fSearch) {
      const q = fSearch.toLowerCase();
      r = r.filter((x) => x.subject.toLowerCase().includes(q) || (x.trainer ?? "").toLowerCase().includes(q));
    }
    return r.sort((a, b) => a.deptCode.localeCompare(b.deptCode) || (a.planDate ?? "9999").localeCompare(b.planDate ?? "9999"));
  }, [data, fDept, fMonth, fSection, fStatus, fSearch]);

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Kelola Data</h1>
          <p className="page-sub">Lihat &amp; filter semua data training di Google Sheets.</p>
        </div>
        <a href="/upload" className="pill pill-blue" style={{ textDecoration: "none" }}>↑ Upload Excel</a>
      </div>

      <div className="card mb-24">
        <div className="card-title-lg">Filter Data</div>
        <div className="filter-bar">
          <select className="filter-select" value={fDept} onChange={(e) => setFDept(e.target.value)}>
            <option value="">Semua Departemen</option>
            {DEPT_CODES.map((c) => <option key={c} value={c}>{DEPARTMENTS[c].name}</option>)}
          </select>
          <select className="filter-select" value={fMonth} onChange={(e) => setFMonth(e.target.value)}>
            <option value="">Semua Bulan</option>
            {MONTHS.map((m) => <option key={m} value={m}>{MONTHS_ID[m]}</option>)}
          </select>
          <select className="filter-select" value={fSection} onChange={(e) => setFSection(e.target.value)}>
            <option value="">Semua Section</option>
            {SECTIONS.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}
          </select>
          <select className="filter-select" value={fStatus} onChange={(e) => setFStatus(e.target.value)}>
            <option value="">Semua Status</option>
            <option value="executed">Terlaksana</option>
            <option value="planned">Belum</option>
          </select>
          <input className="filter-input" placeholder="Cari subject/trainer…" value={fSearch} onChange={(e) => setFSearch(e.target.value)} />
        </div>
      </div>

      <div className="card">
        <div className="card-title-lg">Data Training <span style={{ color: "var(--gray-500)", fontWeight: 500 }}>({rows.length} record)</span></div>
        <div className="card-desc">Sumber: sheet DATA. Edit/hapus per baris menyusul (butuh endpoint tulis).</div>
        <div style={{ overflowX: "auto" }}>
          <table className="dtable">
            <thead>
              <tr>
                <th style={{ width: 40 }}>✓</th>
                <th style={{ width: 70 }}>Dept</th>
                <th style={{ width: 56 }}>Bulan</th>
                <th>Subject</th>
                <th style={{ width: 140 }}>Trainer</th>
                <th style={{ width: 100 }}>Tanggal</th>
                <th style={{ width: 110 }}>Section</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const m = deptMeta(r.deptCode);
                return (
                  <tr key={r.id}>
                    <td>{r.executed ? <span style={{ color: "var(--green)" }}>✓</span> : isOverdue(r) ? <span style={{ color: "var(--red)" }}>!</span> : "—"}</td>
                    <td><span className="chip" style={{ background: `${m.color}22`, color: m.color, border: `1px solid ${m.color}44` }}>{m.short}</span></td>
                    <td>{MONTHS_ID[r.month].slice(0, 3)}</td>
                    <td style={{ fontWeight: 500 }}>{r.subject}</td>
                    <td style={{ color: "var(--gray-600)" }}>{r.trainer ?? r.facilitator ?? "—"}</td>
                    <td style={{ color: "var(--gray-600)" }}>{r.actualDate ?? r.planDate ?? "—"}</td>
                    <td><span className="chip" style={{ background: "var(--gray-200)", color: "var(--gray-700)" }}>{r.category.replace("MANDATORY ", "")}</span></td>
                  </tr>
                );
              })}
              {rows.length === 0 && <tr><td colSpan={7} style={{ textAlign: "center", color: "var(--gray-500)", padding: 24 }}>Tidak ada data cocok filter</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
