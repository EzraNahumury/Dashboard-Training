"use client";

import { useMemo, useState } from "react";
import type { Training, DeptCode } from "@/lib/types";
import { DEPARTMENTS, DEPT_CODES, MONTHS, MONTHS_ID, deptMeta, monthIdx } from "@/lib/departments";
import { currentMonthIdx, isExecuted, monthCellStatus, monthBadge } from "@/lib/stats";
import { DeptYTDLine, DeptMTDBar } from "@/components/Charts";

function pct(a: number, b: number) { return b ? Math.round((a / b) * 100) : 0; }

function execMonthIdx(t: Training): number {
  if (t.actualDate) {
    const d = new Date(t.actualDate);
    if (!isNaN(d.getTime())) return d.getMonth();
  }
  return monthIdx(t.month);
}

function sectionChip(cat: string) {
  const c = cat.toUpperCase();
  if (c.includes("COORPORATE") || c.includes("CORPORATE")) return <span className="chip chip-blue">Corporate</span>;
  if (c.includes("ADDITIONAL")) return <span className="chip chip-teal">Additional</span>;
  return <span className="chip chip-orange">Department</span>;
}

export default function DepartmentView({ data }: { data: Training[] }) {
  const present = DEPT_CODES.filter((c) => data.some((r) => r.deptCode === c));
  const [dept, setDept] = useState<DeptCode>(present[0] ?? "SM");
  const [fMonth, setFMonth] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [fSearch, setFSearch] = useState("");

  const meta = deptMeta(dept);
  const cmi = currentMonthIdx();
  const currentMonth = cmi >= 0 ? MONTHS[cmi] : null;

  const records = useMemo(() => data.filter((r) => r.deptCode === dept), [data, dept]);

  const total = records.length;
  const executed = records.filter(isExecuted).length;
  const rate = pct(executed, total);
  const ytd = records.filter((r) => monthIdx(r.month) <= cmi);
  const ytdExec = ytd.filter(isExecuted).length;
  const mtd = currentMonth ? records.filter((r) => r.month === currentMonth) : [];
  const mtdExec = mtd.filter(isExecuted).length;
  const add = records.filter((r) => r.category.toUpperCase().includes("ADDITIONAL"));
  const addExec = add.filter(isExecuted).length;

  // Chart data
  const ytdData = useMemo(() => {
    let planRun = 0;
    return MONTHS.map((m, i) => {
      planRun += records.filter((r) => r.month === m).length;
      const actual = records.filter((r) => isExecuted(r) && execMonthIdx(r) <= i).length;
      return { month: MONTHS_ID[m].slice(0, 3), plan: planRun, actual: i <= cmi ? actual : null };
    });
  }, [records, cmi]);

  const mtdData = useMemo(() =>
    MONTHS.map((m, i) => ({
      month: MONTHS_ID[m].slice(0, 3),
      plan: records.filter((r) => r.month === m).length,
      actual: records.filter((r) => isExecuted(r) && execMonthIdx(r) === i).length,
    })), [records]);

  const tableRows = useMemo(() => {
    let rows = records.slice();
    if (fMonth) rows = rows.filter((r) => r.month === fMonth);
    if (fStatus) rows = rows.filter((r) => (fStatus === "executed" ? r.executed : !r.executed));
    if (fSearch) {
      const q = fSearch.toLowerCase();
      rows = rows.filter((r) => r.subject.toLowerCase().includes(q) || (r.trainer ?? "").toLowerCase().includes(q));
    }
    return rows.sort((a, b) => (a.planDate ?? "9999").localeCompare(b.planDate ?? "9999"));
  }, [records, fMonth, fStatus, fSearch]);

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Per Departemen</h1>
          <p className="page-sub">Detail training, chart MTD &amp; YTD, dan daftar per departemen</p>
        </div>
      </div>

      <div className="dept-tabs">
        {present.map((code) => (
          <button key={code} className={`dept-tab ${code === dept ? "active" : ""}`} onClick={() => setDept(code)}>
            {DEPARTMENTS[code].short}
          </button>
        ))}
      </div>

      <div className="kpi-grid">
        <div className="kpi accent" style={{ borderTopColor: meta.color }}>
          <div className="kpi-label">Total Training {meta.short}</div>
          <div className="kpi-value">{total}</div>
          <div className="kpi-sub">Terjadwal 2026</div>
        </div>
        <div className="kpi accent-green">
          <div className="kpi-label">Terlaksana YTD</div>
          <div className="kpi-value">{ytdExec}/{ytd.length}</div>
          <div className="kpi-sub">{pct(ytdExec, ytd.length)}% dari yang seharusnya</div>
        </div>
        <div className="kpi accent-blue">
          <div className="kpi-label">MTD ({currentMonth ? MONTHS_ID[currentMonth] : "—"})</div>
          <div className="kpi-value">{mtdExec}/{mtd.length}</div>
          <div className="kpi-sub">Progress bulan berjalan</div>
        </div>
        <div className="kpi accent-red">
          <div className="kpi-label">Total YTD Rate</div>
          <div className="kpi-value">{rate}%</div>
          <div className="kpi-sub">Terlaksana / total tahun</div>
          <div className="kpi-progress-bar"><div className="kpi-progress-fill" style={{ width: `${rate}%`, background: meta.color }} /></div>
        </div>
        <div className="kpi accent-teal">
          <div className="kpi-label">Additional Terlaksana</div>
          <div className="kpi-value">{addExec}/{add.length}</div>
          <div className="kpi-sub">{add.length > 0 ? `${pct(addExec, add.length)}% dari additional` : "Belum ada additional"}</div>
        </div>
      </div>

      <div className="grid-2 mb-24">
        <div className="card">
          <div className="card-title-lg">Progress YTD per Bulan</div>
          <div className="card-desc">Kumulatif training terlaksana vs rencana {meta.short}</div>
          <div className="chart-wrap"><DeptYTDLine data={ytdData} color={meta.color} /></div>
        </div>
        <div className="card">
          <div className="card-title-lg">MTD Actual per Bulan</div>
          <div className="card-desc">Bar chart training terlaksana vs rencana per bulan</div>
          <div className="chart-wrap"><DeptMTDBar data={mtdData} color={meta.color} /></div>
        </div>
      </div>

      <div className="card mb-24">
        <div className="card-title-lg">Distribusi Bulanan · {meta.name}</div>
        <div className="card-desc">Warna merah = ada training belum terlaksana di dept ini</div>
        <div className="month-grid">
          {MONTHS.map((m) => {
            const status = monthCellStatus(records, m, cmi);
            const recs = records.filter((r) => r.month === m);
            const ex = recs.filter(isExecuted).length;
            const badge = monthBadge(status);
            const cls = status === "empty" ? "" : `status-${status}`;
            return (
              <button key={m} className={`month-cell ${cls}`} style={{ textAlign: "left" }} onClick={() => setFMonth(m)}>
                <div className="month-name">{MONTHS_ID[m]}</div>
                <div className="month-stats">{ex}/{recs.length} sesi</div>
                {badge && <span className="month-badge" style={{ background: badge.bg }}>{badge.text}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="card">
        <div className="card-title-lg">Daftar Training {meta.short}</div>
        <div className="card-desc">{tableRows.length} training ditampilkan</div>
        <div className="filter-bar">
          <select className="filter-select" value={fMonth} onChange={(e) => setFMonth(e.target.value)}>
            <option value="">Semua Bulan</option>
            {MONTHS.map((m) => <option key={m} value={m}>{MONTHS_ID[m]}</option>)}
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
                <th style={{ width: 60 }}>Bulan</th>
                <th>Subject</th>
                <th style={{ width: 150 }}>Trainer</th>
                <th style={{ width: 100 }}>Tanggal</th>
                <th style={{ width: 110 }}>Section</th>
                <th style={{ width: 100 }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.map((r) => (
                <tr key={r.id}>
                  <td>{r.executed ? <span style={{ color: "var(--green)" }}>✓</span> : "—"}</td>
                  <td>{MONTHS_ID[r.month].slice(0, 3)}</td>
                  <td style={{ fontWeight: 500 }}>{r.subject}</td>
                  <td style={{ color: "var(--gray-600)" }}>{r.trainer ?? r.facilitator ?? "—"}</td>
                  <td style={{ color: "var(--gray-600)" }}>{r.actualDate ?? r.planDate ?? "—"}</td>
                  <td>{sectionChip(r.category)}</td>
                  <td>
                    {r.executed
                      ? <span className="chip chip-green" style={{ background: "var(--green-soft)", color: "var(--green)" }}>Terlaksana</span>
                      : <span className="chip" style={{ background: "var(--gray-200)", color: "var(--gray-700)" }}>Belum</span>}
                  </td>
                </tr>
              ))}
              {tableRows.length === 0 && (
                <tr><td colSpan={7} style={{ textAlign: "center", color: "var(--gray-500)", padding: 24 }}>Tidak ada training cocok filter</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
