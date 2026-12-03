import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const base = document.querySelector('meta[name="app-base"]')?.content || '/';
const href = (path = '') => base + path;
const page = location.pathname.slice(base.length).replace(/\/$/, '');
const selectedDate = new URLSearchParams(location.search).get('date') || '';
const dateQuery = (date) => date ? '?date=' + encodeURIComponent(date) : '';
const yangonDate = () => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Yangon', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(new Date());

async function api(path, { method = 'GET', body, token, signal } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers['X-CSRF-Token'] = token;
  const response = await fetch(href('api/' + path), {
    method, headers, body: JSON.stringify(body), signal, cache: 'no-store',
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.message || 'Unable to load data. Please try again.');
  return data;
}

function useApi(path, poll = false, revision = 0) {
  const [value, setValue] = useState({ data: null, error: '' });
  useEffect(() => {
    const controller = new AbortController();
    let timer;
    setValue({ data: null, error: '' });
    async function refresh() {
      let seconds = 10;
      try {
        const data = await api(path, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setValue({ data, error: '' });
        seconds = Math.max(3, data.pollSeconds || 10);
      } catch (error) {
        if (controller.signal.aborted) return;
        setValue(previous => ({ ...previous, error: error.message }));
      }
      if (poll) timer = setTimeout(refresh, seconds * 1000);
    }
    refresh();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [path, poll, revision]);
  return value;
}

function Status({ error, loading }) {
  if (error) return <p className="error" role="alert">{error}</p>;
  return loading ? <p role="status" className="muted">Loading…</p> : null;
}

function ResultList({ results }) {
  if (!results.length) return <p className="muted">No results have been published.</p>;
  return <ul className="results">{results.map(result => <li key={result.id}>
    <a href={href('results/' + result.id)}>
      <span>{result.time}{result.label && ' · ' + result.label}</span>
      <strong>{result.number}</strong>
    </a>
  </li>)}</ul>;
}

function Home() {
  const { data, error } = useApi('results' + dateQuery(selectedDate), !selectedDate);
  const announcement = useApi('announcement', true).data;
  return <>
    <section className="hero">
      <div className="hero-copy">
        <p className="eyebrow">MYANMAR 2D</p>
        <h1>{selectedDate ? 'Draw results' : 'Today’s results'}</h1>
        <p className="muted">{data?.date || selectedDate || yangonDate()} · Yangon time</p>
        {data?.next && <p className="next">Next scheduled draw <strong>{data.next.time}</strong></p>}
      </div>
      <div className="draw" aria-label={data?.latest ? 'Latest result ' + data.latest.number : 'Awaiting result'}>
        <span>{data?.latest?.number ?? '—'}</span>
        <small>{data?.latest ? 'LATEST RESULT · ' + data.latest.time : 'AWAITING RESULT'}</small>
      </div>
    </section>
    {announcement?.message && <aside className="panel announcement"><strong>Announcement</strong><p>{announcement.message}</p></aside>}
    <section className="panel">
      <div className="section-head"><h2>Draw schedule</h2><a href={href('calendar')}>View calendar →</a></div>
      <Status error={error} loading={!data} />
      {data && (data.schedules.length ? <div className="schedule">{data.schedules.map(schedule => {
        const result = data.results.find(item => item.scheduleId === schedule.id && item.time === schedule.time);
        return <article key={schedule.id + '-' + schedule.time}>
          <time>{schedule.time}</time>
          <strong>{result ? <a href={href('results/' + result.id)}>{result.number}</a> : '—'}</strong>
          <small>{schedule.label || (result ? 'Published' : 'Awaiting result')}</small>
        </article>;
      })}</div> : <ResultList results={data.results} />)}
    </section>
  </>;
}

function Calendar() {
  const [month, setMonth] = useState(yangonDate().slice(0, 7));
  const { data, error } = useApi('calendar?month=' + encodeURIComponent(month));
  const [year, monthNumber] = month.split('-').map(Number);
  const first = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();
  const count = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const days = new Map(data?.days.map(day => [day.date, day.count]));
  return <section className="panel">
    <div className="section-head"><h1>Results calendar</h1><label>Month <input type="month" min="2000-01" max="2099-12" value={month} onChange={event => event.target.value && setMonth(event.target.value)} /></label></div>
    <Status error={error} loading={!data} />
    <div className="calendar">
      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => <b key={day}>{day}</b>)}
      {Array.from({ length: first }, (_, index) => <span key={'blank' + index} />)}
      {Array.from({ length: count }, (_, index) => {
        const date = month + '-' + String(index + 1).padStart(2, '0');
        return <a key={date} className={days.has(date) ? 'published' : ''} href={href(dateQuery(date))} aria-label={date + ', ' + (days.get(date) || 0) + ' published results'}>
          {index + 1}{days.has(date) && <small>{days.get(date)}</small>}
        </a>;
      })}
    </div>
  </section>;
}

function History() {
  const [days, setDays] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [pending, setPending] = useState(true);
  const [error, setError] = useState('');
  async function load(before, signal) {
    setPending(true);
    setError('');
    try {
      const data = await api('history' + (before ? '?before=' + encodeURIComponent(before) : ''), { signal });
      if (signal?.aborted) return;
      setDays(previous => before ? [...previous, ...data.days] : data.days);
      setCursor(data.nextCursor);
    } catch (failure) {
      if (!signal?.aborted) setError(failure.message);
    } finally {
      if (!signal?.aborted) setPending(false);
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    load(null, controller.signal);
    return () => controller.abort();
  }, []);
  return <section className="panel">
    <h1>Results history</h1>
    <Status error={error} loading={pending} />
    {!pending && !error && !days.length && <p className="muted">No results have been published.</p>}
    {days.map(day => <section className="history-day" key={day.date}><h2>{day.date}</h2><ResultList results={day.results} /></section>)}
    {(cursor || error) && <button disabled={pending} onClick={() => load(cursor)}>{error ? 'Retry' : 'Load earlier results'}</button>}
  </section>;
}

function ResultDetail() {
  const id = page.split('/')[1];
  const { data, error } = useApi('results/' + encodeURIComponent(id));
  return <section className="panel">
    <h1>Draw result</h1><Status error={error} loading={!data} />
    {data && <><div className="detail-number">{data.result.number}</div><p>{data.result.date} · {data.result.time} Yangon time</p>
      {data.result.label && <p>{data.result.label}</p>}<a href={href(dateQuery(data.result.date))}>View all draws for this date →</a></>}
  </section>;
}

function Preferences() {
  const [large, setLarge] = useState(() => localStorage.getItem('ocean-large-text') === 'true');
  function update(event) {
    setLarge(event.target.checked);
    localStorage.setItem('ocean-large-text', String(event.target.checked));
    document.documentElement.classList.toggle('large-text', event.target.checked);
  }
  return <section className="panel"><h1>Display settings</h1><label><input type="checkbox" checked={large} onChange={update} /> Larger text</label></section>;
}

function App() {
  const admin = page === 'admin' || page.startsWith('admin/');
  const nav = [['', 'Results'], ['calendar', 'Calendar'], ['history', 'History'], ['settings', 'Settings']];
  return <><header><div className="header-inner">
    <a className="brand" href={href()}><span aria-hidden="true">◒</span> Ocean Midnight <b>2D</b></a>
    <nav aria-label="Main navigation">{nav.map(([url, label]) => <a key={url} aria-current={page === url ? 'page' : undefined} href={href(url)}>{label}</a>)}</nav>
  </div></header><main>
    {admin ? <Admin /> : page === 'calendar' ? <Calendar /> : page === 'history' ? <History /> :
      page === 'settings' ? <Preferences /> : page.startsWith('results/') ? <ResultDetail /> : <Home />}
  </main><footer><span>Ocean Midnight 2D</span><a href={href('admin')}>Admin</a></footer></>;
}

function ActionForm({ onSave, children, label = 'Save', className, onDelete }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  async function run(action) {
    setBusy(true);
    setMessage('');
    setFailed(false);
    try {
      await action();
      setMessage('Saved.');
    } catch (error) {
      setMessage(error.message);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    run(() => onSave(new FormData(form), form));
  }
  return <form className={className} onSubmit={submit}>
    <fieldset disabled={busy}>{children}<div className="actions">
      <button>{busy ? 'Working…' : label}</button>
      {onDelete && <button type="button" className="secondary" onClick={() => {
        if (window.confirm('Delete this entry?')) run(onDelete);
      }}>Delete</button>}
    </div></fieldset>
    {message && <p className={failed ? 'error' : 'muted'} role={failed ? 'alert' : 'status'}>{message}</p>}
  </form>;
}

function Admin() {
  const [session, setSession] = useState(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api('session', { signal: controller.signal }).then(setSession).catch(failure => {
      if (!controller.signal.aborted) setError(failure.message);
    });
    return () => controller.abort();
  }, []);
  if (!session) return <section className="panel"><h1>Administration</h1><Status error={error} loading /></section>;
  if (!session.admin) return <section className="panel login">
    <h1>Admin sign in</h1>
    <ActionForm label="Sign in" onSave={async form => {
      const auth = await api('admin/login', { method: 'POST', body: Object.fromEntries(form), token: session.csrfToken });
      setSession({ ...session, ...auth });
      if (page === 'admin/login') location.replace(href('admin'));
    }}>
      <label>Username<input name="username" autoComplete="username" required /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
    </ActionForm>
  </section>;
  async function mutate(path, method, body) {
    const data = await api('admin/' + path, { method, body, token: session.csrfToken });
    if (data.csrfToken) setSession(previous => ({ ...previous, csrfToken: data.csrfToken }));
    setRevision(previous => previous + 1);
    return data;
  }
  return <section className="panel">
    <div className="section-head"><h1>Administration</h1><button className="secondary" onClick={async () => {
      try {
        await mutate('logout', 'POST', {});
        location.replace(href('admin/login'));
      } catch (failure) { setError(failure.message); }
    }}>Sign out</button></div>
    <Status error={error} />
    <nav className="subnav" aria-label="Admin navigation">
      <a href={href('admin')}>Results</a><a href={href('admin/schedules')}>Schedules</a><a href={href('admin/settings')}>Settings</a>
    </nav>
    {page === 'admin/schedules' ? <AdminSchedules mutate={mutate} revision={revision} /> :
      page === 'admin/settings' ? <AdminSettings mutate={mutate} /> :
      <AdminResults mutate={mutate} revision={revision} today={session.today} />}
  </section>;
}

function AdminResults({ mutate, revision, today }) {
  const [date, setDate] = useState(today);
  const { data, error } = useApi('admin/results' + dateQuery(date), false, revision);
  const schedules = useApi('admin/schedules', false, revision);
  const available = schedules.data?.schedules.filter(schedule => schedule.active) || [];
  return <>
    <label>Draw date<input type="date" value={date} min="2000-01-01" max="2100-12-31" onChange={event => event.target.value && setDate(event.target.value)} /></label>
    <Status error={error || schedules.error} loading={!data || !schedules.data} />
    <h2>Enter a result</h2>
    {available.length ? <ActionForm label="Save result" onSave={async (form, element) => {
      await mutate('results', 'POST', { date, scheduleId: form.get('scheduleId'), number: form.get('number') });
      element.reset();
    }}>
      <label>Draw<select name="scheduleId" required>{available.map(schedule => <option key={schedule.id} value={schedule.id}>{schedule.time} {schedule.label}</option>)}</select></label>
      <NumberInput />
    </ActionForm> : <p className="muted">An active schedule is required to enter a result.</p>}
    <h2>Saved results</h2>
    {data && !data.results.length && <p className="muted">No results for this date.</p>}
    {data?.results.map(result => <ActionForm className="entry" key={result.id}
      onSave={form => mutate('results/' + result.id, 'PUT', { number: form.get('number') })}
      onDelete={() => mutate('results/' + result.id, 'DELETE')}>
      <h3>{result.time} {result.label}</h3><NumberInput value={result.number} />
    </ActionForm>)}
  </>;
}

function NumberInput({ value }) {
  return <label>Two-digit result<input name="number" inputMode="numeric" pattern="[0-9]{2}" maxLength={2} defaultValue={value} required /></label>;
}

function AdminSchedules({ mutate, revision }) {
  const { data, error } = useApi('admin/schedules', false, revision);
  function fields(schedule = {}) {
    return <><label>Draw time<input name="time" type="time" defaultValue={schedule.time} required /></label>
      <label>Label<input name="label" defaultValue={schedule.label} maxLength={80} /></label>
      <label><input name="active" type="checkbox" defaultChecked={schedule.active ?? true} /> Active</label></>;
  }
  function values(form) {
    return { time: form.get('time'), label: form.get('label'), active: form.has('active') };
  }
  return <>
    <h2>Add a schedule</h2>
    <ActionForm label="Add schedule" onSave={async (form, element) => {
      await mutate('schedules', 'POST', values(form));
      element.reset();
    }}>{fields()}</ActionForm>
    <h2>Schedules</h2>
    <Status error={error} loading={!data} />
    {data?.schedules.map(schedule => <ActionForm key={schedule.id} className="entry"
      onSave={form => mutate('schedules/' + schedule.id, 'PUT', values(form))}
      onDelete={() => mutate('schedules/' + schedule.id, 'DELETE')}>{fields(schedule)}</ActionForm>)}
  </>;
}

function AdminSettings({ mutate }) {
  const { data, error } = useApi('announcement');
  return <>
    <h2>Public announcement</h2>
    <Status error={error} loading={!data} />
    {data && <ActionForm onSave={form => mutate('announcement', 'PUT', { message: form.get('message') })}>
      <label>Message<textarea name="message" defaultValue={data.message} maxLength={1000} rows={4} /></label>
    </ActionForm>}
    <h2>Change password</h2>
    <ActionForm label="Change password" onSave={async (form, element) => {
      await mutate('password', 'POST', Object.fromEntries(form));
      element.reset();
    }}>
      <label>Current password<input name="currentPassword" type="password" autoComplete="current-password" required /></label>
      <label>New password<input name="newPassword" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></label>
    </ActionForm>
  </>;
}

document.documentElement.classList.toggle('large-text', localStorage.getItem('ocean-large-text') === 'true');
createRoot(document.getElementById('root')).render(<App />);
