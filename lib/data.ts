import "server-only";
import type { DataSet } from "./types";
import seed from "./seed-data.json";

/**
 * Sumber data.
 * - Kalau APPS_SCRIPT_URL di-set (env server, bukan NEXT_PUBLIC): ambil dari
 *   Apps Script Web App /exec (GET) — sheet DATA/PROGRESS live.
 * - Kalau belum: pakai seed-data.json (hasil parse data/*.xlsx) supaya
 *   dashboard tetap bisa dibangun & dilihat sebelum Google siap.
 *
 * Token dijaga di sisi server; tidak pernah ikut ke browser.
 */
export async function getDataSet(): Promise<DataSet> {
  const url = process.env.APPS_SCRIPT_URL;
  if (url) {
    const token = process.env.APPS_SCRIPT_TOKEN ?? "";
    const res = await fetch(`${url}?action=data&token=${encodeURIComponent(token)}`, {
      // data berubah saat upload → selalu ambil segar
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Apps Script GET gagal: ${res.status}`);
    return (await res.json()) as DataSet;
  }
  return seed as unknown as DataSet;
}

export function isLiveSource(): boolean {
  return Boolean(process.env.APPS_SCRIPT_URL);
}
