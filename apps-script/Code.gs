/**
 * Code.gs — Katalog Training 2026 backend (SATU FILE).
 * Tempel seluruh isi ini ke editor Apps Script yang bound di spreadsheet DB.
 * (appsscript.json tetap file manifest terpisah.)
 *
 * Endpoint Web App:
 *   GET  /exec?action=data&token=XXX     -> { data, progress, meta }
 *   GET  /exec?action=ping&token=XXX     -> { ok:true, pong:true }
 *   POST /exec  body JSON { token, filename, contentBase64 }  (.xlsx base64)
 *        -> convert via Drive -> deteksi jenis -> parse -> upsert DATA/PROGRESS
 *           -> arsip RAW_<stamp> -> IMPORT_LOG -> balas ringkasan.
 *
 * SETUP (sekali):
 *   1. Project Settings -> Script Properties: UPLOAD_TOKEN = <string rahasia>.
 *   2. Services (+) -> "Drive API" (Advanced Drive Service) untuk konversi xlsx.
 *   3. Deploy -> New deployment -> Web app (Execute as: Me; Access: Anyone).
 */

/* =========================================================================
 * ENTRY POINT
 * ========================================================================= */

function requireToken_(token) {
  var want = PropertiesService.getScriptProperties().getProperty("UPLOAD_TOKEN");
  if (!want) throw new Error("UPLOAD_TOKEN belum di-set di Script Properties.");
  if (String(token) !== String(want)) throw new Error("Token tidak valid.");
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    var p = (e && e.parameter) || {};
    requireToken_(p.token);
    if (p.action === "ping") return jsonOut_({ ok: true, pong: true });
    return jsonOut_(readDataSet_());
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message || err) });
  }
}

function doPost(e) {
  var tempId = null;
  try {
    var body = JSON.parse(e.postData.contents);
    requireToken_(body.token);
    if (!body.contentBase64) throw new Error("contentBase64 kosong.");

    var filename = body.filename || "upload.xlsx";
    var bytes = Utilities.base64Decode(body.contentBase64);
    var blob = Utilities.newBlob(bytes,
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", filename);

    tempId = convertXlsxToSheet_(blob, "TMP_" + filename);
    var ss = SpreadsheetApp.openById(tempId);

    var fileType = detectType_(ss);
    var stamp = Utilities.formatDate(new Date(), TZ, "yyyyMMdd-HHmmss");
    var result;

    if (fileType === "MONITORING") {
      var month = monthFromFilename_(filename);
      var parsed = parseMonitoring_(ss, month);
      var mres = applyMonitoring_(parsed.updates);
      var pcount = upsertProgress_(parsed.progress);
      archiveSnapshot_(stamp + "_MON", HEADERS_MON_, parsed.updates);
      appendLog_(filename, "MONITORING", month, parsed.updates.length, mres.inserted);
      result = {
        ok: true, fileType: "MONITORING", month: month,
        rowsParsed: parsed.updates.length, matched: mres.matched,
        inserted: mres.inserted, unmatched: mres.inserted,
        progressRows: pcount, total: mres.total
      };
    } else {
      var planRows = parsePlan_(ss);
      var pres = upsertPlan_(planRows);
      archiveSnapshot_(stamp + "_PLAN", HEADERS_DATA, planRows);
      appendLog_(filename, "PLAN", "", planRows.length, "");
      result = {
        ok: true, fileType: "PLAN",
        rowsParsed: planRows.length, added: pres.added,
        updated: pres.updated, total: pres.total
      };
    }
    return jsonOut_(result);
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message || err) });
  } finally {
    if (tempId) { try { DriveApp.getFileById(tempId).setTrashed(true); } catch (ignore) {} }
  }
}

var HEADERS_MON_ = ["month","deptCode","subject","executed","planDate","actualDate","facilitator","source"];

// MONITORING kalau ada sheet SUMMARY; selain itu PLAN.
function detectType_(ss) {
  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    if (sheets[i].getName().trim().toUpperCase() === "SUMMARY") return "MONITORING";
  }
  return "PLAN";
}

// Konversi blob .xlsx -> Google Sheet, balas fileId. Butuh Advanced Drive Service.
function convertXlsxToSheet_(blob, name) {
  if (typeof Drive !== "undefined" && Drive.Files && Drive.Files.create) {           // Drive v3
    var f = Drive.Files.create({ name: name, mimeType: MimeType.GOOGLE_SHEETS }, blob,
      { supportsAllDrives: true });
    return f.id;
  }
  if (typeof Drive !== "undefined" && Drive.Files && Drive.Files.insert) {           // Drive v2
    var f2 = Drive.Files.insert({ title: name, mimeType: MimeType.GOOGLE_SHEETS }, blob,
      { convert: true });
    return f2.id;
  }
  throw new Error("Advanced Drive Service belum aktif (Services -> Drive API).");
}

/* =========================================================================
 * NORMALISASI (dept, bulan, tanggal, subject, kunci match)
 * ========================================================================= */

var MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

var MONTH_FROM_NAME = {
  january:"Jan", february:"Feb", march:"Mar", april:"Apr", may:"May", june:"Jun",
  july:"Jul", august:"Aug", september:"Sep", october:"Oct", november:"Nov", december:"Dec"
};

var DEPT_MAP = {
  "sm":"SM","s&m":"SM","sales & marketing":"SM","sales and marketing":"SM",
  "it":"IT","information technology":"IT",
  "finance":"FIN","finance & it":"FIN","finance / accounting":"FIN","finance/accounting":"FIN",
  "fbp":"FBP","f&b product":"FBP","f&b product (kitchen)":"FBP",
  "fo":"FO","front office":"FO",
  "hk":"HK","housekeeping":"HK",
  "fbs":"FBS","f&b service":"FBS",
  "engineering":"ENG","eng":"ENG",
  "hr":"HR","human resources":"HR","human resources & security":"HR",
  "generic":"GEN","generic & others":"GEN","generic / all dept":"GEN","others":"GEN"
};

var TZ = Session.getScriptTimeZone();

function normDept_(name) {
  if (name === null || name === undefined) return null;
  var k = String(name).trim().toLowerCase();
  if (DEPT_MAP[k]) return DEPT_MAP[k];
  var parts = k.split(/[&/]/);
  for (var i = 0; i < parts.length; i++) {
    var p = parts[i].trim();
    if (DEPT_MAP[p]) return DEPT_MAP[p];
  }
  return null;
}

function asMonth_(v) {
  if (v === null || v === undefined) return null;
  var s = String(v).trim().substring(0, 3);
  s = s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
  return MONTHS.indexOf(s) >= 0 ? s : null;
}

function monthFromFilename_(fname) {
  var f = String(fname).toLowerCase();
  for (var key in MONTH_FROM_NAME) {
    if (f.indexOf(key) >= 0) return MONTH_FROM_NAME[key];
  }
  return null;
}

function isoDate_(v) {
  if (v === null || v === undefined || v === "") return null;
  if (Object.prototype.toString.call(v) === "[object Date]") {
    return Utilities.formatDate(v, TZ, "yyyy-MM-dd");
  }
  var s = String(v).trim();
  return s || null;
}

function truthy_(v) {
  if (v === true) return true;
  if (v === false || v === null || v === undefined) return false;
  var s = String(v).trim().toLowerCase();
  return s === "true" || s === "1" || s === "yes" || s === "ya" || s === "done" || s === "selesai";
}

function numOf_(v) {
  if (typeof v === "number") return v;
  if (v === null || v === undefined || v === "") return null;
  var m = String(v).match(/([0-9]+(\.[0-9]+)?)/);
  return m ? parseFloat(m[1]) : null;
}

function normSubject_(s) {
  return String(s === null || s === undefined ? "" : s)
    .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function slug_(s) {
  return String(s === null || s === undefined ? "" : s)
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").substring(0, 40);
}

function keyOf_(deptCode, month, subject) {
  return deptCode + "|" + month + "|" + normSubject_(subject);
}

/* =========================================================================
 * PARSER — PLAN (1 sheet = 1 dept; Sheet4 legacy 2021 di-skip)
 * ========================================================================= */

function parsePlan_(ss) {
  var rows = [];
  var sheets = ss.getSheets();
  for (var s = 0; s < sheets.length; s++) {
    var ws = sheets[s];
    var title = ws.getName().trim();
    if (title.toLowerCase() === "sheet4") continue;
    var dept = normDept_(title);
    if (!dept) continue;

    var values = ws.getDataRange().getValues();
    var category = null;
    for (var r = 0; r < values.length; r++) {
      var row = values[r];
      var a = row[0];
      var atext = a ? String(a).trim().toUpperCase() : "";
      if (atext.indexOf("MANDATORY") === 0) { category = atext; continue; }

      var month = asMonth_(a);
      var subject = row[2];
      if (!month || !subject) continue;
      var sub = String(subject).trim().toLowerCase();
      if (sub === "subject/ topic" || sub === "subject/topic" || sub === "subject") continue;

      rows.push({
        deptCode: dept,
        category: category || "MANDATORY DEPARTMENT",
        month: month,
        mode: row[1] ? String(row[1]).trim() : null,
        subject: String(subject).trim(),
        trainer: row[3] ? String(row[3]).trim() : null,
        planDate: isoDate_(row[4]),
        targetPax: numOf_(row[5]),
        hours: numOf_(row[6]),
        executed: false,
        actualDate: null,
        facilitator: null,
        source: "PLAN"
      });
    }
  }
  return rows;
}

/* =========================================================================
 * PARSER — MONITORING (SUMMARY + per-dept, blok main & additional)
 * ========================================================================= */

function parseMonitoring_(ss, month) {
  var updates = [];
  var progress = [];
  var sheets = ss.getSheets();

  for (var s = 0; s < sheets.length; s++) {
    var ws = sheets[s];
    var title = ws.getName().trim();
    var values = ws.getDataRange().getValues();

    if (title.toUpperCase() === "SUMMARY") {
      for (var r = 0; r < values.length; r++) {
        var row = values[r];
        var dept = row[0] ? normDept_(row[0]) : null;
        if (!dept) continue;
        var val = null;
        for (var c = 1; c < row.length; c++) {
          if (typeof row[c] === "number") { val = row[c]; break; }
        }
        if (val !== null) progress.push({ month: month, deptCode: dept, progress: Math.round(val * 10000) / 10000 });
      }
      continue;
    }

    var dept2 = normDept_(title);
    if (!dept2) continue;
    var block = null; // "main" | "add"
    for (var r2 = 0; r2 < values.length; r2++) {
      var row2 = values[r2];
      var joined = row2.join(" ").toLowerCase();

      if (joined.indexOf("training to do") >= 0 && joined.indexOf("date plan") >= 0) { block = "main"; continue; }
      if (joined.indexOf("training to do") >= 0 && joined.indexOf("date actual") >= 0 && joined.indexOf("date plan") < 0) { block = "add"; continue; }
      if (!block) continue;

      var a = row2[0];
      if (a === null || a === undefined || String(a).trim() === "") continue;

      if (block === "main") {
        if (!row2[3]) continue;
        updates.push({
          month: month, deptCode: dept2, subject: String(row2[3]).trim(),
          executed: truthy_(a), planDate: isoDate_(row2[1]), actualDate: isoDate_(row2[2]),
          facilitator: row2[4] ? String(row2[4]).trim() : null, source: "MONITORING"
        });
      } else {
        if (!row2[2]) continue;
        updates.push({
          month: month, deptCode: dept2, subject: String(row2[2]).trim(),
          executed: truthy_(a), planDate: null, actualDate: isoDate_(row2[1]),
          facilitator: row2[3] ? String(row2[3]).trim() : null, source: "MONITORING_ADDITIONAL"
        });
      }
    }
  }
  return { updates: updates, progress: progress };
}

/* =========================================================================
 * SHEET I/O — DATA / PROGRESS / IMPORT_LOG / RAW_*
 * ========================================================================= */

var HEADERS_DATA = ["id","deptCode","category","month","mode","subject","trainer",
  "planDate","targetPax","hours","executed","actualDate","facilitator","source"];
var HEADERS_PROGRESS = ["month","deptCode","progress"];
var HEADERS_LOG = ["timestamp","fileName","fileType","month","rowsParsed","rowsUnmatched"];

function db_() { return SpreadsheetApp.getActive(); }

function ensureSheet_(name, headers) {
  var ss = db_();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    sh.setFrozenRows(1);
  }
  return sh;
}

function readObjects_(name) {
  var sh = db_().getSheetByName(name);
  if (!sh) return [];
  var values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  var header = values[0];
  var out = [];
  for (var r = 1; r < values.length; r++) {
    var o = {};
    for (var c = 0; c < header.length; c++) o[header[c]] = values[r][c];
    if (o.id === "" && o.subject === "") continue;
    o.executed = truthy_(o.executed);
    o.targetPax = o.targetPax === "" ? null : o.targetPax;
    o.hours = o.hours === "" ? null : o.hours;
    out.push(o);
  }
  return out;
}

function writeAll_(name, headers, objRows) {
  var sh = ensureSheet_(name, headers);
  sh.clear();
  var grid = [headers];
  for (var i = 0; i < objRows.length; i++) {
    var row = [];
    for (var c = 0; c < headers.length; c++) {
      var v = objRows[i][headers[c]];
      row.push(v === null || v === undefined ? "" : v);
    }
    grid.push(row);
  }
  sh.getRange(1, 1, grid.length, headers.length).setValues(grid);
  sh.setFrozenRows(1);
}

function makeId_(row, used) {
  var base = row.deptCode + "-" + row.month + "-" + slug_(row.subject);
  var id = base, n = 1;
  while (used[id]) { id = base + "-" + n; n++; }
  used[id] = true;
  return id;
}

function upsertPlan_(planRows) {
  var existing = readObjects_("DATA");
  var used = {}, map = {};
  for (var i = 0; i < existing.length; i++) {
    used[existing[i].id] = true;
    map[keyOf_(existing[i].deptCode, existing[i].month, existing[i].subject)] = existing[i];
  }
  var added = 0, updated = 0;
  for (var p = 0; p < planRows.length; p++) {
    var nr = planRows[p];
    var k = keyOf_(nr.deptCode, nr.month, nr.subject);
    var cur = map[k];
    if (cur) {
      cur.category = nr.category; cur.mode = nr.mode; cur.trainer = nr.trainer;
      cur.planDate = nr.planDate; cur.targetPax = nr.targetPax; cur.hours = nr.hours;
      if (cur.source !== "PLAN") cur.source = "PLAN";
      updated++;
    } else {
      nr.id = makeId_(nr, used);
      existing.push(nr); map[k] = nr; added++;
    }
  }
  writeAll_("DATA", HEADERS_DATA, existing);
  return { added: added, updated: updated, total: existing.length };
}

function applyMonitoring_(updates) {
  var existing = readObjects_("DATA");
  var used = {}, map = {};
  for (var i = 0; i < existing.length; i++) {
    used[existing[i].id] = true;
    map[keyOf_(existing[i].deptCode, existing[i].month, existing[i].subject)] = existing[i];
  }
  var matched = 0, inserted = 0;
  for (var u = 0; u < updates.length; u++) {
    var up = updates[u];
    var k = keyOf_(up.deptCode, up.month, up.subject);
    var cur = map[k];
    if (cur) {
      if (up.executed) cur.executed = true;
      cur.actualDate = up.actualDate || cur.actualDate;
      cur.facilitator = up.facilitator || cur.facilitator;
      matched++;
    } else {
      var nr = {
        deptCode: up.deptCode,
        category: up.source === "MONITORING_ADDITIONAL" ? "ADDITIONAL" : "MANDATORY DEPARTMENT",
        month: up.month, mode: null, subject: up.subject, trainer: null,
        planDate: up.planDate, targetPax: null, hours: null,
        executed: up.executed, actualDate: up.actualDate, facilitator: up.facilitator,
        source: up.source
      };
      nr.id = makeId_(nr, used);
      existing.push(nr); map[k] = nr; inserted++;
    }
  }
  writeAll_("DATA", HEADERS_DATA, existing);
  return { matched: matched, inserted: inserted, total: existing.length };
}

function upsertProgress_(progressRows) {
  var existing = readObjects_("PROGRESS");
  var map = {};
  for (var i = 0; i < existing.length; i++) map[existing[i].month + "|" + existing[i].deptCode] = existing[i];
  for (var p = 0; p < progressRows.length; p++) {
    var pr = progressRows[p];
    map[pr.month + "|" + pr.deptCode] = pr;
  }
  var out = [];
  for (var kk in map) out.push(map[kk]);
  writeAll_("PROGRESS", HEADERS_PROGRESS, out);
  return out.length;
}

function archiveSnapshot_(stamp, headers, objRows) {
  var name = "RAW_" + stamp;
  var sh = db_().insertSheet(name);
  var grid = [headers];
  for (var i = 0; i < objRows.length; i++) {
    var row = [];
    for (var c = 0; c < headers.length; c++) {
      var v = objRows[i][headers[c]];
      row.push(v === null || v === undefined ? "" : v);
    }
    grid.push(row);
  }
  sh.getRange(1, 1, grid.length, headers.length).setValues(grid);
  sh.setFrozenRows(1);
  return name;
}

function appendLog_(fileName, fileType, month, rowsParsed, rowsUnmatched) {
  var sh = ensureSheet_("IMPORT_LOG", HEADERS_LOG);
  sh.appendRow([new Date(), fileName, fileType, month || "", rowsParsed, rowsUnmatched]);
}

function readDataSet_() {
  return {
    data: readObjects_("DATA"),
    progress: readObjects_("PROGRESS").map(function (p) {
      return { month: p.month, deptCode: p.deptCode, progress: numOf_(p.progress) };
    }),
    meta: { source: "google-sheets", generatedAt: new Date().toISOString() }
  };
}
