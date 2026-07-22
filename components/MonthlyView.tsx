"use client";

import { useMemo, useState } from "react";
import type { Training } from "@/lib/types";
import { DEPARTMENTS, DEPT_CODES, MONTHS, MONTHS_ID, deptMeta } from "@/lib/departments";
import { currentMonthIdx, isExecuted, isOverdue, monthCellStatus, monthBadge } from "@/lib/stats";

export default function MonthlyView({ data }: { data: Training[] }) {
  const cmi = currentMonthIdx();
  const [sel, setSel] = useState(MONTHS[cmi >= 0 ? cmi : 0]);
  const [fDept, setFDept] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [fSearch, setFSearch] = useState("");

  const monthRecs = useMemo(() => data.filter((r) => r.month === sel), [data, sel]);
  const executed = monthRecs.filter(isExecuted).length;

  const rows = useMemo(() => {
    let r = monthRecs.slice();
    if (fDept) r = r.filter((x) => x.deptCode === fDept);
    if (fStatus) r = r.filter((x) => (fStatus === "executed" ? x.executed : !x.executed));
    if (fSearch) {
      const q = fSearch.toLowerCase();
      r = r.filter((x) => x.subject.toLowerCase().includes(q) || (x.trainer ?? "").toLowerCase().includes(q));
    }
    return r.sort((a, b) => (a.planDate ?? "9999").localeCompare(b.planDate ?? "9999"));
  }, [monthRecs, fDept, fStatus, fSearch]);

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Distribusi Bulanan</h1>
          <p className="page-sub">Detail training per bulan · klik bulan untuk lihat rinciannya</p>
        </div>
      </div>

      <div className="card mb-24">
        <div className="card-title-lg">Grid Bulan Berjalan 2026</div>
        <div className="card-desc">Warna dihitung per status pelaksanaan. Klik salah satu bulan.</div>
        <div className="legend">
          <div className="legend-item"><span className="legend-dot" style={{ background: "var(--green)" }} />Terlaksana penuh</div>
          <div className="legend-item"><span className="legend-dot" style={{ background: "var(--yellow)" }} />Sebagian</div>
          <div className="legend-item"><span className="legend-dot" style={{ background: "var(--red)" }} />Belum</div>
          <div className="legend-item"><span className="legend-dot" style={{ background: "var(--blue)" }} />Bulan berjalan</div>
          <div className="legend-item"><span className="legend-dot" style={{ background: "var(--gray-300)" }} />Mendatang</div>
        </div>
        <div className="month-grid">
          {MONTHS.map((m) => {
            const status = monthCellStatus(data, m, cmi);
            const recs = data.filter((r) => r.month === m);
            const ex = recs.filter(isExecuted).length;
            const badge = monthBadge(status);
            const cls = status === "empty" ? "" : `status-${status}`;
            return (
              <button key={m} className={`month-cell ${cls}`} style={{ textAlign: "left", boxShadow: m === sel ? "0 0 0 2px var(--brand-orange)" : undefined, borderColor: m === sel ? "var(--brand-orange)" : undefined }} onClick={() => setSel(m)}>
                <div className="month-name">{MONTHS_ID[m]}</div>
                <div className="month-stats">{ex}/{recs.length} sesi</div>
                {badge && <span className="month-badge" style={{ background: badge.bg }}>{badge.text}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="card">
        <div className="card-title-lg">Detail Training · {MONTHS_ID[sel]}</div>
        <div className="card-desc">{executed}/{monthRecs.length} sesi terlaksana</div>
        <div className="filter-bar">
          <select className="filter-select" value={fDept} onChange={(e) => setFDept(e.target.value)}>
            <option value="">Semua Departemen</option>
            {DEPT_CODES.map((c) => <option key={c} value={c}>{DEPARTMENTS[c].name}</option>)}
          </select>
          <select className="filter-select" value={fStatus} onChange={(e) => setFStatus(e.target.value)}>
            <option value="">Semua Status</option>
            <option value="executed">Terlaksana</option>
            <option value="planned">Belum</option>
          </select>
          <input className="filter-input" placeholder="Cari subject/trainer…" value={fSearch} onChange={(e) => setFSearch(e.target.value)} />
        </div>
        <div style={{ overflowX: "auto" }}>
          <table className="dtable">
            <thead>
              <tr>
                <th style={{ width: 40 }}>✓</th>
                <th style={{ width: 80 }}>Dept</th>
                <th>Subject</th>
                <th style={{ width: 140 }}>Trainer</th>
                <th style={{ width: 100 }}>Tanggal</th>
                <th style={{ width: 100 }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const m = deptMeta(r.deptCode);
                const overdue = isOverdue(r);
                return (
                  <tr key={r.id}>
                    <td>{r.executed ? <span style={{ color: "var(--green)" }}>✓</span> : "—"}</td>
                    <td><span className="chip" style={{ background: `${m.color}22`, color: m.color, border: `1px solid ${m.color}44` }}>{m.short}</span></td>
                    <td style={{ fontWeight: 500 }}>{r.subject}</td>
                    <td style={{ color: "var(--gray-600)" }}>{r.trainer ?? r.facilitator ?? "—"}</td>
                    <td style={{ color: "var(--gray-600)" }}>{r.actualDate ?? r.planDate ?? "—"}</td>
                    <td>
                      {r.executed
                        ? <span className="chip chip-teal" style={{ background: "var(--green-soft)", color: "var(--green)", border: "none" }}>Terlaksana</span>
                        : overdue
                          ? <span className="chip" style={{ background: "var(--red-soft)", color: "var(--red)" }}>Belum</span>
                          : <span className="chip" style={{ background: "var(--gray-200)", color: "var(--gray-700)" }}>Planned</span>}
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && <tr><td colSpan={6} style={{ textAlign: "center", color: "var(--gray-500)", padding: 24 }}>Tidak ada training di {MONTHS_ID[sel]} dengan filter ini</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
