import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { ManagementDialog } from '../common/ManagementUI';
import Pagination from '../common/Pagination';
import api from '../../services/api';
import { Panel } from './Charts';

const titles = { accounts: 'Registered users', rentals: 'Active rental listings', bookings: 'Rental bookings', reports: 'Pending reports', rentalReports: 'Pending rental reports' };
const dateTime = date => new Date(date).toLocaleString('en-GB', {
  timeZone: 'Asia/Colombo', dateStyle: 'medium', timeStyle: 'short',
});

export function DashboardDetails({ kind, close }) {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api.get('/admin/analytics/dashboard/' + kind, { params: { page } })
      .then(res => { if (active) setResult(res.data.data); })
      .catch(() => { if (active) setError('Could not load these records.'); });
    return () => { active = false; };
  }, [kind, page]);
  return (
    <ManagementDialog title={titles[kind]} onClose={close} onSubmit={close} confirm="Done" error={error}>
      {!error && !result && <p>Loading…</p>}
      {result && <>
        <div className="divide-y divide-slate-100 text-sm">
          {result.rows.map(row => (
            <div key={row.id} className="py-2">
              <p className="break-words font-medium">#{row.id} · {row.userProfile?.fullName || row.providerProfile?.displayName || row.role || row.title || row.rentalListing?.title ||
                row.entityType.replaceAll('_', ' ') + ' #' + row.entityId}</p>
              <p className="text-xs text-slate-500">{row.role || row.provider?.displayName || row.bookingNumber || row.reasonType} · {row.status.replaceAll('_', ' ')} · {dateTime(row.createdAt)}</p>
              {row.entityType === 'MARKETPLACE_LISTING' &&
                <Link className="text-xs font-medium text-blue-600" to="/reports">Review marketplace reports →</Link>}
            </div>
          ))}
          {!result.rows.length && <p>No matching records.</p>}
        </div>
        {kind === 'accounts' && <div className="flex gap-4 text-sm font-medium text-blue-600">
          <Link to="/users">Manage users</Link><Link to="/providers">Manage providers</Link>
        </div>}
        {result.total > result.limit &&
          <Pagination page={page} total={result.total} totalPages={Math.ceil(result.total / result.limit)}
            limit={result.limit} onPageChange={p => { setResult(null); setPage(p); }} />}
      </>}
    </ManagementDialog>
  );
}

export function ProviderTable({ rows, attention = false }) {
  const [all, setAll] = useState(false);
  return (
    <Panel title={attention ? 'Providers requiring attention' : 'Top performing providers'}
      subtitle={attention
        ? 'Open reports and suspended products are current. Also includes 3+ cancellations or ratings below 3 from 3+ reviews in the period. Cancellations can come from either party.'
        : 'Ranked by products sold and completed bookings in the period. Ratings use published reviews posted in the period.'}
      controls={rows.length > 5 && <button className="text-sm text-blue-600" onClick={() => setAll(!all)}>{all ? 'Show less' : 'View all'}</button>}>
      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap text-left text-[13px]">
          <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
            <tr>{['Provider', ...(attention ? ['Open reports', 'Suspended', 'Cancelled'] : ['Sold', 'Completed', 'Total']), 'Rating', ''].map(label =>
              <th className="px-3 py-3" key={label}>{label}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.slice(0, all ? rows.length : 5).map(p => (
              <tr key={p.id}>
                <td className="px-3 py-3 font-medium">{p.name} <span className="text-xs text-slate-400">#{p.id}</span></td>
                {(attention ? [p.reports, p.suspended, p.cancelled] : [p.sold, p.completed, p.transactions]).map((n, i) =>
                  <td key={i} className="px-3 py-3 tabular-nums">{n}</td>)}
                <td className="px-3 py-3">{p.reviews ? p.rating.toFixed(1) + ' / 5 (' + p.reviews + ')' : '—'}</td>
                <td className="px-3 py-3 text-right"><Link className="font-medium text-blue-600" to={'/providers?id=' + p.id}>View provider</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="py-6 text-center text-sm text-slate-500">{attention ? 'No providers meet these criteria.' : 'No sales or completed bookings in this period.'}</p>}
      </div>
    </Panel>
  );
}

export function Activity({ rows, open }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <Panel title="Recent activity" subtitle="Latest 50 recorded events in this period · Sri Lanka time"
      controls={rows.length > 6 && <button onClick={() => setExpanded(!expanded)} className="text-sm font-medium text-blue-600">{expanded ? 'Show less' : 'View all'}</button>}>
      <div className="divide-y divide-slate-100">
        {rows.slice(0, expanded ? 50 : 6).map((r, index) => (
          <button key={index} onClick={() => open(r.path)}
            className="grid w-full items-center gap-1 rounded-lg p-3 text-left text-[13px] hover:bg-slate-50 sm:grid-cols-[1fr_2fr_auto_auto] sm:gap-5">
            <span className="font-medium">{r.event}</span>
            <span className="truncate text-slate-600">{r.detail}</span>
            <time className="text-xs text-slate-500">{dateTime(r.date)}</time>
            <ArrowUpRight className="hidden text-blue-600 sm:block" size={15} />
          </button>
        ))}
        {!rows.length && <p className="text-sm text-slate-500">No activity in this period.</p>}
      </div>
    </Panel>
  );
}
