import { useSearchParams } from "react-router-dom";
import { useState } from "react";
import { useRemote } from "../lib/useRemote";
import { DATA_REFRESH_SECONDS } from "../lib/config";
import { todayMM, formatDate, monthLabel, shiftMonth } from "../lib/date";
import type { Day } from "../lib/types";
import { DailyGrid } from "../components/Results";
import { Icon } from "../components/Icon";
import { SavePhoto } from "../components/SavePhoto";
import { Empty, ErrorNotice, Loading } from "../components/States";

export function CalendarPage() {
  const [params, setParams] = useSearchParams();
  const today = todayMM();
  const selected = /^20\d{2}-(0[1-9]|1[0-2])-\d{2}$/.test(
    params.get("date") || "",
  )
    ? params.get("date")!
    : today;
  const [month, setMonth] = useState(selected.slice(0, 7));
  const calendar = useRemote<{ days: { date: string; count: number }[] }>(
    `calendar?month=${month}`,
    DATA_REFRESH_SECONDS,
  );
  const day = useRemote<Day>(`results?date=${selected}`, DATA_REFRESH_SECONDS);
  const first = new Date(`${month}-01T12:00:00Z`).getUTCDay();
  const daysCount = new Date(
    Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0),
  ).getUTCDate();
  return (
    <>
      <section className="calendar-panel" aria-label="Calendar dates">
        <div className="month-heading">
          <button
            className="icon-button"
            aria-label="ယခင်လ"
            disabled={month <= "2000-01"}
            onClick={() => setMonth(shiftMonth(month, -1))}
          >
            <Icon name="back" />
          </button>
          <h2>{monthLabel(month)}</h2>
          <button
            className="icon-button"
            aria-label="နောက်လ"
            disabled={month >= today.slice(0, 7)}
            onClick={() => setMonth(shiftMonth(month, 1))}
          >
            <Icon name="next" />
          </button>
        </div>
        <div className="calendar-weekdays">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
        <div className="calendar-days">
          {Array.from({ length: first }, (_, index) => (
            <span key={`blank-${index}`} />
          ))}
          {Array.from({ length: daysCount }, (_, index) => {
            const date = `${month}-${String(index + 1).padStart(2, "0")}`;
            const hasResults = calendar.data?.days.some(
              (item) => item.date === date,
            );
            return (
              <button
                key={date}
                type="button"
                aria-label={formatDate(date, true)}
                aria-pressed={selected === date}
                className={`${date === today ? "calendar-today" : ""} ${selected === date ? "calendar-selected" : ""}`}
                disabled={date > today}
                onClick={() => setParams({ date })}
              >
                <span>{index + 1}</span>
                {hasResults && <i className="calendar-dot" />}
              </button>
            );
          })}
        </div>
        <div className="calendar-legend">
          <span>
            <i />
            ထွက်ဂဏန်းရှိသော ရက်
          </span>
          <button
            className="text-button"
            onClick={() => {
              setMonth(today.slice(0, 7));
              setParams({ date: today });
            }}
          >
            ယနေ့သို့
          </button>
        </div>
      </section>
      {calendar.error && (
        <ErrorNotice
          message={calendar.error}
          retry={() => void calendar.refresh()}
        />
      )}
      <div className="section-heading">
        <h2>Results History</h2>
        <span>{formatDate(selected)}</span>
      </div>
      {day.loading ? (
        <Loading />
      ) : !day.data ? (
        <ErrorNotice message={day.error} retry={() => void day.refresh()} />
      ) : day.data.results.length ? (
        <>
          <DailyGrid
            day={{
              ...day.data,
              schedules: day.data.schedules.filter((schedule) =>
                day.data!.results.some(
                  (item) => item.scheduleId === schedule.id,
                ),
              ),
            }}
          />
          <SavePhoto date={selected} />
        </>
      ) : (
        <Empty
          title="ထွက်ဂဏန်း မရှိသေးပါ"
          description="ဒီရက်အတွက် ထွက်ဂဏန်း မထုတ်ပြန်ရသေးပါ။ အခြားရက်ကို ရွေးကြည့်နိုင်ပါသည်။"
        />
      )}
    </>
  );
}
