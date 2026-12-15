import type { CSSProperties } from "react";

const paths = {
  home: "M3 10 12 3l9 7v11h-6v-7H9v7H3Z",
  calendar:
    "M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM7 14h2m6 0h2m-10 4h2m6 0h2",
  clock: "M12 8v5l3 2M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0Z",
  history: "M3 11a9 9 0 1 1 2.2 7M3 4v7h7m2-4v6l4 2",
  settings:
    "M9 3h6l.6 3 2 .9 2.7-1.1 3 5.2-2.2 2v2l2.2 2-3 5.2-2.7-1.1-2 .9L15 25H9l-.6-3-2-.9-2.7 1.1-3-5.2 2.2-2v-2l-2.2-2 3-5.2L6.4 7l2-.9L9 3ZM16 14a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  menu: "M4 6h16M4 12h12M4 18h16",
  back: "m15 5-7 7 7 7",
  next: "m9 5 7 7-7 7",
  check: "m5 12 4 4L19 6",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",
  share: "M12 16V3m-5 5 5-5 5 5M7 9H4v12h16V9h-3",
  edit: "m15 4 5 5M3 21l5-1L21 7l-5-5L3 15v6Z",
  trash: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7",
  plus: "M12 5v14M5 12h14",
  close: "m6 6 12 12M6 18 18 6",
  lock: "M6 10V7a6 6 0 0 1 12 0v3M4 10h16v12H4Zm8 4v4",
  user: "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 22v-3a8 8 0 0 1 16 0v3",
  logout: "M9 3H3v18h6m6-14 5 5-5 5M8 12h12",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  refresh: "M20 8a9 9 0 0 0-16-2L2 9m0-6v6h6m-4 7a9 9 0 0 0 16 2l2-3m0 6v-6h-6",
  shield: "m12 2 9 4v7c0 6-9 10-9 10S3 19 3 13V6l9-4Zm-5 10 3 3 7-7",
  info: "M12 11v6m0-10v.1M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0Z",
  image: "M3 3h18v18H3Zm0 14 6-6 4 4 3-3 5 5M15 8h.01",
  crown: "m2 6 5 5 5-8 5 8 5-5-3 13H5L2 6Zm3 16h14",
} as const;

export type IconName = keyof typeof paths;
export function Icon({
  name,
  size = 20,
  className = "",
  style,
}: {
  name: IconName;
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox={name === "settings" ? "0 0 26 28" : "0 0 24 24"}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
    >
      <path d={paths[name]} />
    </svg>
  );
}
