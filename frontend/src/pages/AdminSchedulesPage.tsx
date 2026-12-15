import { useState } from "react";
import type { FormEvent } from "react";
import { api, errorMessage } from "../lib/api";
import { useRemote } from "../lib/useRemote";
import { sortByScheduleTime } from "../lib/scheduleOrder";
import { formatTime } from "../lib/date";
import type { Schedule } from "../lib/types";
import { Icon } from "../components/Icon";
import { Empty, ErrorNotice, Loading } from "../components/States";
import { Modal } from "../components/Modal";

type ScheduleForm = {
  id?: number;
  time: string;
  label: string;
  active: boolean;
};
export function AdminSchedulesPage() {
  const {
    data,
    loading,
    error: loadError,
    refresh,
  } = useRemote<{ schedules: Schedule[] }>("admin/schedules");
  const [form, setForm] = useState<ScheduleForm | null>(null);
  const [remove, setRemove] = useState<Schedule | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!form || pending) return;
    setPending(true);
    setError("");
    try {
      if (form.id) await api.put(`admin/schedules/${form.id}`, form);
      else await api.post("admin/schedules", form);
      setSuccess(
        form.id ? "အချိန်ဇယား ပြင်ဆင်ပြီးပါပြီ။" : "အချိန်အသစ် ထည့်ပြီးပါပြီ။",
      );
      setForm(null);
      await refresh();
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
      await api.delete(`admin/schedules/${remove.id}`);
      setRemove(null);
      setSuccess("အချိန်ဇယား ဖျက်ပြီးပါပြီ။");
      await refresh();
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      <div className="page-intro">
        <h2>ထီထွက်မည့် အချိန်ဇယား</h2>
        <p>နေ့စဉ် ထွက်မည့်အချိန်များကို စီမံခန့်ခွဲပါ</p>
      </div>
      <button
        className="button button-primary button-full"
        onClick={() => {
          setForm({ time: "07:00", label: "", active: true });
          setError("");
          setSuccess("");
        }}
      >
        <Icon name="plus" />
        အချိန်အသစ် ထည့်မယ်
      </button>
      {success && (
        <div className="notice notice-success" role="status">
          <Icon name="check" />
          {success}
        </div>
      )}
      <div className="section-heading">
        <h2>နေ့စဉ်အချိန်များ</h2>
        <span>
          {data?.schedules.filter((item) => item.active).length || 0} ကြိမ်
          အသုံးပြုနေသည်
        </span>
      </div>
      {loading ? (
        <Loading />
      ) : !data ? (
        <ErrorNotice message={loadError} retry={() => void refresh()} />
      ) : (
        <div className="schedule-list">
          {sortByScheduleTime(data.schedules).map((schedule) => (
            <article
              className={`schedule-row ${!schedule.active ? "schedule-inactive" : ""}`}
              key={schedule.id}
            >
              <span className="schedule-clock">
                <Icon name="clock" size={26} />
              </span>
              <div>
                <h3>{formatTime(schedule.time)}</h3>
                <p>
                  {schedule.label || "နေ့စဉ် ထွက်ဂဏန်း"}
                  <span
                    className={`schedule-status ${schedule.active ? "active" : ""}`}
                  >
                    {schedule.active ? "ဖွင့်ထား" : "ပိတ်ထား"}
                  </span>
                </p>
              </div>
              <button
                className="icon-button"
                aria-label={`${formatTime(schedule.time)} အချိန်ပြင်ရန်`}
                onClick={() => {
                  setForm(schedule);
                  setError("");
                }}
              >
                <Icon name="edit" />
              </button>
              <button
                className="icon-button danger-text"
                aria-label={`${formatTime(schedule.time)} အချိန်ဖျက်ရန်`}
                onClick={() => {
                  setRemove(schedule);
                  setError("");
                }}
              >
                <Icon name="trash" />
              </button>
            </article>
          ))}
          {!data.schedules.length && (
            <Empty
              title="အချိန်ဇယား မရှိသေးပါ"
              description="အပေါ်က ခလုတ်ကိုနှိပ်ပြီး အချိန်အသစ် ထည့်ပါ။"
              icon="clock"
            />
          )}
        </div>
      )}
      <div className="publish-hint">
        <Icon name="info" size={18} />
        <p>
          အချိန်ဇယား ပြောင်းလဲခြင်းသည် ယခင်ထွက်ဂဏန်း မှတ်တမ်းများကို
          မပြောင်းလဲပါ။ အချိန်အားလုံးသည် မြန်မာစံတော်ချိန် ဖြစ်ပါသည်။
        </p>
      </div>
      {form && (
        <Modal
          title={form.id ? "အချိန်ဇယား ပြင်ရန်" : "အချိန်အသစ် ထည့်ရန်"}
          onClose={() => {
            if (!pending) setForm(null);
          }}
        >
          <form className="form" onSubmit={save}>
            <label htmlFor="schedule-time">
              <Icon name="clock" size={17} />
              ထီထွက်မည့်အချိန်
            </label>
            <input
              id="schedule-time"
              type="time"
              step={60}
              value={form.time}
              required
              onChange={(event) =>
                setForm({ ...form, time: event.target.value })
              }
            />
            <label htmlFor="schedule-label">
              ခေါင်းစဉ် <span>မထည့်လည်း ရပါသည်</span>
            </label>
            <input
              id="schedule-label"
              maxLength={80}
              placeholder="ဥပမာ — နံနက်ပိုင်း"
              value={form.label}
              onChange={(event) =>
                setForm({ ...form, label: event.target.value })
              }
            />
            <label className="switch-row">
              <span>
                ဒီအချိန်ကို အသုံးပြုမည်
                <small>ပိတ်ထားလျှင် ဂဏန်းအသစ် ထည့်၍မရပါ</small>
              </span>
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) =>
                  setForm({ ...form, active: event.target.checked })
                }
              />
            </label>
            {error && <ErrorNotice message={error} />}
            <button
              className="button button-primary button-full"
              type="submit"
              disabled={pending}
            >
              <Icon name="check" />
              {pending ? "သိမ်းနေသည်…" : "သိမ်းဆည်းမည်"}
            </button>
          </form>
        </Modal>
      )}
      {remove && (
        <Modal
          title="အချိန်ဇယား ဖျက်မည်လား"
          onClose={() => {
            if (!pending) setRemove(null);
          }}
        >
          <p className="confirm-copy">
            <strong>{formatTime(remove.time)}</strong> အချိန်ကို ဖျက်မည်လား။
            ယခင်က ထွက်ပြီးသား ဂဏန်းများကို history မှာ ဆက်ကြည့်နိုင်ပါမည်။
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
