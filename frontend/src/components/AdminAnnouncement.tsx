import { useState } from "react";
import type { FormEvent } from "react";
import { api, errorMessage } from "../lib/api";
import { useRemote } from "../lib/useRemote";
import { ErrorNotice, Loading } from "./States";

export function AdminAnnouncement() {
  const remote = useRemote<{ message: string }>("announcement");
  const [draft, setDraft] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const message = draft ?? remote.data?.message ?? "";

  async function save(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    setSaved(false);
    try {
      const result = await api.put<{ message: string }>("admin/announcement", { message });
      setDraft(result.message);
      setSaved(true);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="announcement-editor" aria-labelledby="announcement-title">
      <div className="section-heading">
        <h2 id="announcement-title">ကြေညာချက်</h2>
      </div>
      {remote.loading ? <Loading /> : !remote.data ? (
        <ErrorNotice message={remote.error} retry={() => void remote.refresh()} />
      ) : (
        <form className="form" onSubmit={(event) => void save(event)}>
          <label htmlFor="announcement-message">ပင်မစာမျက်နှာတွင် ပြသမည့်စာ</label>
          <textarea
            id="announcement-message"
            rows={4}
            maxLength={1000}
            value={message}
            disabled={pending}
            onChange={(event) => {
              setDraft(event.target.value);
              setSaved(false);
              setError("");
            }}
            aria-describedby="announcement-hint"
          />
          <p id="announcement-hint" className="muted-text">
            အသုံးပြုသူ၏ ပင်မစာမျက်နှာတွင် စာတန်းပြေးဖြင့် ပြပါမည်။ မပြလိုပါက စာအားလုံးဖျက်ပြီး သိမ်းပါ။
          </p>
          {error && <ErrorNotice message={error} />}
          {saved && <p className="notice notice-success" role="status">ကြေညာချက် သိမ်းပြီးပါပြီ။</p>}
          <button className="button button-primary button-full" type="submit" disabled={pending}>
            {pending ? "သိမ်းနေသည်…" : "ကြေညာချက် သိမ်းမည်"}
          </button>
        </form>
      )}
    </section>
  );
}
