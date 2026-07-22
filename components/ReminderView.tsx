"use client";

import { useMemo } from "react";
import type { Training } from "@/lib/types";
import { deptMeta, MONTHS_ID, DEPT_CODES } from "@/lib/departments";
import { isOverdue } from "@/lib/stats";

export default function ReminderView({ data }: { data: Training[] }) {
  const overdue = useMemo(
    () => data.filter(isOverdue).sort((a, b) => (a.planDate ?? "9999").localeCompare(b.planDate ?? "9999")),
    [data]
  );

  const byDept = DEPT_CODES.map((code) => ({
    code, count: overdue.filter((r) => r.deptCode === code).length,
  })).filter((d) => d.count > 0).sort((a, b) => b.count - a.count);

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reminder Training</h1>
          <p className="page-sub">Training yang tanggalnya sudah lewat tapi belum ditandai terlaksana.</p>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi accent-red">
          <div className="kpi-label">Total Overdue</div>
          <div className="kpi-value">{overdue.length}</div>
          <div className="kpi-sub">Perlu ditindaklanjuti</div>
        </div>
        {byDept.slice(0, 4).map((d) => {
          const m = deptMeta(d.code);
          return (
            <div className="kpi" key={d.code} style={{ borderTop: `3px solid ${m.color}` }}>
              <div className="kpi-label">{m.short}</div>
              <div className="kpi-value">{d.count}</div>
              <div className="kpi-sub">overdue</div>
            </div>
          );
        })}
      </div>

      <div className="card">
        <div className="card-title-lg">Daftar Overdue</div>
        <div className="card-desc">Urut tanggal rencana paling lama.</div>
        {overdue.length === 0 ? (
          <div style={{ textAlign: "center", padding: 40, color: "var(--gray-500)" }}>
            <div style={{ fontSize: 42, marginBottom: 12 }}>🎉</div>
            <div style={{ fontWeight: 700, color: "var(--gray-800)" }}>Tidak ada training overdue</div>
          </div>
        ) : (
          <div style={{ overflowX: "auto", marginTop: 12 }}>
            <table className="dtable">
              <thead>
                <tr>
                  <th style={{ width: 70 }}>Dept</th>
                  <th style={{ width: 56 }}>Bulan</th>
                  <th>Subject</th>
                  <th style={{ width: 150 }}>Trainer</th>
                  <th style={{ width: 110 }}>Tgl Rencana</th>
                </tr>
              </thead>
              <tbody>
                {overdue.map((r) => {
                  const m = deptMeta(r.deptCode);
                  return (
                    <tr key={r.id}>
                      <td><span className="chip" style={{ background: `${m.color}22`, color: m.color, border: `1px solid ${m.color}44` }}>{m.short}</span></td>
                      <td>{MONTHS_ID[r.month].slice(0, 3)}</td>
                      <td style={{ fontWeight: 500 }}>{r.subject}</td>
                      <td style={{ color: "var(--gray-600)" }}>{r.trainer ?? r.facilitator ?? "—"}</td>
                      <td style={{ color: "var(--red)" }}>{r.planDate ?? "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
