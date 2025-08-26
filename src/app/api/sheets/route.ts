import { NextResponse } from "next/server";
import { google } from "googleapis";

const sheets = google.sheets("v4");

/** ====== AUTH SERVICE ACCOUNT ====== */
function getAuth() {
  return new google.auth.JWT({
    email: process.env.GOOGLE_CLIENT_EMAIL,
    key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  });
}

/** ====== HEADER NORMALIZATION (simple & minimal) ====== */
function normalizeHeader(h: string): string {
  return h
    .toLowerCase()
    .trim()
    .replace(/[\s\-\/]+/g, "_")
    .replace(/[^\w]/g, "");
}

// alias umum sesuai contoh kolom di screenshot
const HEADER_ALIASES: Record<string, string[]> = {
  no: ["no", "number", "nomor"],
  first_name: ["first_name", "first", "first_name_", "nama_depan"],
  last_name: ["last_name", "last", "nama_belakang"],
  age: ["age", "umur"],
  status: ["status", "ket", "keterangan"],
  e1_username: ["e1_username", "e1_uname", "username", "e1_user"],
  e1_password: ["e1_password", "password", "e1_pass"],
  emergency_contact: ["emergency_contact", "kontak_darurat", "emergency"],
};
function toCanonicalKey(raw: string): string {
  const n = normalizeHeader(raw);
  for (const [canon, list] of Object.entries(HEADER_ALIASES)) {
    if (list.includes(n)) return canon;
  }
  return n; // pass-through kalau tak ada alias
}

/** ====== BUILD HEADER DARI 3 BARIS (A9:H11, merged) ======
 * Ambil first non-empty di tiap kolom (karena sel merge biasanya isi di baris atas).
 * Kalau beberapa baris berisi, gabungkan dengan spasi (aman untuk kasus header bertingkat).
 */
function buildHeaders(rows: string[][], colCount: number): string[] {
  const headers: string[] = [];
  for (let c = 0; c < colCount; c++) {
    const parts: string[] = [];
    for (let r = 0; r < rows.length; r++) {
      const v = (rows[r]?.[c] ?? "").toString().trim();
      if (v) parts.push(v);
    }
    const text = parts.length > 0 ? parts.join(" ").replace(/\s+/g, " ").trim() : `col_${c + 1}`;
    headers.push(text);
  }
  return headers;
}

/** ====== GET ======
 * - GET /api/sheets                 -> { classes: string[] }
 * - GET /api/sheets?name=KELAS      -> { classInfo, headers, students }
 */
export async function GET(req: Request) {
  if (!process.env.SHEETS_SPREADSHEET_ID) {
    return NextResponse.json({ error: "Missing SHEETS_SPREADSHEET_ID env" }, { status: 500 });
  }

  const { searchParams } = new URL(req.url);
  const sheetName = searchParams.get("name");

  const auth = getAuth();

  try {
    if (!sheetName) {
      // Daftar sheet (kelas)
      const meta = await sheets.spreadsheets.get({
        auth,
        spreadsheetId: process.env.SHEETS_SPREADSHEET_ID,
      });
      const sheetNames =
        meta.data.sheets?.map((s) => s.properties?.title).filter(Boolean) ?? [];
      return NextResponse.json({ classes: sheetNames });
    }

    // Ambil sekaligus: info kelas, header 3 baris, dan data siswa
    const ranges = [
      `${sheetName}!A2:A7`,   // label info kelas
      `${sheetName}!C2:C7`,   // value info kelas
      `${sheetName}!A9:H11`,  // header 3 baris (merged)
      `${sheetName}!A12:H`,   // data siswa mulai baris 12
    ];

    const batch = await sheets.spreadsheets.values.batchGet({
      auth,
      spreadsheetId: process.env.SHEETS_SPREADSHEET_ID,
      ranges,
      majorDimension: "ROWS",
    });

    const [labelsRange, valuesRange, headerRange, dataRange] = batch.data.valueRanges ?? [];

    // ===== classInfo =====
    const labelsRows: string[][] = (labelsRange?.values as string[][]) ?? [];
    const valuesRows: string[][] = (valuesRange?.values as string[][]) ?? [];
    const classInfo: Record<string, string> = {};

    for (let i = 0; i < Math.max(labelsRows.length, valuesRows.length); i++) {
      const label = (labelsRows[i]?.[0] ?? "").toString().trim();
      const value = (valuesRows[i]?.[0] ?? "").toString().trim();
      if (label) classInfo[label] = value;
    }

    // ===== headers (gabung 3 baris) =====
    const headerRows: string[][] = (headerRange?.values as string[][]) ?? [];
    const colCount =
      Math.max(...headerRows.map((r) => r.length), 8) || 8; // default 8 kolom A..H
    const rawHeaders = buildHeaders(headerRows, colCount);
    const headers = rawHeaders.map((h) => toCanonicalKey(h));

    // ===== students =====
    const dataRows: string[][] = (dataRange?.values as string[][]) ?? [];
    // filter baris kosong total
    const cleanRows = dataRows.filter((r) => (r ?? []).some((v) => (v ?? "").toString().trim() !== ""));

    const students = cleanRows.map((row) => {
      const obj: Record<string, string> = {};
      headers.forEach((key, idx) => {
        obj[key] = (row[idx] ?? "").toString();
      });
      return obj;
    });

    return NextResponse.json({ classInfo, headers, students });
  } catch (err: any) {
    console.error("Sheets API error:", err?.message || err);
    return NextResponse.json({ error: "Failed to fetch from Google Sheets" }, { status: 500 });
  }
}
