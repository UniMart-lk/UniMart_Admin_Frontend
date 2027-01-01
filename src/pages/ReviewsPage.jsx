import { useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { FilterPill, ManagementDialog, ManagementTable } from '../components/common/ManagementUI';
import Pagination from '../components/common/Pagination';
import api from '../services/api';
import { extractApiError } from '../services/authService';

const types = { MARKETPLACE: 'Marketplace Reviews', RENTAL: 'Rental Reviews' };
const statuses = {
  PUBLISHED: ['Published', 'bg-emerald-500 text-white'],
  HIDDEN: ['Hidden', 'bg-amber-100 text-amber-900'],
  REMOVED: ['Removed by author', 'bg-slate-100 text-slate-600'],
};
const decisions = {
  hide: ['Hide', 'This review will disappear from public pages and no longer count toward the provider rating. You can publish it again.','Review hidden.'],
  publish: ['Publish again', 'This review will be public again and count toward the provider rating.', 'Review published.'],
  delete: ['Delete permanently', 'This permanently deletes the rating and comment. This cannot be undone. An eligible buyer may submit a new review for this purchase.', 'Review permanently deleted.'],
};
const selectStyle = 'h-9 max-w-full rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-700 focus:outline-blue-600';
const initial = { type: 'MARKETPLACE', listingId: '', rating: '', status: '', page: 1 };

function Rating({ value }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={value + ' out of 5 stars'} role="img">
      {[1, 2, 3, 4, 5].map(n => (
        <Star key={n} size={14} className={n <= value ? 'fill-amber-400 text-amber-400' : 'text-slate-300'} />
      ))}
    </span>
  );
}

export default function ReviewsPage() {
  const { state } = useLocation();
  const [filters, setFilters] = useState(() => state?.notification === 'ADMIN_RENTAL_REVIEW'
    ? { ...initial, type: 'RENTAL' } : initial);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [dialog, setDialog] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const marketplace = filters.type === 'MARKETPLACE';
  const subject = marketplace ? 'Product' : 'Rental listing';
  const current = result?.filters === filters ? result : null;
  const listings = result?.filters.type === filters.type ? result.listings : [];
  const titles = new Map(listings.map(item => [item.id, item.title]));
  const itemName = id => (titles.get(id) || 'Deleted listing') + ' #' + id;

  useEffect(() => {
    let active = true;
    api.get('/admin/reviews', { params: filters }).then(response => {
      if (active) setResult({ ...response.data.data, filters });
    }).catch(err => {
      if (active) setError(extractApiError(err, 'Could not load reviews.'));
    });
    return () => { active = false; };
  }, [filters]);

  function change(values) {
    setFilters({ ...filters, page: 1, ...values });
    setError('');
    setFeedback('');
  }

  async function confirm() {
    const { review, action } = dialog;
    setSaving(true);
    setSaveError('');
    try {
      const url = '/admin/reviews/' + review.id;
      const updatedAt = review.updatedAt;
      if (action === 'delete') await api.delete(url, { data: { updatedAt } });
      else await api.patch(url, { action, updatedAt });
      setDialog(null);
      setFeedback(decisions[action][2]);
      const lastForItem = action === 'delete' && filters.listingId && current.total === 1 &&
        !filters.rating && !filters.status;
      setFilters({ ...filters, page: current.page, listingId: lastForItem ? '' : filters.listingId });
    } catch (err) {
      setSaveError(extractApiError(err, 'Unable to update this review.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Review type" className="flex flex-wrap gap-2">
          {Object.entries(types).map(([type, label]) => (
            <FilterPill key={type} selected={filters.type === type} onClick={() => change({ ...initial, type })}>
              {label}
            </FilterPill>
          ))}
        </div>
        <div className="flex min-w-0 flex-wrap gap-2">
          <select className={selectStyle + ' sm:max-w-64'} aria-label={subject} value={filters.listingId}
            onChange={e => change({ listingId: e.target.value })}>
            <option value="">All {marketplace ? 'products' : 'rental listings'}</option>
            {filters.listingId && !titles.has(Number(filters.listingId)) &&
              <option value={filters.listingId}>#{filters.listingId}</option>}
            {listings.map(item => <option key={item.id} value={item.id}>{itemName(item.id)}</option>)}
          </select>
          <select className={selectStyle} aria-label="Rating" value={filters.rating}
            onChange={e => change({ rating: e.target.value })}>
            <option value="">All ratings</option>
            {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} {n === 1 ? 'star' : 'stars'}</option>)}
          </select>
          <select className={selectStyle} aria-label="Review status" value={filters.status}
            onChange={e => change({ status: e.target.value })}>
            <option value="">All statuses</option>
            {Object.entries(statuses).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
          </select>
          <button className="px-2 text-sm font-medium text-blue-600" onClick={() => change({ ...initial, type: filters.type })}>
            Reset
          </button>
        </div>
      </div>
      {feedback && <p role="status" className="text-sm text-emerald-700">{feedback}</p>}
      {error ? <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}
        <button className="ml-3 underline" onClick={() => change(filters)}>Retry</button>
      </p> : !current ? <p role="status">Loading reviews…</p> : (
        <>
          <ManagementTable headings={<>
            {['Review ID', subject, 'Reviewer', 'Rating and comment', 'Submitted', 'Status'].map(label =>
              <th key={label} className="whitespace-nowrap px-4 py-3.5">{label}</th>)}
            <th className="px-5 py-3.5 text-right">Actions</th>
          </>}>
            {current.reviews.map(review => {
              const [label, color] = statuses[review.status];
              const actions = review.status === 'REMOVED' ? ['delete']
                : [review.status === 'PUBLISHED' ? 'hide' : 'publish', 'delete'];
              return (
                <tr key={review.id} className="transition-colors hover:bg-slate-50/70">
                  <td className="px-4 py-3.5 tabular-nums text-slate-600">#{review.id}</td>
                  <td className="min-w-36 max-w-56 break-words px-4 py-3.5 font-medium">
                    {itemName(review.rentalListingId ?? review.transactionId)}
                    <p className="mt-1 text-xs font-normal text-slate-500">{review.provider.displayName}</p>
                  </td>
                  <td className="max-w-48 break-words px-4 py-3.5">
                    {review.user.userProfile?.fullName || review.user.email}
                    {review.user.userProfile?.fullName && <p className="mt-1 text-xs text-slate-500">{review.user.email}</p>}
                  </td>
                  <td className="min-w-44 max-w-xs px-4 py-3.5">
                    <Rating value={review.rating} />
                    <p className="mt-1 whitespace-pre-wrap break-words text-slate-600">{review.comment || 'No written comment'}</p>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">{new Date(review.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3.5"><span className={'inline-flex rounded-md px-2.5 py-1 text-[11px] font-semibold ' + color}>{label}</span></td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-4 whitespace-nowrap">
                      {actions.map(action => (
                        <button key={action} type="button" onClick={() => { setSaveError(''); setDialog({ review, action }); }}
                          className={action === 'delete'
                            ? 'h-8 rounded-lg border border-red-300 bg-white px-3 text-[12.5px] font-medium text-red-500 hover:bg-red-50'
                            : 'font-medium text-blue-600 hover:text-blue-700'}>
                          {action === 'delete' ? 'Delete' : decisions[action][0]}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              );
            })}
            {!current.total && <tr><td colSpan={7} className="px-6 py-12 text-center text-slate-500">No matching reviews.</td></tr>}
          </ManagementTable>
          <Pagination page={current.page} limit={current.limit} total={current.total} totalPages={current.totalPages}
            onPageChange={page => change({ page })} />
        </>
      )}
      {dialog && (
        <ManagementDialog title={decisions[dialog.action][0] + '?'} description={decisions[dialog.action][1]}
          confirm={decisions[dialog.action][0]} warning={dialog.action !== 'publish'} busy={saving} error={saveError}
          onClose={() => { setDialog(null); if (saveError) change(filters); }} onSubmit={confirm}>
          <div className="space-y-2 break-words text-sm">
            <p className="font-semibold">Review #{dialog.review.id} · {itemName(dialog.review.rentalListingId ?? dialog.review.transactionId)}</p>
            <p>{dialog.review.user.email}</p>
            <Rating value={dialog.review.rating} />
            <p className="whitespace-pre-wrap text-slate-600">{dialog.review.comment || 'No written comment'}</p>
          </div>
        </ManagementDialog>
      )}
    </section>
  );
}
