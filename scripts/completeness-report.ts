import path from "node:path";
import { readFileSync } from "node:fs";
import ExcelJS from "exceljs";
import { LABEL, skPendek } from "../src/lib/labels";
import type { DaftarFoto } from "../src/lib/photos";
import type { CagarBudaya } from "../src/lib/schema";

const DATA = path.resolve(import.meta.dirname, "../data");
const TUJUAN = path.resolve(process.argv[2] ?? path.join(DATA, "completeness-report.xlsx"));

const data = JSON.parse(readFileSync(path.join(DATA, "heritage-sites.json"), "utf8")) as CagarBudaya[];
const daftarFoto = JSON.parse(readFileSync(path.join(DATA, "photos.json"), "utf8")) as DaftarFoto;
const jumlahFoto = (cb: CagarBudaya) => daftarFoto.objek[cb.slug]?.foto.length ?? 0;

const adaTeks = (s: string | null | undefined) => !!s?.trim();

const ASPEK: { kunci: string; judul: string; ada: (cb: CagarBudaya) => boolean }[] = [
  { kunci: "koordinat", judul: "Koordinat", ada: (cb) => !!cb.koordinat },
  { kunci: "foto", judul: "Foto", ada: (cb) => jumlahFoto(cb) > 0 },
  { kunci: "sejarah", judul: "Sejarah", ada: (cb) => adaTeks(cb.sejarah) },
  { kunci: "deskripsi", judul: "Deskripsi", ada: (cb) => adaTeks(cb.deskripsi) },
  { kunci: "nilai", judul: "Nilai penting", ada: (cb) => adaTeks(cb.nilai_penting) },
  { kunci: "sumber", judul: "Sumber sejarah", ada: (cb) => cb.sumber_sejarah.length > 0 },
  { kunci: "kondisi", judul: "Kondisi", ada: (cb) => !!cb.kondisi },
  { kunci: "batas", judul: "Batas", ada: (cb) => !!cb.batas },
  { kunci: "skTerbaca", judul: "SK terbaca", ada: (cb) => !!cb.sk },
  { kunci: "model", judul: "Model 3D", ada: (cb) => !!cb.model_3d },
];
const ASPEK_WAJIB = ASPEK.filter((a) => a.kunci !== "model");

const HIJAU = "FFD9F2D9";
const MERAH = "FFFCE4D6";
const ABU = "FFF2F2F2";
const isi = (argb: string): ExcelJS.Fill => ({ type: "pattern", pattern: "solid", fgColor: { argb } });

function kepala(ws: ExcelJS.Worksheet) {
  const r = ws.getRow(1);
  r.font = { bold: true };
  r.fill = isi(ABU);
  r.alignment = { vertical: "middle", wrapText: true };
  r.height = 30;
}

const wilayahTeks = (cb: CagarBudaya) => cb.wilayah.map((w) => LABEL.id.wilayah[w]).join(", ");
const kurang = (cb: CagarBudaya) => ASPEK_WAJIB.filter((a) => !a.ada(cb));

const wb = new ExcelJS.Workbook();
wb.creator = "Dimas Aditya Nugroho";
wb.created = new Date();

const ringkasan = wb.addWorksheet("Ringkasan");
ringkasan.columns = [
  { header: "Aspek", key: "aspek", width: 22 },
  { header: "Sudah ada", key: "ada", width: 12 },
  { header: "Belum ada", key: "belum", width: 12 },
  { header: "Kelengkapan", key: "persen", width: 13 },
];
for (const a of ASPEK) {
  const ada = data.filter(a.ada).length;
  const r = ringkasan.addRow({ aspek: a.judul, ada, belum: data.length - ada, persen: ada / data.length });
  r.getCell("persen").numFmt = "0%";
}
ringkasan.addRow({});
ringkasan.addRow({ aspek: "Total objek", ada: data.length }).font = { bold: true };
ringkasan.addRow({ aspek: "Data lengkap", ada: data.filter((cb) => !kurang(cb).length).length });
ringkasan.addRow({ aspek: "Total foto di website", ada: data.reduce((n, cb) => n + jumlahFoto(cb), 0) });
ringkasan.addRow({});
ringkasan.addRow({ aspek: `Dibuat ${new Date().toLocaleDateString("id-ID", { dateStyle: "long" })}` }).font = {
  italic: true,
  color: { argb: "FF777777" },
};
kepala(ringkasan);

const perWilayah = wb.addWorksheet("Per wilayah", { views: [{ state: "frozen", ySplit: 1, xSplit: 1 }] });
perWilayah.columns = [
  { header: "Wilayah", key: "wilayah", width: 18 },
  { header: "Jumlah objek", key: "n", width: 10 },
  ...ASPEK.map((a) => ({ header: `Tanpa ${a.judul}`, key: a.kunci, width: 12 })),
];
for (const [w, label] of Object.entries(LABEL.id.wilayah)) {
  const isiW = data.filter((cb) => cb.wilayah.includes(w as CagarBudaya["wilayah"][number]));
  perWilayah.addRow({
    wilayah: label,
    n: isiW.length,
    ...Object.fromEntries(ASPEK.map((a) => [a.kunci, isiW.filter((cb) => !a.ada(cb)).length])),
  });
}
kepala(perWilayah);

const perObjek = wb.addWorksheet("Per objek", { views: [{ state: "frozen", ySplit: 1, xSplit: 3 }] });
perObjek.columns = [
  { header: "No", key: "no", width: 5 },
  { header: "ID", key: "id", width: 9 },
  { header: "Nama", key: "nama", width: 48 },
  { header: "Jenis", key: "jenis", width: 10 },
  { header: "Wilayah", key: "wilayah", width: 16 },
  { header: "Kecamatan", key: "kecamatan", width: 18 },
  { header: "SK", key: "sk", width: 16 },
  { header: "Nomor SK lengkap", key: "nomorSk", width: 50 },
  ...ASPEK.map((a) => ({ header: a.judul, key: a.kunci, width: a.kunci === "foto" ? 8 : 11 })),
  { header: "Jumlah kekurangan", key: "nKurang", width: 11 },
  { header: "Yang belum ada", key: "kurang", width: 50 },
];
data.forEach((cb, i) => {
  const k = kurang(cb);
  const r = perObjek.addRow({
    no: i + 1,
    id: cb.id,
    nama: cb.nama,
    jenis: LABEL.id.jenis[cb.jenis],
    wilayah: wilayahTeks(cb),
    kecamatan: cb.kecamatan.join(", "),
    sk: skPendek(cb),
    nomorSk: cb.nomor_sk,
    ...Object.fromEntries(
      ASPEK.map((a) => [a.kunci, a.kunci === "foto" ? jumlahFoto(cb) : a.ada(cb) ? "Ada" : "Belum"]),
    ),
    nKurang: k.length,
    kurang: k.map((a) => a.judul).join(", "),
  });
  for (const a of ASPEK) {
    if (a.kunci === "model") continue;
    r.getCell(a.kunci).fill = isi(a.ada(cb) ? HIJAU : MERAH);
    r.getCell(a.kunci).alignment = { horizontal: "center" };
  }
});
kepala(perObjek);
perObjek.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: perObjek.columns.length } };

const perSk = wb.addWorksheet("Per SK", { views: [{ state: "frozen", ySplit: 1 }] });
perSk.columns = [
  { header: "SK", key: "sk", width: 16 },
  { header: "Nomor SK lengkap", key: "nomorSk", width: 60 },
  { header: "Tahun", key: "tahun", width: 8 },
  { header: "Jumlah objek", key: "n", width: 10 },
  { header: "Objek", key: "objek", width: 90 },
];
const kelompokSk = new Map<string, CagarBudaya[]>();
for (const cb of data) kelompokSk.set(cb.nomor_sk, [...(kelompokSk.get(cb.nomor_sk) ?? []), cb]);
[...kelompokSk.entries()]
  .sort(([, a], [, b]) => (a[0].sk?.tahun ?? 9999) - (b[0].sk?.tahun ?? 9999) || b.length - a.length)
  .forEach(([nomor, isiSk]) => {
    perSk.addRow({
      sk: skPendek(isiSk[0]),
      nomorSk: nomor,
      tahun: isiSk[0].sk?.tahun ?? "",
      n: isiSk.length,
      objek: isiSk.map((cb) => `${cb.id} ${cb.nama}`).join("\n"),
    }).alignment = { vertical: "top", wrapText: true };
  });
kepala(perSk);
perSk.autoFilter = { from: "A1", to: "E1" };

for (const a of ASPEK_WAJIB) {
  const belum = data.filter((cb) => !a.ada(cb));
  if (!belum.length) continue;
  const ws = wb.addWorksheet(`Tanpa ${a.judul}`, { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "ID", key: "id", width: 9 },
    { header: "Nama", key: "nama", width: 48 },
    { header: "Jenis", key: "jenis", width: 10 },
    { header: "Wilayah", key: "wilayah", width: 16 },
    { header: "Alamat", key: "alamat", width: 60 },
    { header: "SK", key: "sk", width: 16 },
  ];
  for (const cb of belum)
    ws.addRow({
      id: cb.id,
      nama: cb.nama,
      jenis: LABEL.id.jenis[cb.jenis],
      wilayah: wilayahTeks(cb),
      alamat: cb.alamat,
      sk: skPendek(cb),
    });
  kepala(ws);
  ws.autoFilter = { from: "A1", to: "F1" };
}

await wb.xlsx.writeFile(TUJUAN);
console.log(`Laporan kelengkapan: ${path.relative(process.cwd(), TUJUAN)}`);
for (const a of ASPEK) console.log(`  Tanpa ${a.judul}: ${data.filter((cb) => !a.ada(cb)).length}`);
