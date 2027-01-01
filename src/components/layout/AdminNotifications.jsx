import { useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const destinations = {
  ADMIN_USER: '/users',
  ADMIN_PROVIDER: '/providers',
  ADMIN_RENTAL: '/rental-listings',
  ADMIN_PRODUCT: '/marketplace-listings',
  ADMIN_PRODUCT_REVIEW: '/reviews',
  ADMIN_RENTAL_REVIEW: '/reviews',
  ADMIN_PRODUCT_REPORT: '/reports',
  ADMIN_RENTAL_REPORT: '/rental-listings',
  ADMIN_CHAT_REPORT: '/users',
};

export default function AdminNotifications() {
  const navigate = useNavigate();
  const container = useRef(null);
  const trigger = useRef(null);
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (saving) return;
    const controller = new AbortController();
    let loading = false;
    async function refresh() {
      if (document.hidden || loading) return;
      loading = true;
      try {
        const { data } = await api.get('/admin/notifications', {
          params: { countOnly: !open }, signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setUnread(data.unread);
        if (open) setItems(data.items);
        setError('');
      } catch {
        if (!controller.signal.aborted) setError('Could not load notifications.');
      } finally {
        loading = false;
      }
    }
    refresh();
    const timer = window.setInterval(refresh, 15000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [open, saving, revision]);

  useEffect(() => {
    if (!open) return;
    function dismiss(event) {
      if (event.type === 'keydown') {
        if (event.key !== 'Escape') return;
        trigger.current?.focus();
      } else if (container.current?.contains(event.target)) return;
      setOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', dismiss);
    };
  }, [open]);

  async function markRead(item) {
    if (saving) return;
    setSaving(true);
    try {
      if (!item) {
        await api.patch('/admin/notifications/read-all');
        setUnread(0);
        setItems(rows => rows?.map(row => ({ ...row, isRead: true })) ?? null);
      } else {
        if (!item.isRead) {
          await api.patch('/notifications/' + item.id + '/read');
          setUnread(count => Math.max(0, count - 1));
        }
        setOpen(false);
        setItems(null);
        navigate(item.referenceType === 'ADMIN_SUPPORT' ? '/support?ticket=' + item.referenceId : destinations[item.referenceType] || '/', { state: { notification: item.referenceType } });
      }
    } catch {
      setError('Could not mark notifications as read.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div ref={container} className="relative">
      <button ref={trigger} type="button" aria-expanded={open}
        aria-label={unread + ' unread notifications'}
        onClick={() => setOpen(value => !value)}
        className="relative p-2 rounded-full hover:bg-slate-100 cursor-pointer">
        <Bell className="w-[18px] h-[18px] fill-slate-900 text-slate-900" />
        {unread > 0 && (
          <span className="absolute top-0.5 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#EF4444] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>
      {open && (
        <section aria-label="Notifications" className="absolute -right-10 sm:right-0 top-full mt-2 z-50 w-[min(23rem,90vw)] rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
            <h2 className="font-semibold text-slate-900">Notifications ({unread})</h2>
            <button type="button" disabled={saving || !unread} onClick={() => markRead()}
              className="text-sm font-medium text-blue-600 disabled:text-slate-400">Mark all as read</button>
          </div>
          {error && <div role="alert" className="p-3 text-sm text-red-600">{error}
            <button className="ml-2 text-blue-600" onClick={() => setRevision(n => n + 1)}>Retry</button>
          </div>}
          <div className="max-h-[65vh] overflow-y-auto divide-y divide-slate-100">
            {!error && !items?.length && <p className="p-6 text-center text-sm text-slate-500">
              {items ? 'No notifications yet.' : 'Loading notifications...'}
            </p>}
            {items?.map(item => (
              <button key={item.id} type="button" disabled={saving} onClick={() => markRead(item)}
                className={'block w-full text-left px-4 py-3 hover:bg-slate-100 ' + (item.isRead ? '' : 'bg-blue-50')}>
                <span className="block text-sm font-semibold text-slate-900">
                  {!item.isRead && <span className="inline-block h-2 w-2 mr-2 rounded-full bg-blue-600" aria-label="Unread" />}
                  {item.title}
                </span>
                <span className="block text-sm text-slate-600 break-words">{item.content}</span>
                <time className="text-xs text-slate-500" dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
