import { NextRequest } from "next/server";

// Buffer -> Node runtime.
export const runtime = "nodejs";

/**
 * Proxy upload: browser -> route ini -> Apps Script Web App (/exec).
 * Token disimpan di env server (APPS_SCRIPT_TOKEN), tidak pernah ke browser.
 * File .xlsx dikirim sebagai base64 dalam JSON.
 */
export async function POST(req: NextRequest) {
  const url = process.env.APPS_SCRIPT_URL;
  const token = process.env.APPS_SCRIPT_TOKEN;

  if (!url || !token) {
    return Response.json(
      { error: "Backend Apps Script belum dikonfigurasi. Isi APPS_SCRIPT_URL & APPS_SCRIPT_TOKEN di .env.local." },
      { status: 501 }
    );
  }

  let file: FormDataEntryValue | null;
  try {
    const form = await req.formData();
    file = form.get("file");
  } catch {
    return Response.json({ error: "Body bukan form-data valid." }, { status: 400 });
  }

  if (!(file instanceof File)) {
    return Response.json({ error: "File tidak ditemukan (field 'file')." }, { status: 400 });
  }
  if (!file.name.toLowerCase().endsWith(".xlsx")) {
    return Response.json({ error: "Hanya menerima file .xlsx." }, { status: 400 });
  }

  const contentBase64 = Buffer.from(await file.arrayBuffer()).toString("base64");

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, filename: file.name, contentBase64 }),
      redirect: "follow", // Apps Script /exec mengembalikan 302 ke googleusercontent
    });
  } catch (e) {
    return Response.json(
      { error: `Gagal menghubungi Apps Script: ${e instanceof Error ? e.message : "network error"}` },
      { status: 502 }
    );
  }

  const text = await res.text();
  let json: Record<string, unknown>;
  try {
    json = JSON.parse(text);
  } catch {
    return Response.json(
      { error: "Respon backend bukan JSON (cek deployment Apps Script).", raw: text.slice(0, 300) },
      { status: 502 }
    );
  }

  if (json.ok === false) {
    return Response.json({ error: json.error ?? "Gagal diproses backend." }, { status: 400 });
  }
  return Response.json(json, { status: 200 });
}
