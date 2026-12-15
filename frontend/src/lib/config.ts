// PHP injects this meta tag in production. Vite development runs at /.
export const appBase =
  document.querySelector<HTMLMetaElement>('meta[name="app-base"]')?.content ||
  "/";
export const apiBase =
  import.meta.env.VITE_API_BASE || `${appBase.replace(/\/$/, "")}/api`;
export const appRole: "web" | "user" | "admin" =
  import.meta.env.VITE_APP_ROLE || "web";

export const DATA_REFRESH_SECONDS = 3;
