import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Brand, Mascot } from "../components/Brand";
import { Icon } from "../components/Icon";
import { useSession } from "../components/Session";
import { ErrorNotice, Loading } from "../components/States";
import { errorMessage } from "../lib/api";
import { appRole } from "../lib/config";

export function AdminLoginPage() {
  const session = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const from =
    typeof location.state?.from === "string" &&
    location.state.from.startsWith("/admin")
      ? location.state.from
      : "/admin";
  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      await session.login(username.trim(), password);
      navigate(from, { replace: true });
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setPending(false);
    }
  }
  if (session.loading) return <Loading />;
  if (session.admin) return <Navigate to={from} replace />;
  return (
    <div className="login-content">
      <div className="login-brand">
        <Mascot />
        <Brand compact />
      </div>
      <div className="login-heading">
        <span className="soft-icon">
          <Icon name="shield" size={24} />
        </span>
        <h2>စီမံခန့်ခွဲသူ ဝင်ရောက်ရန်</h2>
        <p>သင့် admin အကောင့်ဖြင့် ဝင်ရောက်ပါ</p>
      </div>
      <form className="form" onSubmit={submit}>
        <label htmlFor="username">
          <Icon name="user" size={17} />
          အကောင့်အမည်
        </label>
        <input
          id="username"
          name="username"
          autoComplete="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          required
          maxLength={80}
        />
        <label htmlFor="password">
          <Icon name="lock" size={17} />
          စကားဝှက်
        </label>
        <div className="password-field">
          <input
            id="password"
            name="password"
            autoComplete="current-password"
            type={visible ? "text" : "password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            maxLength={72}
            placeholder="သင့်စကားဝှက် ထည့်ပါ"
          />
          <button
            className="icon-button"
            type="button"
            aria-label={visible ? "စကားဝှက် ဖျောက်ရန်" : "စကားဝှက် ကြည့်ရန်"}
            onClick={() => setVisible(!visible)}
          >
            <Icon name="eye" />
          </button>
        </div>
        {error && <ErrorNotice message={error} />}
        <button
          className="button button-primary button-full"
          type="submit"
          disabled={pending}
        >
          <Icon name="lock" size={18} />
          {pending ? "ဝင်ရောက်နေသည်…" : "ဝင်ရောက်မည်"}
        </button>
      </form>
      {appRole !== "admin" && (
        <Link className="login-public-link" to="/">
          <Icon name="back" size={17} />
          ထွက်ဂဏန်းများ ကြည့်ရန်
        </Link>
      )}
    </div>
  );
}
