import { useEffect, useState } from 'react';
import Pagination from '../components/common/Pagination';
import MarketplaceListingDetailsModal from '../components/marketplace/MarketplaceListingDetailsModal';
import { extractApiError } from '../services/authService';
import {
  fetchAdminMarketplaceListingById,
  fetchMarketplaceReports,
  reviewMarketplaceReport,
} from '../services/marketplaceManagementService';

function ReportHeader({ title, queue, onChange }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-semibold text-slate-900">{title}</h2>
      <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
        {['open', 'approved', 'dismissed'].map(key => (
          <button key={key} type="button" aria-pressed={queue === key}
            className={`rounded-md px-3 py-2 text-sm font-medium capitalize ${queue === key ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'}`}
            onClick={() => onChange(key)}>
            {key}
          </button>
        ))}
      </div>
    </div>
  );
}

function RentalReports() {
  const [queue, setQueue] = useState('open');

  return (
    <section className="space-y-4" aria-label="Rental reports">
      <ReportHeader title="Rental reports" queue={queue} onChange={setQueue} />
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-slate-50 text-xs uppercase">
            <tr>{['Rental listing', 'Reason and note', 'Reported by', 'Submitted', 'Action'].map(label =>
              <th key={label} className="p-4">{label}</th>)}</tr>
          </thead>
          <tbody>
            <tr className="border-t border-slate-100">
              <td colSpan={5} className="p-8 text-center" aria-live="polite">
                {queue === 'open' ? 'Open' : queue === 'approved' ? 'Approved' : 'Dismissed'} rental reports will appear here once reporting is connected.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function ReportsPage() {
  return (
    <div className="space-y-10">
      <MarketplaceReports />
      <RentalReports />
    </div>
  );
}

function MarketplaceReports() {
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
    <section className="space-y-4">
      <ReportHeader title="Marketplace reports" queue={queue} onChange={key => {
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
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-xs uppercase">
              <tr>{['Product', 'Reason and note', 'Reported by', 'Submitted', 'Action'].map(label =>
                <th key={label} className="p-4">{label}</th>)}</tr>
            </thead>
            <tbody>
              {result.reports.map(report => (
                <tr key={report.id} className="border-t border-slate-100">
                  <td className="p-4">
                    <p className="font-medium text-slate-900">{report.product?.title || 'Deleted product'}</p>
                    <p className="mt-1 text-xs">{report.product?.provider.displayName}</p>
                  </td>
                  <td className="max-w-xs p-4">
                    <p className="font-medium capitalize text-slate-900">{report.reasonType.toLowerCase()}</p>
                    <p className="mt-1 whitespace-pre-wrap break-words">{report.description || 'No note provided'}</p>
                  </td>
                  <td className="p-4">{report.reporter.email}</td>
                  <td className="p-4">{new Date(report.createdAt).toLocaleString()}</td>
                  <td className="p-4">
                    {report.product ? <button type="button" disabled={busy} onClick={() => inspect(report)}
                      className="rounded-lg border border-blue-200 px-3 py-2 font-medium text-blue-600 hover:bg-blue-50 disabled:opacity-50">
                      {queue === 'open' ? 'Review' : 'View'}
                    </button> : 'Unavailable'}
                  </td>
                </tr>
              ))}
              {!result.total && <tr><td colSpan={5} className="p-8 text-center">No {queue} marketplace reports.</td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination page={result.page} totalPages={result.totalPages} total={result.total}
          limit={result.limit} onPageChange={setPage} />
      </>}
      {detail && <MarketplaceListingDetailsModal {...detail} busy={busy}
        onClose={() => setDetail(null)} onDecision={decide} />}
    </section>
  );
}
