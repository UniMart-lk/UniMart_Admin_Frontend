import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Archive, ArrowUpRight, CalendarDays, Car, CheckCircle2, Flag, RefreshCw, Star, Store, Users } from 'lucide-react';
import { Activity, DashboardDetails, ProviderTable } from '../components/dashboard/DashboardTables';
import { Panel, Trend, Distribution } from '../components/dashboard/Charts';
import api from '../services/api';
import { extractApiError } from '../services/authService';

const control = 'h-9 rounded-lg border px-3 py-2 text-[13px] font-medium';
const select = control + ' border-slate-200 bg-white text-slate-700 focus:outline-blue-600';
const presets = { 1: 'Today', 7: 'Last 7 days', 30: 'Last 30 days', 90: 'Last 90 days', year: 'This year', custom: 'Custom dates' };
const dateKey = d => d.toISOString().slice(0, 10);
function period(key) {
  const today = new Date(Date.now() + 330 * 60000);
  const end = dateKey(today);
  const start = key === 'year' ? end.slice(0, 4) + '-01-01' : dateKey(new Date(+today - (Number(key) - 1) * 86400000));
  return { start, end };
}

const currency = n => 'LKR ' + n.toLocaleString('en-US', { maximumFractionDigits: 2 });
const categories = { marketplace: 'Active products', rentals: 'Active rentals', sold: 'Products sold', booked: 'Rental bookings' };
const productLabels = { AVAILABLE: 'Active', SOLD: 'Sold', DEACTIVATED: 'Suspended', PENDING_REVIEW: 'Pending edits', REPORTED: 'Reported' };
const bookingLabels = { PENDING: 'Pending', ACCEPTED: 'Accepted', COMPLETED: 'Completed', REJECTED: 'Rejected', CANCELLED: 'Cancelled' };
const distribution = (labels, counts) => Object.entries(labels).map(([id, label]) => ({ id, label, count: counts[id] || 0 }));
const rate = (value, total) => total ? Math.round(100 * (value || 0) / total) + '%' : '—';
const tones = ['bg-blue-50 text-blue-600','bg-emerald-50 text-emerald-600','bg-amber-50 text-amber-600','bg-violet-50 text-violet-600',
  'bg-teal-50 text-teal-600','bg-sky-50 text-sky-600','bg-red-50 text-red-500','bg-orange-50 text-orange-600'];

function Overview({ data, open }) {
  const [category, setCategory] = useState('marketplace');
  const { current: c, series, queues, histogram, bookingPeriod } = data;
  const count = key => series.reduce((n, row) => n + row[key], 0);
  const reviews = histogram.reduce((n, v) => n + v, 0);
  const newCount = key => count(key).toLocaleString() + ' new in period';
  const cards = [
    [Users, 'Total users', c.users, count('users') + ' new · includes providers', 'accounts'],
    [Store, 'Verified providers', c.verified, count('verified') + ' verified in period', '/providers'],
    [Archive, 'Active marketplace listings', c.marketplace.AVAILABLE || 0, newCount('products'), '/marketplace-listings?status=AVAILABLE'],
    [Car, 'Active rental listings', c.rental.ACTIVE || 0, newCount('rentals'), 'rentals'],
    [CheckCircle2, 'Products sold', c.marketplace.SOLD || 0, count('sold') + ' sold in period', '/marketplace-listings?status=SOLD'],
    [CalendarDays, 'Rental bookings', c.bookings, (c.booking.PENDING || 0) + ' pending · ' + (c.booking.ACCEPTED || 0) + ' accepted', 'bookings'],
    [Flag, 'Pending reports', c.reports, queues[1][1] + ' marketplace · ' + queues[2][1] + ' rental' + queues.slice(4).map(([label, total]) => ' · ' + total + (label === 'Rental chat reports' ? ' chat' : ' other')).join(''), 'reports'],
    [Star, 'Average rating', c.mean == null ? '—' : c.mean.toFixed(2) + ' / 5', c.reviews + ' published reviews', '/reviews'],
  ];
  const values = [
    ['Sold product value', data.salesValue, count('sold')],
    ['Completed booking value', data.bookingValue, count('completed')],
  ];
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([Icon, label, value, note, path], i) => (
          <button key={label} type="button" onClick={() => open(path)}
            className="group rounded-xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:border-blue-300 hover:shadow-md">
            <div className="flex items-center gap-3">
              <span className={'rounded-xl p-2.5 ' + tones[i]}><Icon size={19} /></span>
              <strong className="text-2xl tracking-tight tabular-nums">{value.toLocaleString()}</strong>
              <ArrowUpRight size={16} className="ml-auto text-slate-400 group-hover:text-blue-600" />
            </div>
            <p className="mt-3 text-sm font-semibold">{label}</p>
            <p className="mt-1 text-xs text-slate-500">{note}</p>
          </button>
        ))}
      </div>

      <Panel title="Requires attention" subtitle="Current queues · Age is measured from registration or report submission.">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {queues.map(([label, total, older, path]) => (
            <button key={label} onClick={() => open(path)}
              className={'rounded-lg border p-3 text-left transition hover:border-blue-400 ' + (total ? 'border-amber-200 bg-amber-50/50' : 'border-slate-100 bg-slate-50')}>
              <div className="flex items-center justify-between gap-2 text-[13px] font-medium">
                {label}<b className="text-lg">{total}</b>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className={older ? 'text-red-600' : 'text-slate-500'}>
                  {older ? older + ' over 48 hours' : !total ? 'All clear' : 'Awaiting review'}
                </span>
                <span className="font-medium text-blue-600">View →</span>
              </div>
            </button>
          ))}
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="User and provider growth" subtitle="New accounts, provider registrations and verifications in the selected period">
          <Trend series={series} labels={{ users: 'Users', providers: 'Providers', verified: 'Verified' }} />
        </Panel>
        <Panel title="Marketplace and rental activity" subtitle="Completed bookings are grouped by booking creation date.">
          <Trend series={series} bars labels={{ products: 'New products', sold: 'Sold', rentals: 'New rentals', completed: 'Completed bookings' }} />
        </Panel>
        <Panel title="Marketplace listing status" subtitle="Current inventory · Select a status to inspect listings">
          <Distribution rows={distribution(productLabels, c.marketplace)}
            onSelect={r => open('/marketplace-listings?status=' + r.id)} />
        </Panel>
        <Panel title="Rental booking outcomes" subtitle={'Created in period · ' + rate(bookingPeriod.COMPLETED, count('bookings')) + ' completed · ' + rate(bookingPeriod.CANCELLED, count('bookings')) + ' cancelled'}>
          <Distribution rows={distribution(bookingLabels, bookingPeriod)} />
        </Panel>
        <Panel title="Listings by category" subtitle={['sold', 'booked'].includes(category) ? 'Selected period' : 'Currently active'}
          controls={<select aria-label="Category metric" className={select} value={category} onChange={e => setCategory(e.target.value)}>
            {Object.entries(categories).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>}>
          <Distribution rows={data.categories[category]} />
        </Panel>
        <Panel title="Customer satisfaction" subtitle={reviews
          ? (histogram.reduce((n, v, i) => n + v * (i + 1), 0) / reviews).toFixed(2) + ' / 5 · ' + reviews + ' published reviews in period'
          : 'No published reviews in this period'}>
          {[5, 4, 3, 2, 1].map(n => (
            <div key={n} className="flex items-center gap-3 py-1.5 text-xs tabular-nums">
              <span className="inline-flex w-8 items-center gap-1">{n}<Star className="fill-amber-400 text-amber-400" size={13} /></span>
              <div className="h-2 flex-1 rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-blue-600" style={{ width: histogram[n - 1] * 100 / (reviews || 1) + '%' }} />
              </div>
              <span className="w-9 text-right">{histogram[n - 1]}</span>
              <span className="w-10 text-right text-slate-500">{rate(histogram[n - 1], reviews)}</span>
            </div>
          ))}
        </Panel>
      </div>
      <Panel title="Estimated transaction values" subtitle="Selected period · Based on advertised product prices and completed booking totals. Actual payments may differ.">
        <div className="grid gap-3 sm:grid-cols-2">
          {values.map(([label, amount, n]) => (
            <div className="rounded-lg bg-slate-50 p-4" key={label}>
              <p className="text-xs font-medium text-slate-600">{label}</p>
              <p className="my-1 text-xl font-semibold">{currency(amount)}</p>
              <p className="text-xs text-slate-500">Average · {n ? currency(amount / n) : '—'}</p>
            </div>
          ))}
        </div>
      </Panel>
      <ProviderTable rows={data.top} />
      <ProviderTable rows={data.attention} attention />
      <Activity rows={data.activity} open={open} />
    </>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [preset, setPreset] = useState('30');
  const [range, setRange] = useState(() => period('30'));
  const [draft, setDraft] = useState(range);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState(null);
  const [refreshing, setRefreshing] = useState(true);
  const today = period('1').end;

  useEffect(() => {
    let version = 0;
    async function load() {
      const request = ++version;
      setRefreshing(true);
      try {
        const params = preset === 'custom' ? range : period(preset);
        const response = await api.get('/admin/analytics/dashboard', { params });
        if (request !== version) return;
        setResult(response.data.data);
        setError('');
      } catch (err) {
        if (request === version) setError(extractApiError(err, 'Could not load the dashboard.'));
      } finally {
        if (request === version) setRefreshing(false);
      }
    }
    const onFocus = () => { if (!document.hidden) load(); };
    load();
    const timer = setInterval(onFocus, 120000);
    window.addEventListener('focus', onFocus);
    return () => {
      version++;
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [range, preset]);

  function open(path) {
    if (path === 'rentalReports') navigate('/reports?type=rental');
    else if (path.startsWith('/')) navigate(path);
    else setDetail(path);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-slate-900">Current overview</h2>
          <p className="mt-1 text-xs text-slate-500">
            {result && 'Updated ' + new Date(result.now).toLocaleTimeString('en-GB', { timeZone: 'Asia/Colombo', timeStyle: 'short' }) + ' · '}
            Sri Lanka time · Excludes admin accounts
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select className={select} aria-label="Activity period" value={preset} onChange={e => {
            const key = e.target.value;
            setPreset(key);
            if (key !== 'custom') {
              setResult(null);
              setRange(period(key));
              setDraft(period(key));
            }
          }}>
            {Object.entries(presets).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
          {preset === 'custom' && (
            <form className="flex flex-wrap gap-2" onSubmit={e => {
              e.preventDefault();
              setResult(null);
              setRange({ ...draft });
            }}>
              {['start', 'end'].map(key => (
                <input type="date" required aria-label={key + ' date'} key={key} className={select}
                  min={key === 'end' ? draft.start : undefined} max={today}
                  value={draft[key]} onChange={e => setDraft({ ...draft, [key]: e.target.value })} />
              ))}
              <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white">Apply</button>
            </form>
          )}
          <button type="button" aria-label="Refresh dashboard" className={select} disabled={refreshing}
            onClick={() => setRange({ ...range })}>
            <RefreshCw size={17} className={refreshing ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error} {result && 'Showing the last successful refresh.'}</p>}
      {!result && !error && <p role="status" className="text-sm text-slate-500">Loading dashboard…</p>}
      {result && <>
        <p className="text-[13px] text-slate-600">Activity period · {result.start} to {result.end}. Current totals and open queues stay live.</p>
        <Overview data={result} open={open} />
      </>}
      {detail && <DashboardDetails kind={detail} close={() => setDetail(null)} />}
    </div>
  );
}
