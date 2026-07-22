"use client";

import type { Training } from "@/lib/types";
import { DEPT_CODES, deptMeta } from "@/lib/departments";
import { sectionCountsExec, modeCounts } from "@/lib/stats";
import { MultiBar } from "@/components/Charts";

function pct(a: number, b: number) { return b ? Math.round((a / b) * 100) : 0; }

export default function CategoryView({ data }: { data: Training[] }) {
  const c = sectionCountsExec(data);
  const mode = modeCounts(data);
  const present = DEPT_CODES.filter((code) => data.some((r) => r.deptCode === code));

  const deptSection = present.map((code) => {
    const recs = data.filter((r) => r.deptCode === code);
    const s = sectionCountsExec(recs);
    const m = modeCounts(recs);
    return { short: deptMeta(code).short, ...s, offline: m.offline, online: m.online };
  });

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Per Kategori</h1>
          <p className="page-sub">Breakdown Corporate · Department · Additional, dan Online vs Offline</p>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi accent-blue">
          <div className="kpi-label">Mandatory Corporate</div>
          <div className="kpi-value">{c.corp}</div>
          <div className="kpi-sub">{c.corpExec} terlaksana ({pct(c.corpExec, c.corp)}%)</div>
        </div>
        <div className="kpi accent">
          <div className="kpi-label">Mandatory Department</div>
          <div className="kpi-value">{c.dept}</div>
          <div className="kpi-sub">{c.deptExec} terlaksana ({pct(c.deptExec, c.dept)}%)</div>
        </div>
        <div className="kpi accent-teal">
          <div className="kpi-label">Additional</div>
          <div className="kpi-value">{c.add}</div>
          <div className="kpi-sub">{c.addExec} terlaksana ({pct(c.addExec, c.add)}%)</div>
        </div>
      </div>

      <div className="card mb-24">
        <div className="card-title-lg">Section per Departemen</div>
        <div className="card-desc">Distribusi Corporate · Department · Additional per departemen (stacked)</div>
        <div className="chart-wrap">
          <MultiBar data={deptSection} xKey="short" stacked series={[
            { key: "corp", name: "Corporate", color: "#33436B" },
            { key: "dept", name: "Department", color: "#E67E22" },
            { key: "add", name: "Additional", color: "#0F766E" },
          ]} />
        </div>
      </div>

      <div className="card mb-24">
        <div className="card-title-lg">Additional per Departemen</div>
        <div className="card-desc">Training di luar mandatory (total vs terlaksana)</div>
        <div className="chart-wrap">
          <MultiBar data={deptSection} xKey="short" series={[
            { key: "add", name: "Total Additional", color: "#0F766E" },
            { key: "addExec", name: "Terlaksana", color: "#16A34A" },
          ]} />
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi accent-green">
          <div className="kpi-label">Offline</div>
          <div className="kpi-value">{mode.offline}</div>
          <div className="kpi-sub">{pct(mode.offline, data.length)}% dari total</div>
        </div>
        <div className="kpi accent-red">
          <div className="kpi-label">Online</div>
          <div className="kpi-value">{mode.online}</div>
          <div className="kpi-sub">{pct(mode.online, data.length)}% dari total</div>
        </div>
      </div>

      <div className="card mb-24">
        <div className="card-title-lg">Online vs Offline per Departemen</div>
        <div className="card-desc">Tipe pelaksanaan training</div>
        <div className="chart-wrap">
          <MultiBar data={deptSection} xKey="short" series={[
            { key: "offline", name: "Offline", color: "#E67E22" },
            { key: "online", name: "Online", color: "#6B7280" },
          ]} />
        </div>
      </div>

      <div className="card">
        <div className="card-title-lg">Rincian per Departemen</div>
        <div style={{ overflowX: "auto", marginTop: 12 }}>
          <table className="dtable">
            <thead>
              <tr>
                <th>Departemen</th>
                <th style={{ textAlign: "right" }}>Corp</th>
                <th style={{ textAlign: "right" }}>✓</th>
                <th style={{ textAlign: "right" }}>Dept</th>
                <th style={{ textAlign: "right" }}>✓</th>
                <th style={{ textAlign: "right" }}>Add</th>
                <th style={{ textAlign: "right" }}>✓</th>
                <th style={{ textAlign: "right" }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {present.map((code) => {
                const recs = data.filter((r) => r.deptCode === code);
                const s = sectionCountsExec(recs);
                const m = deptMeta(code);
                return (
                  <tr key={code}>
                    <td><span style={{ display: "inline-block", width: 6, height: 20, background: m.color, borderRadius: 2, marginRight: 8, verticalAlign: "middle" }} />{m.name}</td>
                    <td style={{ textAlign: "right" }}>{s.corp}</td>
                    <td style={{ textAlign: "right", color: "var(--green)" }}>{s.corpExec}</td>
                    <td style={{ textAlign: "right" }}>{s.dept}</td>
                    <td style={{ textAlign: "right", color: "var(--green)" }}>{s.deptExec}</td>
                    <td style={{ textAlign: "right" }}>{s.add}</td>
                    <td style={{ textAlign: "right", color: "var(--green)" }}>{s.addExec}</td>
                    <td style={{ textAlign: "right", fontWeight: 600 }}>{s.corp + s.dept + s.add}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
