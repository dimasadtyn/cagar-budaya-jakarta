export const rapikan = (s: string | null | undefined) =>
  (s ?? "")
    .replace(/\s+/g, " ")
    .replace(/(\p{L})- (?=\p{L})/gu, "$1-")
    .trim();

export const rapikanBaris = (s: string | null | undefined) =>
  (s ?? "")
    .split(/\r?\n/)
    .map((b) => rapikan(b))
    .filter(Boolean)
    .join("\n");

const tanpaAksen = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "");

export const slugify = (s: string, maks = 70) => {
  const slug = tanpaAksen(s)
    .toLowerCase()
    .replace(/&/g, " dan ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (slug.length <= maks) return slug;
  return slug.slice(0, maks).replace(/-[^-]*$/, "");
};

export const kunci = (s: string) =>
  tanpaAksen(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export type SK = { jenis: string; nomor: string; tahun: number };

export function parseSK(mentah: string): { teks: string; sk: SK | null } {
  const teks = rapikan(mentah);
  const kepgub = /keputusan gubernur|kepgub/i.test(teks);
  const m = teks.match(/(?:no\.?|nomor)?\s*(\d+[A-Za-z]?)\s+tahun\s+(\d{4})/i);
  if (!m) return { teks, sk: null };
  const sk = { jenis: kepgub ? "Kepgub" : "Lainnya", nomor: m[1], tahun: Number(m[2]) };
  return {
    teks: kepgub ? `Keputusan Gubernur DKI Jakarta Nomor ${sk.nomor} Tahun ${sk.tahun}` : teks,
    sk,
  };
}
