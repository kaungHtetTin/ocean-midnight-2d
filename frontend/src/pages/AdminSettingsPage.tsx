import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, errorMessage } from "../lib/api";
import { useSession } from "../components/Session";
import { Icon } from "../components/Icon";
import { ErrorNotice } from "../components/States";
import { appRole } from "../lib/config";
import { AdminAnnouncement } from "../components/AdminAnnouncement";

export function AdminSettingsPage() {
  const session = useSession();
  const navigate = useNavigate();
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, setPending] = useState(false);
  async function save(event: FormEvent) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (password !== confirm) {
      setError("စကားဝှက်အသစ် နှစ်ခု မတူပါ။");
      return;
    }
    setPending(true);
    try {
      await api.post("admin/password", {
        currentPassword: current,
        newPassword: password,
      });
      setCurrent("");
      setPassword("");
      setConfirm("");
      setSuccess("စကားဝှက် ပြောင်းပြီးပါပြီ။");
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setPending(false);
    }
  }
  async function logout() {
    setPending(true);
    setError("");
    try {
      await session.logout();
      navigate("/admin/login", { replace: true });
    } catch (reason) {
      setError(errorMessage(reason));
      setPending(false);
    }
  }
  return (
    <>
      <div className="admin-profile">
        <span className="soft-icon">
          <Icon name="shield" size={30} />
        </span>
        <div>
          <h2>{session.admin?.username}</h2>
          <p>စီမံခန့်ခွဲသူ အကောင့်</p>
        </div>
        <span className="admin-pill">ADMIN</span>
      </div>
      <AdminAnnouncement />
      <div className="section-heading">
        <h2>
          <Icon name="lock" size={18} />
          စကားဝှက် ပြောင်းရန်
        </h2>
      </div>
      <form className="form password-form" onSubmit={save}>
        <label htmlFor="current-password">လက်ရှိ စကားဝှက်</label>
        <input
          id="current-password"
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={(event) => setCurrent(event.target.value)}
          required
          maxLength={72}
        />
        <label htmlFor="new-password">စကားဝှက်အသစ်</label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          minLength={12}
          maxLength={72}
          placeholder="အနည်းဆုံး ၁၂ လုံး"
        />
        <label htmlFor="confirm-password">စကားဝှက်အသစ် ထပ်ထည့်ပါ</label>
        <input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          required
          minLength={12}
          maxLength={72}
        />
        {error && <ErrorNotice message={error} />}
        {success && (
          <div className="notice notice-success" role="status">
            <Icon name="check" />
            {success}
          </div>
        )}
        <button
          className="button button-primary button-full"
          disabled={pending}
          type="submit"
        >
          <Icon name="lock" size={18} />
          {pending ? "သိမ်းနေသည်…" : "စကားဝှက် ပြောင်းမည်"}
        </button>
      </form>
      <div className="settings-list admin-settings-links">
        {appRole !== "admin" && (
          <Link to="/">
            <Icon name="eye" />
            <span>User app ကြည့်ရန်</span>
            <Icon name="next" size={17} />
          </Link>
        )}
        <button
          className="logout-row"
          disabled={pending}
          onClick={() => void logout()}
        >
          <Icon name="logout" />
          <span>Logout</span>
        </button>
      </div>
    </>
  );
}
