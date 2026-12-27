/** Runtime config. Values come from EXPO_PUBLIC_* at build time; defaults are production. */
export const CMS_URL = (process.env.EXPO_PUBLIC_CMS_URL ?? "https://api.youngmenu.com").replace(/\/+$/, "");
export const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL ?? "https://youngmenu.com").replace(/\/+$/, "");
export const SUPPORT_WHATSAPP = "https://wa.me/919000000000"; // TODO(syam): YoungMenu support number
