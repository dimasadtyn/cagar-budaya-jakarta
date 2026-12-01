import ExcelJS from "exceljs";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { LABEL, LABEL_AREA } from "../src/lib/labels";
import { DataSchema, type CagarBudaya, type CagarBudayaMasukan, type Jenis, type Wilayah } from "../src/lib/schema";
import { dalamBatasDki, dalamWilayah, parseKoordinat } from "./coordinates";
import { kunci, parseSK, rapikan, rapikanBaris, slugify } from "./normalize";

const AKAR = path.resolve(import.meta.dirname, "..");
const DATA = path.join(AKAR, "data");
const BERKAS = path.resolve(process.argv[2] ?? path.join(DATA, "cagar-budaya.xlsx"));
const SHEET = "Cagar Budaya";

const KOLOM = {
  id: "ID",
  slug: "Slug",
  nama: "Nama",
  kelompok: "Kelompok",
  namaDahulu: "Nama dahulu",
  namaLain: "Nama lain",
  jenis: "Jenis",
  nomorSk: "Nomor SK",
  wilayah: "Wilayah",
  kecamatan: "Kecamatan",
  kelurahan: "Kelurahan",
  alamat: "Alamat",
  koordinat: "Koordinat",
  kawasan: "Kawasan",
  area: "Area",
  kepemilikan: "Kepemilikan",
  pemilik: "Pemilik",
  pengelola: "Pengelola",
  nilaiPenting: "Nilai penting",
} as const;
type Kolom = keyof typeof KOLOM;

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

async function main() {
  if (!existsSync(BERKAS)) throw new Error(`Berkas ${BERKAS} tidak ditemukan`);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(BERKAS);
  const ws = wb.getWorksheet(SHEET);
  if (!ws) throw new Error(`Sheet "${SHEET}" tidak ditemukan`);

  const posisi = {} as Record<Kolom, number>;
  ws.getRow(1).eachCell((sel, col) => {
    const judul = rapikan(teksSel(sel.value)).toLowerCase();
    for (const [k, v] of Object.entries(KOLOM)) if (judul === v.toLowerCase()) posisi[k as Kolom] = col;
  });
  const tanpaKolom = Object.entries(KOLOM).filter(([k]) => !posisi[k as Kolom]);
  if (tanpaKolom.length) throw new Error(`Kolom tidak ditemukan: ${tanpaKolom.map(([, v]) => v).join(", ")}`);

  const baris: { r: number; isi: Record<Kolom, string> }[] = [];
  ws.eachRow((row, r) => {
    if (r === 1) return;
    const isi = {} as Record<Kolom, string>;
    for (const k of Object.keys(KOLOM) as Kolom[]) isi[k] = teksSel(row.getCell(posisi[k]).value);
    if (Object.values(isi).some((v) => rapikan(v))) baris.push({ r, isi });
  });

  const idTerpakai = new Set(baris.map((b) => rapikan(b.isi.id)).filter(Boolean));
  const slugTerpakai = new Set(baris.map((b) => rapikan(b.isi.slug)).filter(Boolean));
  let nomorBerikut = Math.max(0, ...[...idTerpakai].map((id) => Number(id.slice(3)) || 0)) + 1;
  const baru: string[] = [];

  for (const { r, isi } of baris) {
    if (!rapikan(isi.id)) {
      isi.id = `cb-${String(nomorBerikut++).padStart(4, "0")}`;
      ws.getRow(r).getCell(posisi.id).value = isi.id;
      baru.push(`${isi.id} ${rapikan(isi.nama)}`);
    }
    if (!rapikan(isi.slug)) {
      const dasar = slugify(SLUG_PENDEK.reduce((s, [re, ke]) => s.replace(re, ke), slugify(isi.nama, 200)));
      const nomorJalan = isi.alamat.match(/\bno\.?\s*(\d+[a-z]?)/i)?.[1];
      const pilihan = [dasar, nomorJalan && `${dasar}-no-${slugify(nomorJalan)}`].filter(Boolean) as string[];
      let slug = pilihan.find((s) => !slugTerpakai.has(s));
      for (let i = 2; !slug; i++) if (!slugTerpakai.has(`${dasar}-${i}`)) slug = `${dasar}-${i}`;
      isi.slug = slug;
      slugTerpakai.add(slug);
      ws.getRow(r).getCell(posisi.slug).value = slug;
    }
  }

  const slugKawasan = new Map(
    baris.filter((b) => kunci(b.isi.jenis) === "kawasan").map((b) => [kunci(b.isi.nama), rapikan(b.isi.slug)]),
  );
  const model3d = JSON.parse(readFileSync(path.join(DATA, "3d-models.json"), "utf8")) as Record<
    string,
    CagarBudaya["model_3d"]
  >;

  const hasil: CagarBudayaMasukan[] = baris.map(({ r, isi }) => {
    const label = `Baris ${r} (${rapikan(isi.nama) || "tanpa nama"})`;
    const jenis = JENIS.get(kunci(isi.jenis));
    if (!jenis) galat.push(`${label}: jenis "${isi.jenis}" tidak dikenal`);

    const wilayah = daftar(isi.wilayah).map((w) => {
      const kode = WILAYAH.get(kunci(w));
      if (!kode) galat.push(`${label}: wilayah "${w}" tidak dikenal`);
      return kode;
    }) as Wilayah[];

    let kawasanInduk: string | null = null;
    if (rapikan(isi.kawasan)) {
      kawasanInduk = slugKawasan.get(kunci(isi.kawasan)) ?? null;
      if (!kawasanInduk) galat.push(`${label}: kawasan "${isi.kawasan}" tidak ada di daftar objek berjenis Kawasan`);
    }

    let area: string | null = null;
    if (rapikan(isi.area)) {
      area = slugify(isi.area);
      if (!LABEL_AREA[area]) catatan.push(`${label}: area "${isi.area}" belum punya label di src/lib/labels.ts`);
    }

    const milik = KEPEMILIKAN[kunci(isi.kepemilikan)];
    if (!milik) galat.push(`${label}: kepemilikan "${isi.kepemilikan}" tidak dikenal`);
    const perorangan = milik?.kepemilikan_detail === "perorangan";
    if (perorangan && (rapikan(isi.pemilik) || rapikan(isi.pengelola))) {
      catatan.push(`${label}: pemilik perorangan, kolom Pemilik dan Pengelola diabaikan`);
    }
    const lembaga = (s: string) => (perorangan ? null : rapikan(s) || null);

    const { teks: nomorSk, sk } = parseSK(isi.nomorSk);
    const slug = rapikan(isi.slug);

    return {
      id: rapikan(isi.id),
      slug,
      nama: rapikan(isi.nama),
      kelompok: rapikan(isi.kelompok) || null,
      nama_dahulu: daftar(isi.namaDahulu),
      nama_lain: daftar(isi.namaLain),
      jenis: jenis!,
      nomor_sk: nomorSk,
      sk,
      wilayah,
      kecamatan: daftar(isi.kecamatan),
      kelurahan: daftar(isi.kelurahan),
      alamat: rapikan(isi.alamat),
      koordinat: koordinat(isi.koordinat, wilayah, label),
      kawasan_induk: kawasanInduk,
      area,
      kepemilikan: milik?.kepemilikan ?? "belum-ada-informasi",
      kepemilikan_detail: milik?.kepemilikan_detail ?? null,
      pemilik: lembaga(isi.pemilik),
      pengelola: lembaga(isi.pengelola),
      nilai_penting: rapikanBaris(isi.nilaiPenting) || null,
      bacaan_terkait: [],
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
  console.log(`Model 3D: ${hasil.filter((c) => c.model_3d).length}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
