import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import RentalReportDetailsModal from '../components/reports/RentalReportDetailsModal';
import { fetchRentalReports } from '../services/rentalReportsService';
import { FilterPill, ManagementTable } from '../components/common/ManagementUI';
import Pagination from '../components/common/Pagination';
import MarketplaceListingDetailsModal from '../components/marketplace/MarketplaceListingDetailsModal';
import { extractApiError } from '../services/authService';
import {
  fetchAdminMarketplaceListingById,
  fetchMarketplaceReports,
  reviewMarketplaceReport,
} from '../services/marketplaceManagementService';

const queues = { open: 'Open', approved: 'Approved', dismissed: 'Dismissed' };

const reportTypes = { marketplace: 'Marketplace Reports', rental: 'Rental Listing Reports', chat: 'Rental Chat Reports' };

function ReportHeader({ type, onTypeChange, queue, onChange }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div role="group" aria-label="Report type" className="flex flex-wrap items-center gap-2">
        {Object.entries(reportTypes).map(([key, label]) => (
          <FilterPill key={key} selected={type === key} onClick={() => onTypeChange(key)}>
            {label}
          </FilterPill>
        ))}
      </div>
      <div role="group" aria-label="Report status" className="flex flex-wrap items-center gap-2">
        {Object.entries(queues).map(([key, label]) => (
          <FilterPill key={key} selected={queue === key} onClick={() => onChange(key)}>
            {key === 'approved' && type === 'chat' ? 'Resolved' : label}
          </FilterPill>
        ))}
      </div>
    </div>
  );
}

function ReportTable({ subject, children }) {
  return (
    <ManagementTable headings={<>
      {['Report ID', subject, 'Reason and note', 'Reported by', 'Submitted'].map(label => (
        <th key={label} className="whitespace-nowrap px-4 py-3.5">{label}</th>
      ))}
      <th className="px-5 py-3.5 text-right">Actions</th>
    </>}>
      {children}
    </ManagementTable>
  );
}

function RentalReports({ type, onTypeChange }) {
  const [queue, setQueue] = useState('open');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [detailId, setDetailId] = useState(null);
  const [feedback, setFeedback] = useState('');
  const isChat = type === 'chat';

  useEffect(() => {
    let current = 0;
    const load = async () => {
      const request = ++current;
      try {
        const data = await fetchRentalReports(isChat ? 'chat' : 'listing', queue, page);
        if (request !== current) return;
        setResult(data);
        setPage(data.page);
        setError('');
      } catch (err) {
        if (request === current) setError(extractApiError(err, 'Unable to load rental reports.'));
      }
    };
    load();
    const timer = window.setInterval(load, 30000);
    window.addEventListener('focus', load);
    window.addEventListener('unimart-reports-updated', load);
    return () => {
      current++;
      window.clearInterval(timer);
      window.removeEventListener('focus', load);
      window.removeEventListener('unimart-reports-updated', load);
    };
  }, [isChat, queue, page, revision]);

  const refresh = () => { setError(''); setRevision(value => value + 1); };
  const selectQueue = key => {
    if (key === queue) return;
    setQueue(key);
    setPage(1);
    setResult(null);
    setError('');
    setFeedback('');
  };
  const reviewed = (decision, listing) => {
    setDetailId(null);
    setFeedback(decision === 'dismiss' ? 'Report dismissed.' : listing ? 'Report approved. Any existing listing was deactivated.' : 'Chat report resolved.');
    setResult(null);
    refresh();
  };

  return (
    <section className="space-y-4" aria-label={isChat ? 'Rental chat reports' : 'Rental listing reports'}>
      <ReportHeader type={type} onTypeChange={onTypeChange} queue={queue} onChange={selectQueue} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">{isChat ? 'Review reports about participants in rental booking conversations.' : 'Review reports submitted against rental listings.'}</p>
        <button type="button" onClick={refresh} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>
      {feedback && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{feedback}</p>}
      {error && <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}
        <button type="button" className="ml-3 underline" onClick={refresh}>Retry</button></div>}
      {!result && !error && <p role="status" className="text-sm text-slate-500">Loading reports…</p>}
      {result && <>
        <ReportTable subject={isChat ? 'Reported participant' : 'Rental listing'}>
          {result.reports.map(report => (
            <tr key={report.id} className="transition-colors hover:bg-slate-50/70">
              <td className="whitespace-nowrap px-4 py-3.5 tabular-nums text-slate-600">#{report.id}</td>
              <td className="px-4 py-3.5">
                <p className="font-medium text-slate-900">{isChat ? report.reportedUser?.userProfile?.fullName || report.reportedUser?.email || 'Unavailable user' : report.listing?.title || 'Deleted rental listing'}</p>
                <p className="mt-1 text-xs text-slate-500">{isChat ? report.chatReference ? `Booking #${report.chatReference.bookingId} · Chat #${report.chatReference.conversationId}` : 'Conversation unavailable' : report.listing?.provider?.displayName || `Listing #${report.entityId}`}</p>
              </td>
              <td className="max-w-xs px-4 py-3.5">
                <p className="font-medium capitalize text-slate-900">{report.reasonType.toLowerCase()}</p>
                <p className="mt-1 line-clamp-3 whitespace-pre-wrap break-words text-slate-500">{report.description || 'No note provided'}</p>
              </td>
              <td className="px-4 py-3.5 break-all">{report.reporter?.email || 'Unavailable'}</td>
              <td className="px-4 py-3.5">{new Date(report.createdAt).toLocaleString('en-LK', { timeZone: 'Asia/Colombo' })}</td>
              <td className="whitespace-nowrap px-5 py-3.5 text-right">
                <button type="button" onClick={() => setDetailId(report.id)}
                  className="font-medium text-[#2563EB] hover:underline">{queue === 'open' ? 'Review' : 'View'}</button>
              </td>
            </tr>
          ))}
          {!result.total && <tr><td colSpan={6} className="px-6 py-12 text-center text-slate-500">No {queue === 'approved' && isChat ? 'resolved' : queue} {isChat ? 'rental chat' : 'rental listing'} reports.</td></tr>}
        </ReportTable>
        <Pagination page={result.page} totalPages={result.totalPages} total={result.total}
          limit={result.limit} onPageChange={value => { setResult(null); setPage(value); }} />
      </>}
      {detailId !== null && <RentalReportDetailsModal key={detailId} reportId={detailId}
        onClose={() => setDetailId(null)} onReviewed={reviewed} />}
    </section>
  );
}

export default function ReportsPage() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('type');
  const type = Object.hasOwn(reportTypes, requested) ? requested : 'marketplace';
  const changeType = value => setParams(value === 'marketplace' ? {} : { type: value });
  return type === 'marketplace'
    ? <MarketplaceReports onTypeChange={changeType} />
    : <RentalReports key={type} type={type} onTypeChange={changeType} />;
}

function MarketplaceReports({ onTypeChange }) {
  const [queue, setQueue] = useState('open');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [detail, setDetail] = useState(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    let current = 0;
    const load = async () => {
      const request = ++current;
      try {
        const data = await fetchMarketplaceReports(queue, page);
        if (request !== current) return;
        setResult(data);
        setPage(data.page);
        setError('');
      } catch (err) {
        if (request === current) setError(extractApiError(err, 'Unable to load reports.'));
      }
    };
    load();
    const timer = window.setInterval(load, 30000);
    window.addEventListener('focus', load);
    return () => {
      current++;
      window.clearInterval(timer);
      window.removeEventListener('focus', load);
    };
  }, [page, queue, revision]);

  async function inspect(report) {
    setBusy(true);
    setFeedback('');
    try {
      const listing = await fetchAdminMarketplaceListingById(report.entityId);
      setDetail({ listing: { ...listing, reports: listing.reports.filter(r => r.id === report.id) } });
    } catch (err) {
      setDetail({ error: extractApiError(err, 'Could not load the product.') });
    } finally {
      setBusy(false);
    }
  }

  async function decide(reportId, decision) {
    setBusy(true);
    try {
      await reviewMarketplaceReport(detail.listing.id, reportId, decision);
      setDetail(null);
      setFeedback(decision === 'approve' ? 'Report approved. Product moved to Reported.' : 'Report dismissed.');
      setResult(null);
      setRevision(value => value + 1);
    } catch (err) {
      setDetail({ error: extractApiError(err, 'Could not review this report.') });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4" aria-label="Marketplace reports">
      <ReportHeader type="marketplace" onTypeChange={onTypeChange} queue={queue} onChange={key => {
        setQueue(key);
        setPage(1);
        setResult(null);
        setFeedback('');
        setRevision(value => value + 1);
      }} />
      {feedback && <p role="status" className="text-sm text-emerald-700">{feedback}</p>}
      {error && <p role="alert" className="text-sm text-red-600">{error}
        <button className="ml-3 underline" onClick={() => setRevision(value => value + 1)}>Retry</button>
      </p>}
      {!result && !error && <p role="status">Loading reports…</p>}
      {result && <>
        <ReportTable subject="Product">
          {result.reports.map(report => (
            <tr key={report.id} className="transition-colors hover:bg-slate-50/70">
              <td className="whitespace-nowrap px-4 py-3.5 tabular-nums text-slate-600">#{report.id}</td>
              <td className="px-4 py-3.5">
                <p className="font-medium text-slate-900">{report.product?.title || 'Deleted product'}</p>
                <p className="mt-1 text-xs text-slate-500">{report.product?.provider.displayName}</p>
              </td>
              <td className="max-w-xs px-4 py-3.5">
                <p className="font-medium capitalize text-slate-900">{report.reasonType.toLowerCase()}</p>
                <p className="mt-1 whitespace-pre-wrap break-words text-slate-500">{report.description || 'No note provided'}</p>
              </td>
              <td className="px-4 py-3.5">{report.reporter.email}</td>
              <td className="px-4 py-3.5">{new Date(report.createdAt).toLocaleString()}</td>
              <td className="whitespace-nowrap px-5 py-3.5 text-right">
                {report.product ? <button type="button" disabled={busy} onClick={() => inspect(report)}
                  className="text-[13px] font-medium text-[#2563EB] hover:text-blue-700 disabled:opacity-50">
                  {queue === 'open' ? 'Review' : 'View'}
                </button> : 'Unavailable'}
              </td>
            </tr>
          ))}
          {!result.total && <tr><td colSpan={6} className="px-6 py-12 text-center text-slate-500">No {queue} marketplace reports.</td></tr>}
        </ReportTable>
        <Pagination page={result.page} totalPages={result.totalPages} total={result.total}
          limit={result.limit} onPageChange={setPage} />
      </>}
      {detail && <MarketplaceListingDetailsModal {...detail} busy={busy}
        onClose={() => setDetail(null)} onDecision={decide} />}
    </section>
  );
}
