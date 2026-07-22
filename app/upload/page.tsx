"use client";

import { useRef, useState } from "react";

type Result = { ok: boolean; text: string };

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function pick(f: File | null) {
    setResult(null);
    if (f && !f.name.toLowerCase().endsWith(".xlsx")) {
      setResult({ ok: false, text: "File harus .xlsx" });
      setFile(null);
      return;
    }
    setFile(f);
  }

  async function submit() {
    if (!file) return;
    setBusy(true);
    setResult(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/import", { method: "POST", body: fd });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || `HTTP ${res.status}`);
      const parts =
        j.fileType === "PLAN"
          ? `PLAN — ${j.rowsParsed} baris (${j.added} baru, ${j.updated} update). Total DATA: ${j.total}.`
          : `MONITORING ${j.month} — ${j.rowsParsed} baris (${j.matched} cocok, ${j.inserted} baru). Total DATA: ${j.total}.`;
      setResult({ ok: true, text: `Berhasil: ${parts}` });
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
    } catch (e) {
      setResult({ ok: false, text: e instanceof Error ? e.message : "Gagal" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Upload Excel</h1>
          <p className="page-sub">
            Upload file PLAN tahunan atau MONITORING bulanan (.xlsx). Data langsung
            masuk Google Sheets &amp; dashboard ter-update.
          </p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 620 }}>
        {/* Dropzone */}
        <label
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            pick(e.dataTransfer.files?.[0] ?? null);
          }}
          style={{
            display: "block", border: "2px dashed var(--gray-400)", borderRadius: 12,
            padding: "28px 20px", textAlign: "center", cursor: "pointer",
            background: file ? "var(--brand-orange-soft)" : "var(--gray-100)",
            borderColor: file ? "var(--brand-orange)" : "var(--gray-400)",
          }}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx"
            onChange={(e) => pick(e.target.files?.[0] ?? null)}
            style={{ display: "none" }}
          />
          <div style={{ fontSize: 28, marginBottom: 6 }}>↑</div>
          <div style={{ fontWeight: 600, fontSize: 14 }}>
            {file ? file.name : "Klik atau seret file .xlsx ke sini"}
          </div>
          <div style={{ fontSize: 12, color: "var(--gray-500)", marginTop: 4 }}>
            {file
              ? `${(file.size / 1024).toFixed(0)} KB — siap diproses`
              : "PLAN tahunan atau Monitoring bulanan"}
          </div>
        </label>

        <button
          onClick={submit}
          disabled={!file || busy}
          style={{
            marginTop: 16, width: "100%",
            background: file && !busy ? "var(--brand-orange)" : "var(--gray-300)",
            color: "#fff", border: "none", padding: "12px 18px",
            borderRadius: 8, fontWeight: 700, fontSize: 14,
            cursor: file && !busy ? "pointer" : "default",
          }}
        >
          {busy ? "Memproses… (konversi + parse, ~10–40 detik)" : "Upload & Proses"}
        </button>

        {result && (
          <div
            style={{
              marginTop: 16, fontSize: 13, padding: "10px 14px", borderRadius: 8,
              background: result.ok ? "var(--green-soft)" : "var(--red-soft)",
              color: result.ok ? "var(--green)" : "var(--red)", fontWeight: 500,
            }}
          >
            {result.ok ? "✓ " : "✗ "}{result.text}
          </div>
        )}

        {result?.ok && (
          <p style={{ marginTop: 12, fontSize: 12.5, color: "var(--gray-600)" }}>
            Buka <a href="/" style={{ color: "var(--brand-orange-dark)", fontWeight: 600 }}>Overview</a> untuk lihat data terbaru.
          </p>
        )}
      </div>
    </>
  );
}
