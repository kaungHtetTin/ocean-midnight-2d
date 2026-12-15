export type DrawResult = {
  id: number;
  scheduleId: number;
  date: string;
  time: string;
  label: string;
  number: string;
  publishedAt: string;
  updatedAt: string;
};
export type Schedule = {
  id: number;
  time: string;
  label: string;
  active: boolean;
};
export type Day = {
  date: string;
  today: string;
  serverNow: string;
  timezone: string;
  results: DrawResult[];
  schedules: Schedule[];
  latest: DrawResult | null;
  next: Schedule | null;
  pollSeconds: number;
};
export type HistoryDay = { date: string; results: DrawResult[] };
export type History = {
  days: HistoryDay[];
  nextCursor: string | null;
  today: string;
};
export type Admin = { id: number; username: string };
export type Session = { admin: Admin | null; csrfToken: string; today: string };
