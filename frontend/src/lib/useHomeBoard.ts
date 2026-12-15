import { useEffect, useState } from "react";
import type { Day } from "./types";
import { selectHomeBoard } from "./homeBoard";

export function useHomeBoard(day: Day | null, receivedAt: number | null) {
  const [clock, setClock] = useState(Date.now);

  useEffect(() => {
    const update = () => setClock(Date.now());
    const timer = window.setInterval(update, 1000);
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  // Advance the server's Myanmar timestamp locally, including between requests
  // and while offline. The device's timezone does not determine draw periods.
  const now = day && receivedAt !== null
    ? Date.parse(day.serverNow) + Math.max(0, clock - receivedAt)
    : clock;
  return selectHomeBoard(day, now);
}
