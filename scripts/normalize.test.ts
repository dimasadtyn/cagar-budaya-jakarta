import { test } from "node:test";
import assert from "node:assert/strict";
import { parseSK, rapikan, rapikanBaris, slugify } from "./normalize";

test("rapikan: spasi ganda, tepi, dan tanda hubung terpotong", () => {
  assert.equal(rapikan("  Masjid   Al-\nAzhar "), "Masjid Al-Azhar");
  assert.equal(rapikan("Gedung Bank- Indonesia"), "Gedung Bank-Indonesia");
  assert.equal(rapikan(null), "");
});

test("rapikanBaris: baris kosong dibuang, baris lain dipertahankan", () => {
  assert.equal(rapikanBaris("Satu \r\n\n  Dua  dua"), "Satu\nDua dua");
});

test("slugify: huruf kecil, tanpa aksen, & jadi dan", () => {
  assert.equal(slugify("Masjid Al-Azhar"), "masjid-al-azhar");
  assert.equal(slugify("Gereja Santo Yosef & Pastoran"), "gereja-santo-yosef-dan-pastoran");
  assert.equal(slugify("Café Batavia (Kota Tua)"), "cafe-batavia-kota-tua");
});

test("slugify: dipotong di batas kata tanpa tanda hubung di ujung", () => {
  const s = slugify("Gugusan Pulau Onrust Pulau Cipir Pulau Kelor dan Pulau Bidadari Kepulauan Seribu", 40);
  assert.ok(s.length <= 40);
  assert.ok(!s.endsWith("-"));
  assert.equal(s, "gugusan-pulau-onrust-pulau-cipir-pulau");
});

test("parseSK: Kepgub dinormalkan, selain itu teks asli dipertahankan", () => {
  assert.deepEqual(parseSK("Kepgub No. 475 Tahun 1993"), {
    teks: "Keputusan Gubernur DKI Jakarta Nomor 475 Tahun 1993",
    sk: { jenis: "Kepgub", nomor: "475", tahun: 1993 },
  });
  assert.deepEqual(parseSK("SK Menteri Nomor 12 Tahun 2010").sk, { jenis: "Lainnya", nomor: "12", tahun: 2010 });
  assert.deepEqual(parseSK("belum ditetapkan"), { teks: "belum ditetapkan", sk: null });
});
