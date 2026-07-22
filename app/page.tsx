import { getDataSet, isLiveSource } from "@/lib/data";
import {
  computeStats, deptStats, sectionCounts, monthCellStatus, monthBadge, currentMonthIdx,
} from "@/lib/stats";
import { deptMeta, MONTHS, MONTHS_ID } from "@/lib/departments";
import { DeptTotalBar, DeptProgressBar, SectionDonut } from "@/components/Charts";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const { data } = await getDataSet();
  const s = computeStats(data);
  const dstats = deptStats(data);
  const section = sectionCounts(data);
  const cmi = currentMonthIdx();
  const currentMonthName = cmi >= 0 ? MONTHS_ID[MONTHS[cmi]] : "—";

  const deptTotal = dstats.map((d) => ({ name: deptMeta(d.code).name, total: d.total, color: deptMeta(d.code).color }));
  const deptProgress = dstats.map((d) => ({ short: deptMeta(d.code).short, executed: d.executed, remaining: d.total - d.executed }));
  const sectionData = [
    { name: "Department", value: section.dept },
    { name: "Corporate", value: section.corp },
    { name: "Additional", value: section.add },
  ];

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard Training Harper Malioboro Yogyakarta</h1>
          <p className="page-sub">
            Progress pelaksanaan training seluruh departemen 2026 · Bulan berjalan: <b>{currentMonthName}</b>
          </p>
        </div>
        <span className={`pill ${isLiveSource() ? "pill-green" : "pill-yellow"}`}>
          {isLiveSource() ? "● Live (Google Sheets)" : "● Seed data"}
        </span>
      </div>

      {/* KPI */}
      <div className="kpi-grid">
        <div className="kpi accent">
          <div className="kpi-label">Total Training</div>
          <div className="kpi-value">{s.total}</div>
          <div className="kpi-sub">Terjadwal untuk 2026</div>
        </div>
        <div className="kpi accent-green">
          <div className="kpi-label">Terlaksana</div>
          <div className="kpi-value">{s.executed}</div>
          <div className="kpi-sub">{s.completionPct}% completion</div>
          <div className="kpi-progress-bar"><div className="kpi-progress-fill" style={{ width: `${s.completionPct}%`, background: "var(--green)" }} /></div>
        </div>
        <div className="kpi accent-red">
          <div className="kpi-label">Belum Terlaksana</div>
          <div className="kpi-value">{s.overdue}</div>
          <div className="kpi-sub">Tanggal sudah lewat, belum jalan</div>
        </div>
        <div className="kpi accent-blue">
          <div className="kpi-label">On Schedule</div>
          <div className="kpi-value">{s.future}</div>
          <div className="kpi-sub">Belum jatuh tempo</div>
        </div>
        <div className="kpi accent-teal">
          <div className="kpi-label">Additional Terlaksana</div>
          <div className="kpi-value">{s.additionalExecuted}/{s.additional}</div>
          <div className="kpi-sub">{s.additional > 0 ? `${Math.round((s.additionalExecuted / s.additional) * 100)}% dari additional` : "Belum ada additional"}</div>
        </div>
      </div>

      {/* Charts row 1 */}
      <div className="grid-2 mb-24">
        <div className="card">
          <div className="card-title-lg">Jumlah Sesi per Departemen</div>
          <div className="card-desc">Grafik horizontal ringkasan seluruh departemen</div>
          <div className="chart-wrap"><DeptTotalBar data={deptTotal} /></div>
        </div>
        <div className="card">
          <div className="card-title-lg">Progress per Departemen</div>
          <div className="card-desc">Terlaksana vs Belum · YTD {currentMonthName}</div>
          <div className="chart-wrap"><DeptProgressBar data={deptProgress} /></div>
        </div>
      </div>

      {/* Distribusi Bulanan */}
      <div className="card mb-24">
        <div className="card-title-lg">Distribusi Bulanan (Seluruh Departemen)</div>
        <div className="card-desc">Warna dihitung per status pelaksanaan tiap bulan.</div>
        <div className="legend">
          <div className="legend-item"><span className="legend-dot" style={{ background: "var(--green)" }} />Terlaksana penuh</div>
          <div className="legend-item"><span className="legend-dot" style={{ background: "var(--yellow)" }} />Sebagian terlaksana</div>
          <div className="legend-item"><span className="legend-dot" style={{ background: "var(--red)" }} />Belum terlaksana</div>
          <div className="legend-item"><span className="legend-dot" style={{ background: "var(--blue)" }} />Bulan berjalan</div>
          <div className="legend-item"><span className="legend-dot" style={{ background: "var(--gray-300)" }} />Bulan mendatang</div>
        </div>
        <div className="month-grid">
          {MONTHS.map((m) => {
            const status = monthCellStatus(data, m, cmi);
            const recs = data.filter((r) => r.month === m);
            const executed = recs.filter((r) => r.executed).length;
            const badge = monthBadge(status);
            const cls = status === "empty" ? "" : `status-${status}`;
            return (
              <a key={m} href="/monthly" className={`month-cell ${cls}`}>
                <div className="month-name">{MONTHS_ID[m]}</div>
                <div className="month-stats">{executed}/{recs.length} sesi</div>
                {badge && <span className="month-badge" style={{ background: badge.bg }}>{badge.text}</span>}
              </a>
            );
          })}
        </div>
      </div>

      {/* Row 2: dept ringkasan + section donut */}
      <div className="grid-2 mb-24">
        <div className="card">
          <div className="card-title-lg">Ringkasan per Departemen</div>
          <div className="card-desc">Klik baris untuk detail departemen</div>
          <div style={{ marginTop: 12 }}>
            {dstats.map((d) => {
              const m = deptMeta(d.code);
              return (
                <a key={d.code} href="/departments" className="dept-row">
                  <div style={{ width: 8, height: 36, background: m.color, borderRadius: 2 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 13.5, color: "var(--gray-900)" }}>{m.name}</div>
                    <div style={{ fontSize: 12, color: "var(--gray-600)", marginTop: 2 }}>{d.total} sesi · {d.executed} terlaksana</div>
                  </div>
                  <div style={{ minWidth: 120 }}>
                    <div className="bar-track"><div className="bar-fill" style={{ width: `${d.pct}%`, background: m.color }} /></div>
                    <div style={{ fontSize: 11, color: "var(--gray-600)", marginTop: 4, textAlign: "right" }}>{d.pct}%</div>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
        <div className="card">
          <div className="card-title-lg">Section (Corporate · Department · Additional)</div>
          <div className="card-desc">Distribusi tipe training</div>
          <div className="chart-wrap"><SectionDonut data={sectionData} /></div>
        </div>
      </div>
    </>
  );
}
