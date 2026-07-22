"use client";

import type { Training } from "@/lib/types";
import { deptMeta } from "@/lib/departments";
import { isExecuted, trainerAgg, subjectAgg } from "@/lib/stats";
import { HBar } from "@/components/Charts";

function pct(a: number, b: number) { return b ? Math.round((a / b) * 100) : 0; }

export default function TopicView({ data }: { data: Training[] }) {
  const executed = data.filter(isExecuted);
  const trainers = trainerAgg(executed);
  const subjects = subjectAgg(executed);
  const totalHours = executed.reduce((s, r) => s + (r.hours ?? 0), 0);
  const totalPax = executed.reduce((s, r) => s + (r.targetPax ?? 0), 0);
  const plannedTrainers = new Set(data.map((r) => (r.trainer ?? r.facilitator ?? "").trim()).filter(Boolean)).size;
  const plannedSubjects = new Set(data.map((r) => r.subject.trim().toLowerCase())).size;

  if (executed.length === 0) {
    return (
      <>
        <Header />
        <div className="card">
          <div style={{ textAlign: "center", padding: 40, color: "var(--gray-500)" }}>
            <div style={{ fontSize: 42, marginBottom: 12 }}>📊</div>
            <div style={{ fontWeight: 700, fontSize: 16, color: "var(--gray-800)" }}>Belum ada data aktual</div>
            <div style={{ maxWidth: 480, margin: "8px auto 0" }}>Upload file Monitoring bulanan agar training terlaksana muncul di sini.</div>
          </div>
        </div>
      </>
    );
  }

  const trainerBar = trainers.slice(0, 15).map((t) => ({ label: t.name, value: t.sessions }));
  const subjectBar = subjects.slice(0, 10).map((s) => ({ label: s.subject.length > 34 ? s.subject.slice(0, 34) + "…" : s.subject, value: s.count }));

  return (
    <>
      <Header />

      <div className="kpi-grid">
        <div className="kpi accent">
          <div className="kpi-label">Trainer Aktif</div>
          <div className="kpi-value">{trainers.length}</div>
          <div className="kpi-sub">dari {plannedTrainers} trainer di plan</div>
        </div>
        <div className="kpi accent-blue">
          <div className="kpi-label">Topik Sudah Dijalankan</div>
          <div className="kpi-value">{subjects.length}</div>
          <div className="kpi-sub">dari {plannedSubjects} topik di plan</div>
        </div>
        <div className="kpi accent-green">
          <div className="kpi-label">Total Sesi Terlaksana</div>
          <div className="kpi-value">{executed.length}</div>
          <div className="kpi-sub">dari {data.length} plan ({pct(executed.length, data.length)}%)</div>
        </div>
        <div className="kpi accent-red">
          <div className="kpi-label">Total Jam Training</div>
          <div className="kpi-value">{totalHours}</div>
          <div className="kpi-sub">{totalPax} peserta kumulatif</div>
        </div>
      </div>

      <div className="grid-2 mb-24">
        <div className="card">
          <div className="card-title-lg">Trainer Paling Aktif (Top 15)</div>
          <div className="card-desc">Jumlah sesi terlaksana per trainer</div>
          <div style={{ height: 420 }}><HBar data={trainerBar} color="#E67E22" /></div>
        </div>
        <div className="card">
          <div className="card-title-lg">Topik Paling Sering Dijalankan (Top 10)</div>
          <div className="card-desc">Subject yang paling sering terlaksana</div>
          <div style={{ height: 420 }}><HBar data={subjectBar} color="#0F766E" /></div>
        </div>
      </div>

      <div className="card mb-24">
        <div className="card-title-lg">Daftar Trainer (Actual)</div>
        <div style={{ overflowX: "auto", marginTop: 12 }}>
          <table className="dtable">
            <thead>
              <tr>
                <th>Trainer</th><th>Dept</th>
                <th style={{ textAlign: "right" }}>Sesi</th>
                <th style={{ textAlign: "right" }}>Peserta</th>
                <th style={{ textAlign: "right" }}>Jam</th>
                <th>Terakhir Aktif</th>
              </tr>
            </thead>
            <tbody>
              {trainers.map((t) => {
                const m = deptMeta(t.deptCode);
                return (
                  <tr key={t.name}>
                    <td style={{ fontWeight: 500 }}>{t.name}</td>
                    <td><span className="chip" style={{ background: `${m.color}22`, color: m.color, border: `1px solid ${m.color}44` }}>{m.short}</span></td>
                    <td style={{ textAlign: "right", color: "var(--green)", fontWeight: 600 }}>{t.sessions}</td>
                    <td style={{ textAlign: "right" }}>{t.pax}</td>
                    <td style={{ textAlign: "right" }}>{t.hours}</td>
                    <td style={{ color: "var(--gray-600)" }}>{t.lastDate ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="card-title-lg">Topik Paling Sering Dijalankan (Top 20)</div>
        <div style={{ overflowX: "auto", marginTop: 12 }}>
          <table className="dtable">
            <thead>
              <tr>
                <th>Topik / Subject</th>
                <th style={{ textAlign: "right" }}>Kali</th>
                <th>Departemen</th>
                <th>Terakhir</th>
              </tr>
            </thead>
            <tbody>
              {subjects.slice(0, 20).map((s) => (
                <tr key={s.subject}>
                  <td style={{ fontWeight: 500 }}>{s.subject}</td>
                  <td style={{ textAlign: "right", color: "var(--green)", fontWeight: 600 }}>{s.count}x</td>
                  <td style={{ color: "var(--gray-600)" }}>{s.depts.map((d) => deptMeta(d).short).join(", ")}</td>
                  <td style={{ color: "var(--gray-600)" }}>{fmtDate(s.lastDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function fmtDate(d: string | null) { return d ?? "—"; }

function Header() {
  return (
    <div className="page-header">
      <div>
        <h1 className="page-title">Per Topik &amp; Trainer</h1>
        <p className="page-sub">
          <span className="chip chip-teal" style={{ background: "var(--green-soft)", color: "var(--green)", border: "none", marginRight: 6 }}>DATA ACTUAL</span>
          Hanya menghitung training yang sudah terlaksana
        </p>
      </div>
    </div>
  );
}
