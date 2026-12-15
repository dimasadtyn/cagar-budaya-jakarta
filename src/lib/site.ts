const alamat = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://dinaskebudayaan.jakarta.go.id");

export const BASE_PATH = alamat.pathname.replace(/\/$/, "");
export const ASAL_SITUS = alamat.origin;
export const URL_SITUS = ASAL_SITUS + BASE_PATH;

export const aset = (jalur: string) => BASE_PATH + jalur;

export const NAMA_SITUS = "Cagar Budaya Jakarta";

export const EMAIL_KONTAK = "cbjak2022@gmail.com";

export const PENERBIT = {
  "@type": "GovernmentOrganization",
  name: "Dinas Kebudayaan Provinsi DKI Jakarta",
} as const;
