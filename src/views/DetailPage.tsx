import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import ShareButtons from "@/components/ShareButtons";
import Photo from "@/components/Photo";
import { ogDasar } from "@/components/SiteShell";
import JsonLd, { remahLd } from "@/components/JsonLd";
import ConditionReport, { warnaTingkat } from "@/components/ConditionReport";
import DataSheet from "@/components/DataSheet";
import Model3D from "@/components/Model3D";
import PhotoAlbum from "@/components/PhotoAlbum";
import MapView, { type Titik } from "@/components/MapView";
import { anggotaKawasan, cariCagarBudaya, daftarCagarBudaya, terdekat } from "@/lib/data";
import { formatJarak, formatKoordinat } from "@/lib/geo";
import { alternatif, JENIS_EN, LABEL, RUTE, skPendek, tautan, type Bahasa } from "@/lib/labels";
import { ringkas } from "@/lib/summary";
import { ASAL_SITUS, EMAIL_KONTAK, PENERBIT, URL_SITUS } from "@/lib/site";
import { JENIS, type CagarBudaya, type Jenis } from "@/lib/schema";
import { TEKS } from "@/lib/messages";
import css from "./detail.module.css";

const jenisDari = (segmen: string, b: Bahasa) =>
  b === "en"
    ? (Object.entries(JENIS_EN).find(([, v]) => v === segmen)?.[0] as Jenis | undefined)
    : JENIS.find((j) => j === segmen);

const temukan = (segmen: string, slug: string, b: Bahasa) => {
  const jenis = jenisDari(segmen, b);
  return jenis ? cariCagarBudaya(jenis, slug) : null;
};

export const paramsDetail = (b: Bahasa) =>
  daftarCagarBudaya().map((cb) => ({ jenis: b === "en" ? JENIS_EN[cb.jenis] : cb.jenis, slug: cb.slug }));

export function metadataDetail(b: Bahasa, jenis: string, slug: string): Metadata {
  const cb = temukan(jenis, slug, b);
  if (!cb) return {};
  const foto = cb.foto[0];
  return {
    title: cb.nama,
    description: deskripsi(cb, b),
    alternates: { canonical: tautan(cb, b), languages: alternatif(tautan(cb), tautan(cb, "en")) },
    openGraph: {
      ...ogDasar(b),
      title: cb.nama,
      url: tautan(cb, b),
      ...(foto && { images: [{ url: `${ASAL_SITUS}${foto.berkas}`, alt: cb.nama }] }),
    },
  };
}

function deskripsi(cb: CagarBudaya, b: Bahasa) {
  const teks = (cb.deskripsi ?? cb.nilai_penting)?.replace(/\s+/g, " ").trim();
  if (b === "en" || !teks) return TEKS[b].detail.deskripsiCadangan(LABEL[b].jenis[cb.jenis], cb.alamat);
  return teks.length <= 160 ? teks : `${teks.slice(0, 157).replace(/\s+\S*$/, "")}…`;
}

function dataTerstruktur(cb: CagarBudaya, b: Bahasa) {
  return {
    "@context": "https://schema.org",
    "@type": cb.jenis === "benda" ? "Thing" : "LandmarksOrHistoricalBuildings",
    name: cb.nama,
    ...(cb.nama_dahulu.length + cb.nama_lain.length > 0 && {
      alternateName: [...cb.nama_dahulu, ...cb.nama_lain],
    }),
    description: deskripsi(cb, b),
    url: `${URL_SITUS}${tautan(cb, b)}`,
    inLanguage: b,
    ...(cb.foto.length > 0 && { image: cb.foto.map((f) => `${ASAL_SITUS}${f.berkas}`) }),
    ...(cb.jenis !== "benda" && {
      address: {
        "@type": "PostalAddress",
        streetAddress: cb.alamat,
        addressLocality: cb.kecamatan[0],
        addressRegion: "DKI Jakarta",
        addressCountry: "ID",
      },
      ...(cb.koordinat && {
        geo: { "@type": "GeoCoordinates", latitude: cb.koordinat.lat, longitude: cb.koordinat.lng },
      }),
    }),
    subjectOf: { "@type": "WebPage", publisher: PENERBIT },
  };
}

const Paragraphs = ({ teks }: { teks: string }) =>
  teks
    .split(/\n+/)
    .filter((p) => p.trim())
    .map((p, i) => <p key={i}>{p}</p>);

function History({ teks }: { teks: string }) {
  const blok: (string | string[])[] = [];
  for (const baris of teks.split("\n")) {
    const butir = baris.match(/^[-•]\s*(.+)/)?.[1];
    const akhir = blok.at(-1);
    if (butir && Array.isArray(akhir)) akhir.push(butir);
    else blok.push(butir ? [butir] : baris);
  }
  return blok.map((b, i) =>
    Array.isArray(b) ? (
      <ul key={i}>
        {b.map((x, j) => (
          <li key={j}>{x}</li>
        ))}
      </ul>
    ) : (
      <p key={i}>{b}</p>
    ),
  );
}

const PANJANG_RINGKASAN = 320;
const BATAS_ANGGOTA = 6;

const keTitik = (x: CagarBudaya, b: Bahasa, keterangan: string, utama = false): Titik[] =>
  x.koordinat ? [{ id: x.id, ...x.koordinat, nama: x.nama, href: tautan(x, b), keterangan, utama }] : [];

function Section({
  id,
  judul,
  keterangan,
  children,
  latar,
}: {
  id: string;
  judul: ReactNode;
  keterangan?: ReactNode;
  children: ReactNode;
  latar?: string;
}) {
  return (
    <section id={id} aria-labelledby={`judul-${id}`} className={latar}>
      <div className={`wadah ${css.bagian}`}>
        <div className={css.kepalaBagian} data-muncul="">
          <h2 id={`judul-${id}`}>{judul}</h2>
          {keterangan && <p>{keterangan}</p>}
        </div>
        <div className={css.isiBagian} data-muncul="" style={{ "--urut": 1 } as CSSProperties}>
          {children}
        </div>
      </div>
    </section>
  );
}

export default function DetailPage({ b, jenis, slug }: { b: Bahasa; jenis: string; slug: string }) {
  const cb = temukan(jenis, slug, b);
  if (!cb) notFound();

  const t = TEKS[b].detail;
  const l = LABEL[b];
  const asli = b === "en" ? "id" : undefined;
  const sekitar = terdekat(cb);
  const anggota = cb.jenis === "kawasan" ? anggotaKawasan(cb.slug) : [];
  const titikUtama = keTitik(cb, b, cb.alamat, true)[0];
  const titikPeta = titikUtama
    ? [
        titikUtama,
        ...sekitar.flatMap(({ cb: x, jarak }) => keTitik(x, b, `${l.jenis[x.jenis]} · ${formatJarak(jarak, b)}`)),
      ]
    : [];
  const titikAnggota = anggota.flatMap((a) => keTitik(a, b, `${l.jenis[a.jenis]} · ${a.alamat}`));
  const foto = cb.foto[0];
  const sejarah = cb.sejarah ?? cb.nilai_penting;
  const ringkasan =
    !cb.deskripsi &&
    !cb.sejarah &&
    cb.nilai_penting &&
    cb.nilai_penting.length <= PANJANG_RINGKASAN &&
    !cb.nilai_penting.includes("\n")
      ? cb.nilai_penting
      : null;
  const petaDiSampul = !foto && !!titikUtama;
  const adaKondisi = !!cb.kondisi || anggota.some((a) => a.kondisi?.umum);
  const tujuan = cb.koordinat
    ? `${cb.koordinat.lat},${cb.koordinat.lng}`
    : encodeURIComponent(`${cb.nama}, ${cb.alamat}`);
  const jelajah = RUTE.jelajah[b];
  const urlMaps = `https://www.google.com/maps/search/?api=1&query=${tujuan}`;
  const mailKoreksi = `mailto:${EMAIL_KONTAK}?subject=${encodeURIComponent(t.koreksiSubjek(cb.nama, cb.id))}&body=${encodeURIComponent(`${URL_SITUS}${tautan(cb, b)}\n\n`)}`;

  const isi = [
    cb.deskripsi && { id: "deskripsi", label: t.deskripsi },
    sejarah && !ringkasan && { id: "sejarah", label: t.sejarah },
    cb.model_3d && { id: "model-3d", label: TEKS[b].model3d },
    adaKondisi && { id: "kondisi", label: t.kondisi },
    anggota.length > 0 && { id: "anggota", label: t.anggota },
    { id: "lokasi", label: t.lokasi },
    cb.bacaan_terkait.length > 0 && { id: "bacaan", label: t.bacaan },
    sekitar.length > 0 && { id: "sekitar", label: t.sekitar },
  ].filter((x) => !!x);

  return (
    <article>
      <JsonLd data={dataTerstruktur(cb, b)} />
      <JsonLd
        data={remahLd([
          { nama: TEKS[b].beranda, href: RUTE.beranda[b] },
          { nama: TEKS[b].menu.jelajah, href: jelajah },
          { nama: l.jenis[cb.jenis], href: `${jelajah}?jenis=${cb.jenis}` },
          { nama: cb.nama, href: tautan(cb, b) },
        ])}
      />
      <header className={`wadah ${css.kepala}`}>
        <nav aria-label={TEKS[b].remah} className={css.remah}>
          <Link href={RUTE.beranda[b]}>{TEKS[b].beranda}</Link> / <Link href={jelajah}>{TEKS[b].menu.jelajah}</Link> /{" "}
          <Link href={`${jelajah}?jenis=${cb.jenis}`}>{l.jenis[cb.jenis]}</Link>
        </nav>
        <p className={css.lencana}>
          <span className={css.lencanaSk} title={cb.nomor_sk}>
            {skPendek(cb)}
          </span>
          <Link href={`${jelajah}?jenis=${cb.jenis}`}>{l.jenis[cb.jenis]}</Link>
          {cb.wilayah.map((w) => (
            <Link key={w} href={`${jelajah}?wilayah=${w}`}>
              {l.wilayah[w]}
            </Link>
          ))}
          {cb.kondisi?.umum && (
            <span className={css.lencanaKondisi} style={warnaTingkat(cb.kondisi.umum)}>
              {t.kondisiLencana(t.tingkat[cb.kondisi.umum])}
            </span>
          )}
          {cb.model_3d && (
            <a href="#model-3d" className={css.lencana3d}>
              {TEKS[b].model3d}
            </a>
          )}
        </p>
        {cb.kelompok && (
          <p className={css.kelompok} lang={asli}>
            {cb.kelompok}
          </p>
        )}
        <h1
          lang={asli}
          className={cb.nama.length > 60 ? css.judulPanjang : cb.nama.length > 32 ? css.judulSedang : undefined}
        >
          {cb.nama}
        </h1>
        {cb.nama_dahulu.length > 0 && (
          <p className={`dulu ${css.dahulu}`}>
            {TEKS[b].dahulu} <span lang={asli}>{cb.nama_dahulu.join(", ")}</span>
          </p>
        )}
        {cb.nama_lain.length > 0 && (
          <p className={css.namaLain}>
            {t.dikenal} <span lang={asli}>{cb.nama_lain.join(", ")}</span>
          </p>
        )}
        {ringkasan && (
          <p className={css.ringkasan} lang={asli}>
            {ringkasan}
          </p>
        )}
        {ringkasan && t.hanyaId && <p className={css.catatanBahasa}>{t.hanyaId}</p>}
        <div className={css.aksi}>
          {cb.lembar_pdf && (
            <a href={cb.lembar_pdf.berkas} download className={css.tombolUtama}>
              {t.unduhPdf(cb.lembar_pdf.ukuran_kb)}
            </a>
          )}
          <a
            href={urlMaps}
            target="_blank"
            rel="noopener"
            className={cb.lembar_pdf ? css.tombolKedua : css.tombolUtama}
          >
            {t.bukaGoogle}
          </a>
          {!petaDiSampul && (
            <a href="#lokasi" className={css.tombolKedua}>
              {t.lihatLokasi}
            </a>
          )}
          <ShareButtons judul={cb.nama} b={b} />
        </div>
      </header>

      <div className={`wadah ${css.sampul} ${foto || petaDiSampul ? "" : css.tanpaFoto}`}>
        {foto ? (
          <figure className={css.figur}>
            <PhotoAlbum
              b={b}
              sampul={{ sizes: "(min-width: 64rem) 60vw, 100vw" }}
              foto={cb.foto.map((f, i) => ({
                src: f.berkas,
                kecil: f.kecil,
                alt: i ? `${cb.nama}, ${t.fotoKe(i + 1)}` : cb.nama,
                kredit: `${TEKS[b].foto}: ${f.kredit} · ${f.lisensi}`,
                ...(f.kredit === PENERBIT.name && { ketentuan: `${RUTE.tentang[b]}#hak-cipta` }),
              }))}
            />
            <figcaption>
              <span>
                {TEKS[b].foto}: {foto.kredit} · {foto.lisensi}
                {foto.kredit === PENERBIT.name && (
                  <>
                    {" · "}
                    <Link href={`${RUTE.tentang[b]}#hak-cipta`} className={css.ketentuan}>
                      {TEKS[b].album.dilarang}
                    </Link>
                  </>
                )}
              </span>
            </figcaption>
          </figure>
        ) : (
          petaDiSampul && (
            <MapView
              titik={titikPeta}
              pusat={titikUtama}
              label={t.petaLokasi(cb.nama)}
              className={css.petaSampul}
              b={b}
            />
          )
        )}
        <aside aria-labelledby="judul-lembar" className={css.samping}>
          <h2 id="judul-lembar" className="label">
            {t.lembarData}
          </h2>
          <DataSheet cb={cb} b={b} jumlahAnggota={anggota.length} />
        </aside>
      </div>

      {isi.length > 1 && (
        <nav aria-label={t.isiHalaman} className={css.navIsi}>
          <ul className="wadah">
            {isi.map((x) => (
              <li key={x.id}>
                <a href={`#${x.id}`}>{x.label}</a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {cb.deskripsi && (
        <Section id="deskripsi" judul={t.deskripsi}>
          {t.hanyaId && <p className={css.hanyaId}>{t.hanyaId}</p>}
          <div className={css.prosa} lang={asli}>
            <Paragraphs teks={cb.deskripsi} />
          </div>
        </Section>
      )}

      {sejarah && !ringkasan && (
        <Section id="sejarah" judul={t.sejarah} latar={cb.deskripsi ? css.latarArsip : undefined}>
          {t.hanyaId && !cb.deskripsi && <p className={css.hanyaId}>{t.hanyaId}</p>}
          <div className={css.prosa} lang={asli}>
            <History teks={sejarah} />
          </div>
          {cb.sejarah && cb.sumber_sejarah.length > 0 && (
            <div className={css.sumberSejarah}>
              <p className="label">{t.sumberSejarah}</p>
              <ul lang={asli}>
                {cb.sumber_sejarah.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          )}
        </Section>
      )}

      {cb.model_3d && (
        <Section id="model-3d" judul={TEKS[b].model3d} latar={cb.deskripsi ? css.latarPutih : css.latarArsip}>
          <Model3D nama={cb.nama} data={cb.model_3d} b={b} />
        </Section>
      )}

      {adaKondisi && (
        <Section id="kondisi" judul={t.kondisiJudul} keterangan={cb.kondisi && t.pendataan(cb.kondisi.tahun)}>
          <ConditionReport cb={cb} anggota={anggota} b={b} />
        </Section>
      )}

      {anggota.length > 0 && (
        <Section id="anggota" judul={t.diKawasan(anggota.length)}>
          {titikAnggota.length > 0 && (
            <MapView titik={titikAnggota} label={t.petaKawasan(cb.nama)} kelompok className={css.petaKawasan} b={b} />
          )}
          {JENIS.map((j) => {
            const daftar = anggota.filter((a) => a.jenis === j);
            if (!daftar.length) return null;
            return (
              <div key={j} className={css.kelompokAnggota}>
                <h3 className="label">{l.jenis[j]}</h3>
                <ul className={css.daftar} lang={asli}>
                  {daftar.slice(0, BATAS_ANGGOTA).map((a) => (
                    <li key={a.id}>
                      <Link href={tautan(a, b)}>{a.nama}</Link>
                    </li>
                  ))}
                </ul>
                {daftar.length > BATAS_ANGGOTA && (
                  <Link href={`${jelajah}?kawasan=${cb.slug}&jenis=${j}`} className={css.semuaAnggota}>
                    {t.semuaAnggota(daftar.length, l.jenis[j])} →
                  </Link>
                )}
              </div>
            );
          })}
        </Section>
      )}

      <section id="lokasi" aria-labelledby="judul-lokasi" className={css.latarPutih}>
        <div className={`wadah ${css.lokasi} ${petaDiSampul ? css.lokasiTanpaPeta : ""}`}>
          <div className={css.infoLokasi} data-muncul="">
            <h2 id="judul-lokasi">{t.lokasi}</h2>
            <p lang={asli}>{cb.alamat}</p>
            {cb.akses && (
              <p lang={asli} className={css.akses}>
                {cb.akses}
              </p>
            )}
            {cb.batas && (
              <div>
                <p className="label">{t.batas}</p>
                <dl className={css.batas}>
                  {(["utara", "timur", "selatan", "barat"] as const).map(
                    (k) =>
                      cb.batas?.[k] && (
                        <div key={k}>
                          <dt>
                            <abbr title={t.mataAngin[k][1]}>{t.mataAngin[k][0]}</abbr>
                          </dt>
                          <dd lang={asli}>{cb.batas[k]}</dd>
                        </div>
                      ),
                  )}
                </dl>
              </div>
            )}
            {cb.koordinat && (
              <div>
                <p className="label">{t.koordinat}</p>
                <p className={css.angka}>{formatKoordinat(cb.koordinat, b)}</p>
              </div>
            )}
            <p className={css.tautanPeta}>
              <a href={urlMaps} target="_blank" rel="noopener">
                {t.bukaGoogle}
              </a>
            </p>
          </div>
          {petaDiSampul ? null : titikUtama ? (
            <MapView titik={titikPeta} pusat={titikUtama} label={t.petaLokasi(cb.nama)} className={css.peta} b={b} />
          ) : (
            <div className={css.petaKosong}>
              <p>{t.tanpaKoordinat}</p>
            </div>
          )}
        </div>
      </section>

      {cb.bacaan_terkait.length > 0 && (
        <Section id="bacaan" judul={t.bacaan}>
          <ol className={css.bacaan}>
            {cb.bacaan_terkait.map((x) => (
              <li key={x.judul}>
                {x.url ? (
                  <a href={x.url} target="_blank" rel="noopener">
                    {x.judul}
                  </a>
                ) : (
                  x.judul
                )}
                {x.keterangan && <span> · {x.keterangan}</span>}
              </li>
            ))}
          </ol>
        </Section>
      )}

      <aside aria-labelledby="judul-koreksi" className={css.koreksi}>
        <div className="wadah">
          <div>
            <h2 id="judul-koreksi">{t.koreksiJudul}</h2>
            <p>{t.koreksiTeks}</p>
          </div>
          <a href={mailKoreksi} className={css.tombolKedua}>
            {t.koreksiTombol}
          </a>
        </div>
      </aside>

      {sekitar.length > 0 && (
        <section id="sekitar" aria-labelledby="judul-sekitar" className={css.sekitar}>
          <div className="wadah">
            <h2 id="judul-sekitar" data-muncul="">
              {t.sekitarJudul[0]} <span className="dulu">{t.sekitarJudul[1]}</span>
            </h2>
            <ul>
              {sekitar.map(({ cb: x, jarak }, i) => (
                <li key={x.id} data-muncul="" style={{ "--urut": i } as CSSProperties}>
                  <Link href={tautan(x, b)} className={css.itemSekitar}>
                    <Photo src={ringkas(x).foto} alt="" nama={x.nama} jenis={x.jenis} ukuran="kecil" b={b} />
                    <span>
                      <span className={css.namaSekitar} lang="id">
                        {x.nama}
                      </span>
                      <span className={css.metaSekitar}>
                        {l.jenis[x.jenis]} · {formatJarak(jarak, b)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </article>
  );
}
