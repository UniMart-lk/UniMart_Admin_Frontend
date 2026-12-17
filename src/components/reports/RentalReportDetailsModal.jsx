import { useEffect, useId, useRef, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { extractApiError } from '../../services/authService';
import { decideRentalReport, fetchRentalReport } from '../../services/rentalReportsService';

const openStatuses = ['PENDING', 'UNDER_REVIEW'];
const formatDate = value => value ? new Date(value).toLocaleString('en-LK', { timeZone: 'Asia/Colombo' }) : '—';
const personName = person => person?.userProfile?.fullName || person?.email || 'Unavailable';

function Field({ label, children }) {
  return <div className="min-w-0"><dt className="text-xs font-medium text-slate-500">{label}</dt>
    <dd className="mt-1 break-words text-sm font-medium text-slate-800">{children || '—'}</dd></div>;
}

function Person({ label, person }) {
  return <div className="rounded-lg border border-slate-200 bg-white p-3">
    <p className="text-xs font-medium text-slate-500">{label}</p>
    <p className="mt-1 break-words text-sm font-semibold">{personName(person)}</p>
    {person && <p className="break-all text-xs text-slate-500">{person.email} · User #{person.id}</p>}
  </div>;
}

function ChatEvidence({ report, evidence }) {
  if (!evidence) return <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
    The referenced conversation or booking is no longer available or could not be verified.
  </p>;
  const { booking, messages, conversationId, hasOlderMessages } = evidence;
  return <div className="space-y-3">
    <h3 className="font-semibold text-slate-900">Related booking</h3>
    <dl className="grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-3">
      <Field label="Booking">{booking.bookingNumber}</Field>
      <Field label="Rental listing">{booking.rentalListing?.title}</Field>
      <Field label="Status">{booking.status}</Field>
      <Field label="Rental start">{formatDate(booking.startDate)}</Field>
      <Field label="Rental end">{formatDate(booking.endDate)}</Field>
      <Field label="Conversation">#{conversationId}</Field>
    </dl>
    <h3 className="font-semibold text-slate-900">Reported chat evidence</h3>
    <p className="text-xs text-slate-500">Read-only messages sent before the report was submitted (latest 100). All dates use Sri Lanka time.</p>
    {hasOlderMessages && <p className="text-xs text-amber-700">Older messages are not included in this preview.</p>}
    <div className="max-h-72 space-y-2 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-3">
      {messages.length === 0 && <p className="text-sm text-slate-500">No messages were recorded before submission.</p>}
      {messages.map(message => {
        const reporter = message.senderId === report.reporterId;
        const sender = reporter ? personName(report.reporter) : message.senderId === report.reportedUserId ? personName(report.reportedUser) : 'Unknown participant';
        return <div key={message.id} className={`flex ${reporter ? 'justify-end' : 'justify-start'}`}>
          <div className={`max-w-[90%] rounded-lg px-3 py-2 sm:max-w-[75%] ${reporter ? 'bg-blue-100' : 'border border-slate-200 bg-white'}`}>
            <p className="break-words text-xs font-semibold text-slate-700">{sender}</p>
            <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-900">{message.messageContent}</p>
            <p className="mt-1 text-[10px] text-slate-500">{formatDate(message.createdAt)}</p>
          </div>
        </div>;
      })}
    </div>
  </div>;
}

export default function RentalReportDetailsModal({ reportId, onClose, onReviewed }) {
  const ref = useRef(null);
  const titleId = useId();
  const [detail, setDetail] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [revision, setRevision] = useState(0);
  const [decision, setDecision] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchRentalReport(reportId, { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setDetail(data); })
      .catch(error => { if (!controller.signal.aborted) setLoadError(extractApiError(error, 'Could not load report.')); });
    return () => controller.abort();
  }, [reportId, revision]);

  const report = detail?.report;
  const canReview = report && openStatuses.includes(report.status);
  const isListing = report?.type === 'listing';
  const reload = () => {
    setDetail(null);
    setLoadError('');
    setSaveError('');
    setDecision('');
    setRevision(value => value + 1);
  };
  async function save(event) {
    event.preventDefault();
    if (busy || !canReview || !decision) return;
    setBusy(true);
    setSaveError('');
    try {
      await decideRentalReport(report.id, decision, note);
      onReviewed(decision, isListing);
    } catch (error) {
      setSaveError(extractApiError(error, 'Could not save report decision.'));
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog ref={ref} aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-2xl open:flex open:flex-col border border-slate-200 bg-white text-slate-900 shadow-xl backdrop:bg-slate-900/45">
      <div className="shrink-0 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4">
        <div><h2 id={titleId} className="font-bold">Report #{reportId}</h2>
          {report && <p className="mt-1 text-xs text-slate-500">{isListing ? 'Rental listing' : 'Rental chat'} · {report.status.replaceAll('_', ' ')}</p>}</div>
        <button type="button" aria-label="Close report" disabled={busy} onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"><X className="h-5 w-5" /></button>
      </div>
      {!detail && !loadError && <p role="status" className="flex items-center gap-2 p-5 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading report…</p>}
      {loadError && <div className="p-5"><p role="alert" className="text-sm text-red-700">{loadError}</p>
        <button type="button" onClick={reload} className="mt-3 text-sm font-medium text-blue-700 underline">Retry</button></div>}
      {report && <form onSubmit={save} className="min-h-0 flex flex-col">
        <div className="min-h-0 space-y-5 overflow-y-auto p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Person label="Reported by" person={report.reporter} />
            <Person label="Reported user" person={report.reportedUser} />
          </div>
          <div className="rounded-lg border border-slate-200 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold">{report.reasonType.replaceAll('_', ' ')}</p>
              <p className="text-xs text-slate-500">{formatDate(report.createdAt)}</p>
            </div>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-700">{report.description || 'No note provided.'}</p>
          </div>
          {isListing ? <div className="space-y-2">
            <h3 className="font-semibold">Reported listing</h3>
            {detail.listing ? <div className="rounded-lg border border-slate-200 p-3">
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Field label="Listing">{detail.listing.title}</Field>
                <Field label="Listing ID">#{detail.listing.id}</Field>
                <Field label="Provider">{detail.listing.provider?.displayName}</Field>
                <Field label="Listing status">{detail.listing.status}</Field>
                <Field label="Rental price">LKR {Number(detail.listing.rentalPrice).toLocaleString('en-LK')} / {detail.listing.rentalPeriod.toLowerCase()}</Field>
              </dl>
              <p className="mt-3 whitespace-pre-wrap break-words text-sm text-slate-600">{detail.listing.description}</p>
            </div> : <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">This listing is no longer available. You can still close the report.</p>}
          </div> : <ChatEvidence report={report} evidence={detail.evidence} />}
          {canReview ? <fieldset disabled={busy} className="space-y-3 border-t border-slate-200 pt-4">
            <legend className="pr-2 text-sm font-semibold">Moderation decision</legend>
            {[
              ['approve', isListing ? 'Approve report and deactivate listing' : 'Resolve report', isListing ? 'The listing will be deactivated if it still exists.' : 'Records that the report has been addressed. It does not automatically suspend the user.'],
              ['dismiss', 'Dismiss report', 'Close the report without changing the listing or account.'],
            ].map(([value, label, description]) => <label key={value} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${decision === value ? 'border-blue-400 bg-blue-50' : 'border-slate-200'}`}>
              <input type="radio" name="decision" value={value} checked={decision === value} onChange={() => setDecision(value)} required className="mt-1 accent-blue-600" />
              <span><span className="block text-sm font-semibold">{label}</span><span className="mt-1 block text-xs text-slate-600">{description}</span></span>
            </label>)}
            <label className="block text-xs font-semibold text-slate-700" htmlFor="rental-report-note">Admin notes (optional)</label>
            <textarea id="rental-report-note" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              rows={3} maxLength={1000} value={note} onChange={event => setNote(event.target.value)} placeholder="Record the reason for this decision…" />
            <p className="text-right text-xs text-slate-500">{note.length}/1000</p>
          </fieldset> : <dl className="grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2">
            <Field label="Reviewed at">{formatDate(report.resolvedAt)}</Field>
            <Field label="Resolved by">{report.resolvedByAdminId ? `Admin #${report.resolvedByAdminId}` : '—'}</Field>
            <Field label="Admin notes">{report.adminNotes || 'No notes recorded.'}</Field>
          </dl>}
          {saveError && <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{saveError}
            <button type="button" onClick={reload} className="ml-2 underline">Reload report</button></div>}
        </div>
        <div className="shrink-0 flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button type="button" disabled={busy} onClick={onClose} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50">Close</button>
          {canReview && <button type="submit" disabled={busy || !decision}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}{busy ? 'Saving…' : 'Confirm decision'}
          </button>}
        </div>
      </form>}
    </dialog>
  );
}
