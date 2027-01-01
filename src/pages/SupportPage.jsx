import { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Send, X } from 'lucide-react';
import api from '../services/api';

const labels = { OPEN: 'Open', IN_PROGRESS: 'In Progress', RESOLVED: 'Resolved' };
const tones = {
  OPEN: 'bg-amber-100 text-amber-800',
  IN_PROGRESS: 'bg-blue-100 text-blue-700',
  RESOLVED: 'bg-emerald-100 text-emerald-800',
};
const name = (user) => user.userProfile?.fullName || user.email;
const time = (date) => new Date(date).toLocaleString();
const pill = 'px-4 py-2 text-sm rounded-full border inline-flex gap-2 items-center';
function Status({ value }) {
  return (
    <span className={'text-xs whitespace-nowrap font-medium rounded-lg px-2 py-1 ' + tones[value]}>
      {labels[value]}
    </span>
  );
}

function Thread({ id, close, onChange }) {
  const [ticket, setTicket] = useState(null),
    [draft, setDraft] = useState(''),
    [busy, setBusy] = useState(false);
  const [error, setError] = useState(''),
    [revision, reload] = useState(0),
    [sendError, setSendError] = useState('');
  const list = useRef(null),
    loaded = useRef(false);
  useEffect(() => {
    let active = true,
      pending = false;
    async function load() {
      if (pending) return;
      pending = true;
      try {
        const { data } = await api.get('/support/' + id + (loaded.current ? '' : '?image=true'));
        if (!active) return;
        loaded.current = true;
        setTicket((prev) => ({ ...data, image: data.image || prev?.image }));
        setError('');
        if (data.adminUnread) {
          await api.post('/support/' + id + '/read', { updatedAt: data.updatedAt });
          if (active) {
            onChange((n) => n + 1);
            window.dispatchEvent(new Event('support-read'));
          }
        }
      } catch (e) {
        if (active) setError(e.response?.data?.message || 'Unable to load conversation.');
      } finally {
        pending = false;
      }
    }
    load();
    const interval = setInterval(load, 5000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [id, revision, onChange]);
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [ticket?.messages.length]);
  async function update(status) {
    if (busy || (!status && !draft.trim())) return;
    setBusy(true);
    setSendError('');
    try {
      if (status) await api.patch('/support/' + id, { status });
      else {
        await api.post('/support/' + id + '/messages', { body: draft.trim() });
        setDraft('');
      }
      onChange((n) => n + 1);
      reload((n) => n + 1);
    } catch (e) {
      setSendError(e.response?.data?.message || 'Could not save. Try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Support conversation"
        className="bg-white rounded-2xl shadow-xl w-full max-w-2xl h-[85dvh] flex flex-col overflow-hidden"
      >
        <header className="flex gap-3 items-center border-b border-slate-200 p-5">
          <h2 className="flex-1 font-semibold break-words min-w-0">
            #{id} {ticket?.subject}
          </h2>
          {ticket && (
            <select
              aria-label="Request status"
              className="p-2 border border-slate-200 rounded-lg"
              disabled={busy}
              value={ticket.status}
              onChange={(e) => update(e.target.value)}
            >
              {Object.entries(labels).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          )}
          <button aria-label="Close" onClick={close}>
            <X size={20} />
          </button>
        </header>
        {error && <p className="p-4 text-red-600">{error}</p>}
        {!ticket && !error && <p className="p-6">Loading conversation...</p>}
        {ticket && (
          <>
            <details className="px-5 py-3 text-sm border-b border-slate-200">
              <summary className="cursor-pointer text-blue-600">
                {name(ticket.user)} ? {ticket.category} ? View profile
              </summary>
              <p className="mt-2">
                Account #{ticket.user.id} ? {ticket.user.role} ? {ticket.user.email}
              </p>
            </details>
            <div ref={list} className="flex-1 min-h-0 overflow-y-auto bg-slate-50 p-5 space-y-4">
              {ticket.messages.map((m, i) => (
                <div
                  key={m.id}
                  className={
                    'rounded-2xl p-3 w-fit max-w-[85%] ' +
                    (m.fromAdmin ? 'ml-auto bg-blue-600 text-white' : 'border border-slate-200 bg-white')
                  }
                >
                  <p className="font-semibold text-xs mb-1">
                    {m.fromAdmin ? 'UniMart Support' : name(ticket.user)}
                  </p>
                  {!i && ticket.image && (
                    <details>
                      <summary className="cursor-pointer text-blue-600 text-sm">View screenshot</summary>
                      <img src={ticket.image} alt="Attached screenshot" className="max-w-full my-2" />
                    </details>
                  )}
                  <p className="whitespace-pre-wrap break-words">{m.body}</p>
                  <p className="opacity-80 text-xs mt-2">{time(m.createdAt)}</p>
                </div>
              ))}
            </div>
            {sendError && <p className="p-2 text-red-600">{sendError}</p>}
            {ticket.status === 'RESOLVED' ? (
              <button className="p-5 text-blue-600" disabled={busy} onClick={() => update('OPEN')}>
                Reopen request
              </button>
            ) : (
              <form
                className="flex items-center gap-3 p-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  update();
                }}
              >
                <textarea
                  className="border border-slate-200 rounded-lg p-3 flex-1"
                  placeholder="Reply as UniMart Support"
                  maxLength={2000}
                  value={draft}
                  disabled={busy}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <button
                  disabled={busy || !draft.trim()}
                  className="bg-blue-600 text-white disabled:opacity-50 px-4 py-3 flex gap-2 rounded-lg"
                >
                  <Send size={18} />
                  Reply
                </button>
              </form>
            )}
          </>
        )}
      </section>
    </div>
  );
}

export default function SupportPage() {
  const [params, setParams] = useSearchParams();
  const id = params.get('ticket');
  const [tickets, setTickets] = useState(null),
    [tab, setTab] = useState('OPEN'),
    [error, setError] = useState(false);
  const [revision, reload] = useState(0);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { data } = await api.get('/support');
        if (active) {
          setTickets(data);
          setError(false);
        }
      } catch {
        if (active) setError(true);
      }
    }
    load();
    const timer = setInterval(load, 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [revision]);
  const rows = tickets?.filter((t) => t.status === tab);
  return (
    <>
      <div className="flex flex-wrap gap-2 mb-5">
        {Object.entries(labels).map(([value, label]) => (
          <button
            key={value}
            onClick={() => setTab(value)}
            className={
              pill +
              (tab === value ? ' bg-blue-600 text-white border-blue-600' : ' bg-white border-slate-200')
            }
          >
            {tab === value && <Check size={16} />}
            {label} {tickets && '(' + tickets.filter((t) => t.status === value).length + ')'}
          </button>
        ))}
      </div>
      {error && (
        <button className="text-red-600 p-3" onClick={() => reload((n) => n + 1)}>
          Unable to load requests. Retry
        </button>
      )}
      <div className="border border-slate-200 rounded-2xl bg-white overflow-auto shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="text-slate-500 text-xs uppercase bg-slate-100">
            <tr>
              {[
                'Ticket ID',
                'User',
                'Category',
                'Subject / Last message',
                'Updated',
                'Status',
                'Action',
              ].map((h) => (
                <th className="p-4" key={h}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows?.map((t) => (
              <tr
                key={t.id}
                className={'border-t border-slate-100 ' + (t.unread ? 'bg-blue-50 font-semibold' : '')}
              >
                <td className="p-4">
                  #{t.id} {t.unread && <span className="text-blue-600">New</span>}
                </td>
                <td className="p-4">{name(t.user)}</td>
                <td className="p-4">{t.category}</td>
                <td className="p-4 max-w-xs truncate">
                  {t.subject}
                  <p className="text-slate-500 truncate font-normal">{t.last?.body}</p>
                </td>
                <td className="p-4">{time(t.updatedAt)}</td>
                <td className="p-4">
                  <Status value={t.status} />
                </td>
                <td className="p-4">
                  <button
                    className="px-3 py-2 border border-blue-200 text-blue-600 rounded-lg"
                    onClick={() => setParams({ ticket: t.id })}
                  >
                    {tab === 'RESOLVED' ? 'View' : 'Reply'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!error && !rows?.length && (
          <p className="text-center p-8 text-slate-500">
            {tickets ? 'No requests in this section.' : 'Loading requests...'}
          </p>
        )}
      </div>
      {id && /^[1-9]\d*$/.test(id) && (
        <Thread key={id} id={id} close={() => setParams({})} onChange={reload} />
      )}
    </>
  );
}
