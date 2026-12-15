import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, errorMessage } from "../lib/api";
import { todayMM, formatDate, formatTime, updatedTime } from "../lib/date";
import { useRemote } from "../lib/useRemote";
import { sortByScheduleTime } from "../lib/scheduleOrder";
import { DATA_REFRESH_SECONDS, appRole } from "../lib/config";
import type { Day, DrawResult, Schedule } from "../lib/types";
import { Icon } from "../components/Icon";
import { ErrorNotice, Loading, Empty } from "../components/States";
import { Modal } from "../components/Modal";

export function AdminResultsPage() {
  const [params, setParams] = useSearchParams();
  const today = todayMM();
  const date = params.get("date") || today;
  const tab = params.get("tab") || "add";
  const day = useRemote<Day>(
    `admin/results?date=${encodeURIComponent(date)}`,
    DATA_REFRESH_SECONDS,
  );
  const schedules = useRemote<{ schedules: Schedule[] }>(
    "admin/schedules",
    DATA_REFRESH_SECONDS,
  );
  const [choice, setChoice] = useState("");
  const [number, setNumber] = useState("");
  const [edit, setEdit] = useState<DrawResult | null>(null);
  const [editNumber, setEditNumber] = useState("");
  const [remove, setRemove] = useState<DrawResult | null>(null);
  const [confirm, setConfirm] = useState<{
    schedule: Schedule;
    number: string;
    date: string;
  } | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const available = sortByScheduleTime(schedules.data?.schedules || []).filter(
    (item) =>
      item.active &&
      !day.data?.results.some(
        (result) => result.scheduleId === item.id || result.time === item.time,
      ),
  );
  const selected =
    available.find((item) => String(item.id) === choice) || available[0];
  const due =
    selected && day.data
      ? `${date}T${selected.time}` <= day.data.serverNow.slice(0, 16)
      : false;
  const changeDate = (value: string) => {
    setParams({ date: value, tab });
    setChoice("");
    setNumber("");
    setSuccess("");
    setError("");
  };
  function prepare(event: FormEvent) {
    event.preventDefault();
    if (!selected || !/^[0-9]{2}$/.test(number)) return;
    setError("");
    setSuccess("");
    setConfirm({ schedule: selected, number, date });
  }
  async function publish() {
    if (!confirm || pending) return;
    setPending(true);
    setError("");
    try {
      await api.post("admin/results", {
        scheduleId: confirm.schedule.id,
        date: confirm.date,
        number: confirm.number,
      });
      setSuccess(
        `${formatTime(confirm.schedule.time)} · ${confirm.number} saved. Visible to users from ${formatDate(confirm.date)} ${formatTime(confirm.schedule.time)}.`,
      );
      setConfirm(null);
      setNumber("");
      setChoice("");
      await day.refresh();
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setPending(false);
    }
  }
  async function update(event: FormEvent) {
    event.preventDefault();
    if (!edit || pending) return;
    setPending(true);
    setError("");
    try {
      await api.put(`admin/results/${edit.id}`, { number: editNumber });
      setEdit(null);
      setSuccess("ထွက်ဂဏန်း ပြင်ဆင်ပြီးပါပြီ။");
      await day.refresh();
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setPending(false);
    }
  }
  async function destroy() {
    if (!remove || pending) return;
    setPending(true);
    setError("");
    try {
      await api.delete(`admin/results/${remove.id}`);
      setRemove(null);
      setSuccess("ထွက်ဂဏန်း ဖျက်ပြီးပါပြီ။");
      await day.refresh();
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      <div className="admin-topline">
        <span className="admin-pill">
          <Icon name="shield" size={14} />
          ADMIN
        </span>
        {appRole !== "admin" && (
          <Link to="/" className="text-button">
            <Icon name="eye" size={15} />
            User app
          </Link>
        )}
      </div>
      <div
        className="segmented-tabs"
        role="tablist"
        aria-label="Result actions"
      >
        <button
          role="tab"
          aria-selected={tab === "add"}
          onClick={() => {
            setParams({ date, tab: "add" });
            setError("");
          }}
        >
          Add Result
        </button>
        <button
          role="tab"
          aria-selected={tab === "manage"}
          onClick={() => {
            setParams({ date, tab: "manage" });
            setError("");
          }}
        >
          Edit / Delete
        </button>
      </div>
      {success && (
        <div className="notice notice-success" role="status">
          <Icon name="check" />
          <span>{success}</span>
        </div>
      )}
      {!confirm && !edit && !remove && error && <ErrorNotice message={error} />}
      <div className="form date-picker">
        <label htmlFor="draw-date">
          <Icon name="calendar" size={17} />
          Date
        </label>
        <input
          id="draw-date"
          type="date"
          value={date}
          min="2000-01-01"
          onChange={(event) => {
            if (event.target.value) changeDate(event.target.value);
          }}
        />
      </div>
      {day.loading || schedules.loading ? (
        <Loading />
      ) : !day.data || !schedules.data ? (
        <ErrorNotice
          message={day.error || schedules.error}
          retry={() => {
            void day.refresh();
            void schedules.refresh();
          }}
        />
      ) : tab === "add" ? (
        <>
          <form className="form result-form" onSubmit={prepare}>
            <label htmlFor="draw-time">
              <Icon name="clock" size={17} />
              Time
            </label>
            <select
              id="draw-time"
              value={selected?.id || ""}
              onChange={(event) => {
                setChoice(event.target.value);
                setSuccess("");
              }}
              required
              disabled={!available.length}
            >
              {!available.length && (
                <option value="">ထည့်ရန် အချိန် မရှိတော့ပါ</option>
              )}
              {available.map((schedule) => (
                <option key={schedule.id} value={schedule.id}>
                  {formatTime(schedule.time)}
                  {schedule.label ? ` · ${schedule.label}` : ""}
                </option>
              ))}
            </select>
            <label htmlFor="draw-number">
              2D Result <span>00 – 99</span>
            </label>
            <input
              id="draw-number"
              name="number"
              className="number-input"
              inputMode="numeric"
              pattern="[0-9]{2}"
              minLength={2}
              maxLength={2}
              autoComplete="off"
              placeholder="00"
              value={number}
              onChange={(event) =>
                setNumber(event.target.value.replace(/[^0-9]/g, "").slice(0, 2))
              }
              required
              disabled={!available.length}
            />
            {selected && !due && (
              <p className="inline-hint">
                <Icon name="clock" size={16} />
                Save now. Hidden from users until {formatDate(date)} {formatTime(selected.time)} (Myanmar time).
              </p>
            )}
            <button
              className="button button-primary button-full"
              disabled={
                !selected || pending || !/^[0-9]{2}$/.test(number)
              }
              type="submit"
            >
              <Icon name="check" size={19} />
              Save Result
            </button>
          </form>
          {!available.length && (
            <div className="notice notice-info">
              <Icon name="info" />
              <span>
                ဒီရက်အတွက် ထည့်နိုင်သော အချိန် မရှိတော့ပါ။ အချိန်ဇယားအသစ်ကို{" "}
                <Link to="/admin/schedules">Schedules</Link> မှာ ထည့်နိုင်ပါသည်။
              </span>
            </div>
          )}
          <div className="publish-hint">
            <Icon name="info" size={17} />
            <p>
              Results saved in advance appear automatically at the scheduled time (Myanmar time). Check the digits before saving.
            </p>
          </div>
          <div className="section-heading">
            <h2>Saved results</h2>
            <span>{day.data.results.length} ကြိမ်</span>
          </div>
          {day.data.results.length ? (
            <div className="published-strip">
              {sortByScheduleTime(day.data.results).map((result) => (
                <div key={result.id}>
                  <span>{formatTime(result.time)}</span>
                  <strong>{result.number}</strong>
                  <span>{result.publishedAt > day.data!.serverNow ? "Scheduled" : "Published"}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted-text">ဒီရက်အတွက် ဂဏန်း မထုတ်ပြန်ရသေးပါ။</p>
          )}
        </>
      ) : (
        <>
          <div className="section-heading">
            <h2>ထွက်ဂဏန်းများ</h2>
            <span>{day.data.results.length} ကြိမ်</span>
          </div>
          <div className="admin-result-list">
            {sortByScheduleTime(day.data.results).map((result) => (
              <article className="admin-result-row" key={result.id}>
                <strong className="result-number-badge">{result.number}</strong>
                <div>
                  <h3>{formatTime(result.time)}</h3>
                  <p>Updated {updatedTime(result.updatedAt)}</p>
                  <p>{result.publishedAt > day.data!.serverNow ? "Scheduled · hidden from users" : "Published"}</p>
                </div>
                <button
                  className="icon-button"
                  aria-label={`${formatTime(result.time)} ဂဏန်းပြင်ရန်`}
                  onClick={() => {
                    setEdit(result);
                    setEditNumber(result.number);
                    setError("");
                  }}
                >
                  <Icon name="edit" />
                </button>
                <button
                  className="icon-button danger-text"
                  aria-label={`${formatTime(result.time)} ဂဏန်းဖျက်ရန်`}
                  onClick={() => {
                    setRemove(result);
                    setError("");
                  }}
                >
                  <Icon name="trash" />
                </button>
              </article>
            ))}
          </div>
          {!day.data.results.length && (
            <Empty
              title="ထွက်ဂဏန်း မရှိသေးပါ"
              description="Add Result မှ ဂဏန်းအသစ် ထုတ်ပြန်နိုင်ပါသည်။"
            />
          )}
        </>
      )}
      {confirm && (
        <Modal
          title="Save Result"
          onClose={() => {
            if (!pending) setConfirm(null);
          }}
        >
          <div className="confirm-result">
            <span>
              {formatDate(confirm.date)} · {formatTime(confirm.schedule.time)}
            </span>
            <strong>{confirm.number}</strong>
            <p>Visible to users from {formatDate(confirm.date)} {formatTime(confirm.schedule.time)} (Myanmar time). Until then, only admins can see it.</p>
          </div>
          {error && <ErrorNotice message={error} />}
          <button
            className="button button-primary button-full"
            disabled={pending}
            onClick={() => void publish()}
          >
            <Icon name="check" />
            {pending ? "Saving…" : "Confirm Save"}
          </button>
          <button
            className="button button-secondary button-full"
            disabled={pending}
            onClick={() => setConfirm(null)}
          >
            ပြန်စစ်မည်
          </button>
        </Modal>
      )}
      {edit && (
        <Modal
          title="Edit Result"
          onClose={() => {
            if (!pending) setEdit(null);
          }}
        >
          <form className="form" onSubmit={update}>
            <div className="result-time-banner">
              <Icon name="clock" size={28} />
              <div>
                <h3>{formatTime(edit.time)}</h3>
                <p>{formatDate(edit.date)}</p>
              </div>
            </div>
            <label htmlFor="edit-number">2D Result</label>
            <input
              id="edit-number"
              className="number-input"
              inputMode="numeric"
              pattern="[0-9]{2}"
              minLength={2}
              maxLength={2}
              value={editNumber}
              onChange={(event) =>
                setEditNumber(
                  event.target.value.replace(/[^0-9]/g, "").slice(0, 2),
                )
              }
              required
              autoFocus
            />
            {error && <ErrorNotice message={error} />}
            <button
              className="button button-primary button-full"
              disabled={pending}
              type="submit"
            >
              <Icon name="check" />
              {pending ? "သိမ်းနေသည်…" : "Update Result"}
            </button>
          </form>
        </Modal>
      )}
      {remove && (
        <Modal
          title="ထွက်ဂဏန်း ဖျက်မည်လား"
          onClose={() => {
            if (!pending) setRemove(null);
          }}
        >
          <p className="confirm-copy">
            {formatDate(remove.date)} · {formatTime(remove.time)} မှ{" "}
            <strong>{remove.number}</strong> ကို ဖျက်ပြီးလျှင် user app နဲ့
            history မှာပါ ပျောက်သွားပါမည်။
          </p>
          {error && <ErrorNotice message={error} />}
          <button
            className="button button-danger button-full"
            disabled={pending}
            onClick={() => void destroy()}
          >
            <Icon name="trash" />
            {pending ? "ဖျက်နေသည်…" : "အတည်ပြုပြီး ဖျက်မည်"}
          </button>
          <button
            className="button button-secondary button-full"
            disabled={pending}
            onClick={() => setRemove(null)}
          >
            မဖျက်တော့ပါ
          </button>
        </Modal>
      )}
    </>
  );
}
