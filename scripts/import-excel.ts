import ExcelJS from "exceljs";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { LABEL, LABEL_AREA } from "../src/lib/labels";
import {
  DataSchema,
  TINGKAT,
  type CagarBudaya,
  type CagarBudayaMasukan,
  type Jenis,
  type Rincian,
  type Tingkat,
  type Wilayah,
} from "../src/lib/schema";
import { dalamBatasDki, dalamWilayah, parseKoordinat } from "./coordinates";
import { kunci, parseSK, rapikan, slugify } from "./normalize";

const AKAR = path.resolve(import.meta.dirname, "..");
const DATA = path.join(AKAR, "data");
const BERKAS = path.resolve(process.argv[2] ?? path.join(DATA, "cagar-budaya.xlsx"));
const SHEET = "Cagar Budaya";
const SHEET_BACAAN = "Bacaan Terkait";

const ELEMEN = ["Atap", "Dinding", "Kusen, Pintu, dan Jendela", "Lantai", "Pondasi"];
const RINCIAN: Record<Rincian, string> = {
  tipe: "Tipe",
  arsitek: "Arsitek",
  tahun_dibangun: "Tahun dibangun",
  gaya: "Gaya",
  fungsi: "Fungsi kini",
  bahan: "Bahan",
  ukuran: "Ukuran",
  pembuat: "Pembuat",
  lokasi_simpan: "Lokasi simpan",
  luas: "Luas",
  zona: "Zona",
};
const BATAS = ["utara", "timur", "selatan", "barat"] as const;

const KOLOM = [
  "ID",
  "Slug",
  "Nama",
  "Kelompok",
  "Nama dahulu",
  "Nama lain",
  "Jenis",
  "Nomor SK",
  "Wilayah",
  "Kecamatan",
  "Kelurahan",
  "Alamat",
  "Koordinat",
  "Kawasan",
  "Area",
  ...BATAS.map((b) => `Batas ${b}`),
  "Akses",
  "Kepemilikan",
  "Pemilik",
  "Pengelola",
  ...Object.values(RINCIAN),
  "Nilai penting",
  "Deskripsi",
  "Sejarah",
  "Sumber sejarah",
  "Tahun pendataan kondisi",
  "Kondisi umum",
  ...ELEMEN.map((e) => `Kondisi ${e.toLowerCase()}`),
  "Catatan kondisi bangunan",
  "Kondisi lingkungan",
  "Keterancaman",
  "Lembar PDF",
];
const KOLOM_BACAAN = ["ID", "Judul", "URL", "Keterangan"];

const KEPEMILIKAN: Record<string, Pick<CagarBudaya, "kepemilikan" | "kepemilikan_detail">> = {
  pemerintah: { kepemilikan: "pemerintah", kepemilikan_detail: null },
  "swasta yayasan": { kepemilikan: "non-pemerintah", kepemilikan_detail: "swasta-yayasan" },
  perorangan: { kepemilikan: "non-pemerintah", kepemilikan_detail: "perorangan" },
  "belum ada informasi": { kepemilikan: "belum-ada-informasi", kepemilikan_detail: null },
};
const dariLabel = <K extends string>(label: Record<K, string>) =>
  new Map(Object.entries<string>(label).map(([k, v]) => [kunci(v), k as K]));
const JENIS = dariLabel<Jenis>(LABEL.id.jenis);
const WILAYAH = dariLabel<Wilayah>(LABEL.id.wilayah);

const SLUG_PENDEK: [RegExp, string][] = [
  [/^bangunan-lama-toko-kantor-gudang-sepanjang-jalan-/, "bangunan-jalan-"],
  [/-rumah-toko-no-/, "-no-"],
  [/-s-d-/, "-sd-"],
];

const galat: string[] = [];
const catatan: string[] = [];

function teksSel(v: ExcelJS.CellValue): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if ("richText" in v) return v.richText.map((r) => r.text).join("");
  if ("text" in v && typeof v.text === "string") return v.text;
  if ("result" in v) return teksSel(v.result as ExcelJS.CellValue);
  return "";
}

const daftar = (s: string) => s.split(";").map(rapikan).filter(Boolean);
const baris = (s: string) =>
  s
    .split(/\r?\n/)
    .map((b) => b.replace(/\s+/g, " ").trim())
    .filter(Boolean);
const paragraf = (s: string) => baris(s).join("\n") || null;

function bacaSheet(wb: ExcelJS.Workbook, nama: string, kolom: string[]) {
  const ws = wb.getWorksheet(nama);
  if (!ws) throw new Error(`Sheet "${nama}" tidak ditemukan`);
  const posisi = new Map<string, number>();
  ws.getRow(1).eachCell((sel, col) => {
    const judul = kolom.find((k) => k.toLowerCase() === rapikan(teksSel(sel.value)).toLowerCase());
    if (judul) posisi.set(judul, col);
  });
  const hilang = kolom.filter((k) => !posisi.has(k));
  if (hilang.length) throw new Error(`Sheet "${nama}": kolom tidak ditemukan: ${hilang.join(", ")}`);

  const hasil: { r: number; isi: Record<string, string> }[] = [];
  ws.eachRow((row, r) => {
    if (r === 1) return;
    const isi = Object.fromEntries(kolom.map((k) => [k, teksSel(row.getCell(posisi.get(k)!).value)]));
    if (Object.values(isi).some((v) => rapikan(v))) hasil.push({ r, isi });
  });
  return { ws, posisi, baris: hasil };
}

function koordinat(teks: string, wilayah: Wilayah[], label: string): CagarBudaya["koordinat"] {
  if (!rapikan(teks)) return null;
  const desimal = teks.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*$/);
  const k = desimal ? { lat: Number(desimal[1]), lng: Number(desimal[2]) } : parseKoordinat(teks).koordinat;
  if (!k || !dalamBatasDki(k)) {
    galat.push(`${label}: koordinat "${teks}" tidak terbaca atau di luar DKI Jakarta`);
    return null;
  }
  if (!dalamWilayah(k, wilayah)) catatan.push(`${label}: koordinat di luar ${wilayah.join("/")}, periksa kembali`);
  return k;
}

function tingkat(teks: string, label: string, kolom: string): Tingkat | null {
  if (!rapikan(teks)) return null;
  const t = slugify(teks) as Tingkat;
  if (TINGKAT.includes(t)) return t;
  galat.push(`${label}: ${kolom} "${teks}" tidak dikenal`);
  return null;
}

function kondisi(isi: Record<string, string>, label: string): CagarBudaya["kondisi"] {
  const kolom = KOLOM.slice(KOLOM.indexOf("Tahun pendataan kondisi"), KOLOM.indexOf("Lembar PDF"));
  if (!kolom.some((k) => rapikan(isi[k]))) return null;
  const tahun = Number(rapikan(isi["Tahun pendataan kondisi"]));
  if (!Number.isInteger(tahun) || tahun < 1900) galat.push(`${label}: Tahun pendataan kondisi wajib diisi`);
  return {
    tahun,
    umum: tingkat(isi["Kondisi umum"], label, "Kondisi umum"),
    elemen: ELEMEN.flatMap((nama) => {
      const k = `Kondisi ${nama.toLowerCase()}`;
      const t = tingkat(isi[k], label, k);
      return t ? [{ nama, tingkat: t }] : [];
    }),
    bangunan: paragraf(isi["Catatan kondisi bangunan"]),
    lingkungan: paragraf(isi["Kondisi lingkungan"]),
    keterancaman: paragraf(isi["Keterancaman"]),
  };
}

function lembarPdf(teks: string, label: string): CagarBudaya["lembar_pdf"] {
  const berkas = rapikan(teks);
  if (!berkas) return null;
  const lokal = path.join(AKAR, "public", berkas);
  if (!berkas.startsWith("/") || !existsSync(lokal)) {
    galat.push(`${label}: lembar PDF "${berkas}" tidak ada di folder public`);
    return null;
  }
  return { berkas, ukuran_kb: Math.round(statSync(lokal).size / 1024) };
}

async function main() {
  if (!existsSync(BERKAS)) throw new Error(`Berkas ${BERKAS} tidak ditemukan`);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(BERKAS);
  const { ws, posisi, baris: objek } = bacaSheet(wb, SHEET, KOLOM);
  const { baris: bacaan } = bacaSheet(wb, SHEET_BACAAN, KOLOM_BACAAN);

  const idTerpakai = new Set(objek.map((b) => rapikan(b.isi.ID)).filter(Boolean));
  const slugTerpakai = new Set(objek.map((b) => rapikan(b.isi.Slug)).filter(Boolean));
  let nomorBerikut = Math.max(0, ...[...idTerpakai].map((id) => Number(id.slice(3)) || 0)) + 1;
  const baru: string[] = [];

  for (const { r, isi } of objek) {
    if (!rapikan(isi.ID)) {
      isi.ID = `cb-${String(nomorBerikut++).padStart(4, "0")}`;
      ws.getRow(r).getCell(posisi.get("ID")!).value = isi.ID;
      baru.push(`${isi.ID} ${rapikan(isi.Nama)}`);
    }
    if (!rapikan(isi.Slug)) {
      const dasar = slugify(SLUG_PENDEK.reduce((s, [re, ke]) => s.replace(re, ke), slugify(isi.Nama, 200)));
      const nomorJalan = isi.Alamat.match(/\bno\.?\s*(\d+[a-z]?)/i)?.[1];
      const pilihan = [dasar, nomorJalan && `${dasar}-no-${slugify(nomorJalan)}`].filter(Boolean) as string[];
      let slug = pilihan.find((s) => !slugTerpakai.has(s));
      for (let i = 2; !slug; i++) if (!slugTerpakai.has(`${dasar}-${i}`)) slug = `${dasar}-${i}`;
      isi.Slug = slug;
      slugTerpakai.add(slug);
      ws.getRow(r).getCell(posisi.get("Slug")!).value = slug;
    }
  }

  const slugKawasan = new Map(
    objek.filter((b) => kunci(b.isi.Jenis) === "kawasan").map((b) => [kunci(b.isi.Nama), rapikan(b.isi.Slug)]),
  );
  const bacaanPerId = new Map<string, CagarBudaya["bacaan_terkait"]>();
  for (const { r, isi } of bacaan) {
    const id = rapikan(isi.ID);
    if (!idTerpakai.has(id)) galat.push(`${SHEET_BACAAN} baris ${r}: ID "${id}" tidak ada di sheet ${SHEET}`);
    if (!rapikan(isi.Judul)) galat.push(`${SHEET_BACAAN} baris ${r}: Judul kosong`);
    const url = rapikan(isi.URL);
    const keterangan = rapikan(isi.Keterangan);
    bacaanPerId.set(id, [
      ...(bacaanPerId.get(id) ?? []),
      { judul: rapikan(isi.Judul), ...(url && { url }), ...(keterangan && { keterangan }) },
    ]);
  }
  const model3d = JSON.parse(readFileSync(path.join(DATA, "3d-models.json"), "utf8")) as Record<
    string,
    CagarBudaya["model_3d"]
  >;

  const hasil: CagarBudayaMasukan[] = objek.map(({ r, isi }) => {
    const label = `Baris ${r} (${rapikan(isi.Nama) || "tanpa nama"})`;
    const jenis = JENIS.get(kunci(isi.Jenis));
    if (!jenis) galat.push(`${label}: jenis "${isi.Jenis}" tidak dikenal`);

    const wilayah = daftar(isi.Wilayah).map((w) => {
      const kode = WILAYAH.get(kunci(w));
      if (!kode) galat.push(`${label}: wilayah "${w}" tidak dikenal`);
      return kode;
    }) as Wilayah[];

    let kawasanInduk: string | null = null;
    if (rapikan(isi.Kawasan)) {
      kawasanInduk = slugKawasan.get(kunci(isi.Kawasan)) ?? null;
      if (!kawasanInduk) galat.push(`${label}: kawasan "${isi.Kawasan}" tidak ada di daftar objek berjenis Kawasan`);
    }

    let area: string | null = null;
    if (rapikan(isi.Area)) {
      area = slugify(isi.Area);
      if (!LABEL_AREA[area]) catatan.push(`${label}: area "${isi.Area}" belum punya label di src/lib/labels.ts`);
    }

    const milik = KEPEMILIKAN[kunci(isi.Kepemilikan)];
    if (!milik) galat.push(`${label}: kepemilikan "${isi.Kepemilikan}" tidak dikenal`);
    const perorangan = milik?.kepemilikan_detail === "perorangan";
    if (perorangan && (rapikan(isi.Pemilik) || rapikan(isi.Pengelola))) {
      catatan.push(`${label}: pemilik perorangan, kolom Pemilik dan Pengelola diabaikan`);
    }
    const lembaga = (s: string) => (perorangan ? null : rapikan(s) || null);

    const batas = Object.fromEntries(
      BATAS.map((b) => [b, rapikan(isi[`Batas ${b}`])]).filter(([, v]) => v),
    ) as NonNullable<CagarBudaya["batas"]>;
    const rincian = Object.fromEntries(
      Object.entries(RINCIAN)
        .map(([k, kolom]) => [k, rapikan(isi[kolom])])
        .filter(([, v]) => v),
    );

    const { teks: nomorSk, sk } = parseSK(isi["Nomor SK"]);
    const slug = rapikan(isi.Slug);
    const id = rapikan(isi.ID);

    return {
      id,
      slug,
      nama: rapikan(isi.Nama),
      kelompok: rapikan(isi.Kelompok) || null,
      nama_dahulu: daftar(isi["Nama dahulu"]),
      nama_lain: daftar(isi["Nama lain"]),
      jenis: jenis!,
      nomor_sk: nomorSk,
      sk,
      wilayah,
      kecamatan: daftar(isi.Kecamatan),
      kelurahan: daftar(isi.Kelurahan),
      alamat: rapikan(isi.Alamat),
      koordinat: koordinat(isi.Koordinat, wilayah, label),
      kawasan_induk: kawasanInduk,
      area,
      kepemilikan: milik?.kepemilikan ?? "belum-ada-informasi",
      kepemilikan_detail: milik?.kepemilikan_detail ?? null,
      pemilik: lembaga(isi.Pemilik),
      pengelola: lembaga(isi.Pengelola),
      nilai_penting: paragraf(isi["Nilai penting"]),
      deskripsi: paragraf(isi.Deskripsi),
      sejarah: paragraf(isi.Sejarah),
      sumber_sejarah: baris(isi["Sumber sejarah"]),
      rincian,
      kondisi: kondisi(isi, label),
      batas: Object.keys(batas).length ? batas : null,
      akses: paragraf(isi.Akses),
      lembar_pdf: lembarPdf(isi["Lembar PDF"], label),
      bacaan_terkait: bacaanPerId.get(id) ?? [],
      foto: [],
      model_3d: model3d[slug] ?? null,
    };
  });

  const ganda = (k: "id" | "slug") => hasil.map((c) => c[k]).filter((v, i, xs) => v && xs.indexOf(v) !== i);
  for (const k of ["id", "slug"] as const)
    for (const v of ganda(k)) galat.push(`${k} "${v}" dipakai lebih dari satu baris`);
  for (const s of Object.keys(model3d))
    if (!hasil.some((c) => c.slug === s)) catatan.push(`3d-models.json: slug "${s}" tidak ada`);

  hasil.sort((a, b) => a.id.localeCompare(b.id));
  const valid = DataSchema.safeParse(hasil);
  if (!galat.length && !valid.success) {
    for (const i of valid.error.issues.slice(0, 20)) {
      const cb = hasil[i.path[0] as number];
      galat.push(`${cb?.id ?? "?"} ${cb?.nama ?? ""}: ${i.path.slice(1).join(".")} ${i.message}`);
    }
  }

  for (const c of catatan) console.log(`! ${c}`);
  if (galat.length) {
    for (const g of galat) console.error(`✗ ${g}`);
    console.error(`\n${galat.length} kesalahan; perbaiki di Excel lalu jalankan ulang. Data website tidak diubah.`);
    process.exit(1);
  }

  if (baru.length) {
    await wb.xlsx.writeFile(BERKAS);
    console.log(`ID dan slug baru ditulis ke Excel:\n  ${baru.join("\n  ")}`);
  }
  writeFileSync(path.join(DATA, "heritage-sites.json"), JSON.stringify(hasil, null, 2) + "\n", "utf8");

  const hitung = (f: (c: CagarBudayaMasukan) => string) =>
    hasil.reduce<Record<string, number>>((m, c) => ((m[f(c)] = (m[f(c)] ?? 0) + 1), m), {});
  console.log(`${hasil.length} cagar budaya → data/heritage-sites.json`);
  console.log(
    "Jenis:",
    hitung((c) => c.jenis),
  );
  console.log(
    "Kepemilikan:",
    hitung((c) => c.kepemilikan),
  );
  console.log(`Koordinat: ${hasil.filter((c) => c.koordinat).length} / ${hasil.length}`);
  console.log(
    `Deskripsi: ${hasil.filter((c) => c.deskripsi).length}, kondisi: ${hasil.filter((c) => c.kondisi).length}`,
  );
  console.log(`Model 3D: ${hasil.filter((c) => c.model_3d).length}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
