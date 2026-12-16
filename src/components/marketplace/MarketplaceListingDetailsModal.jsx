import {
  BadgeCheck,
  Calendar,
  Eye,
  Flag,
  MapPin,
  Package,
  Star,
  Store,
  X,
} from 'lucide-react';

function formatPrice(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? `LKR ${amount.toLocaleString()}` : 'Price unavailable';
}

function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString();
}

function getProviderName(provider) {
  return (
    provider?.displayName ||
    provider?.user?.userProfile?.fullName ||
    provider?.user?.email?.split('@')?.[0] ||
    'Provider'
  );
}

export default function MarketplaceListingDetailsModal({
  listing,
  loading,
  error,
  busy,
  onDecision,
  onViewProvider,
  onClose,
}) {
  if (!listing && !loading && !error) return null;

  const providerName = getProviderName(listing?.provider);
  const status = listing?.status;
  const statusStyles = {
    AVAILABLE: 'bg-emerald-500 text-white',
    SOLD: 'bg-slate-400 text-white',
    DEACTIVATED: 'bg-amber-600 text-white',
    PENDING_REVIEW: 'bg-amber-600 text-white',
    REPORTED: 'bg-red-500 text-white',
  };
  const locationAddress = listing?.locationDetails?.address || listing?.location;
  const details = Array.isArray(listing?.details)
    ? listing.details
    : Object.entries(listing?.details || {}).map(([label, value]) => ({
        label,
        value,
      }));

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="marketplace-listing-title"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white"
      >
        <header className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 id="marketplace-listing-title" className="font-bold text-slate-900">
            Marketplace Product Details
          </h2>
          <button type="button" onClick={onClose} aria-label="Close product details">
            <X className="h-5 w-5" />
          </button>
        </header>
        {listing && (
          <p className="border-b border-slate-100 px-6 py-2 text-xs text-slate-500">
            Listing #{listing.id}
          </p>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-6">
          {loading ? (
            <p className="py-16 text-center text-sm text-slate-500">
              Loading product details...
            </p>
          ) : error ? (
            <p role="alert" className="text-sm text-red-700">{error}</p>
          ) : (
            <div className="space-y-6">
              <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_1fr]">
                <div className="grid grid-cols-2 gap-2">
                  {(listing.images || []).length ? (
                    listing.images.map((image) => (
                      <img
                        key={image.id}
                        src={image.imageUrl}
                        alt={listing.title}
                        className="h-40 w-full rounded-xl bg-slate-100 object-cover"
                      />
                    ))
                  ) : (
                    <div className="col-span-2 flex h-40 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                      <Package className="h-8 w-8" />
                    </div>
                  )}
                </div>
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        {listing.category?.name || 'Uncategorized'}
                      </p>
                      <h3 className="mt-1 text-xl font-bold text-slate-900">{listing.title}</h3>
                    </div>
                    <span className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-semibold ${statusStyles[status] || 'bg-slate-200 text-slate-700'}`}>
                      {status === 'DEACTIVATED' ? 'SUSPENDED' : status?.replaceAll('_', ' ') || 'UNKNOWN'}
                    </span>
                  </div>
                  <p className="text-2xl font-bold text-slate-900">{formatPrice(listing.price)}</p>
                  <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">
                    {listing.description || 'No description provided.'}
                  </p>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg bg-slate-50 p-3">
                      <span className="text-slate-500">Condition</span>
                      <p className="mt-1 font-semibold text-slate-800">{String(listing.condition || '—').replaceAll('_', ' ')}</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3">
                      <span className="text-slate-500">Negotiable</span>
                      <p className="mt-1 font-semibold text-slate-800">{listing.allowNegotiation ? 'Yes' : 'No'}</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3">
                      <span className="inline-flex items-center gap-1 text-slate-500"><Eye className="h-3.5 w-3.5" /> Views</span>
                      <p className="mt-1 font-semibold text-slate-800">{listing.viewsCount ?? 0}</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3">
                      <span className="inline-flex items-center gap-1 text-slate-500"><Calendar className="h-3.5 w-3.5" /> Created</span>
                      <p className="mt-1 font-semibold text-slate-800">{formatDate(listing.createdAt)}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 text-sm text-slate-600">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <span>{locationAddress || listing.location || 'Location not set'}</span>
                  </div>
                </div>
              </div>
              <p className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                <BadgeCheck className="h-3.5 w-3.5" />
                Product details loaded from the marketplace database.
              </p>
              <section className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">Provider Profile</p>
                    <p className="truncate font-semibold text-slate-900">{providerName}</p>
                    <p className="truncate text-xs text-slate-500">
                      {listing.provider?.user?.email || 'Email unavailable'}
                    </p>
                  </div>
                  {onViewProvider && <button
                    type="button"
                    onClick={() => onViewProvider(listing.provider?.id)}
                    disabled={!listing.provider?.id}
                    aria-label={`View profile for ${providerName}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-[#2563EB] hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Store className="h-3.5 w-3.5" />
                    View Profile
                  </button>}
                </div>
                <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 text-amber-500" />
                    {Number(listing.provider?.overallRating || 0).toFixed(1)}
                    {' '}({listing.provider?.totalReviews || 0} reviews)
                  </span>
                  {listing.buyer && (
                    <span>
                      Buyer: {listing.buyer.userProfile?.fullName || listing.buyer.email}
                    </span>
                  )}
                </div>
              </section>
              {details.length > 0 && (
                <section>
                  <h4 className="mb-2 text-sm font-bold text-slate-900">Product Specifications</h4>
                  <dl className="grid gap-2 sm:grid-cols-2">
                    {details.map((item, index) => (
                      <div key={`${item.label}-${index}`} className="rounded-lg bg-slate-50 px-3 py-2 text-sm">
                        <dt className="text-xs text-slate-500">{item.label || 'Detail'}</dt>
                        <dd className="mt-0.5 font-medium text-slate-800">{String(item.value ?? '—')}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}
              {listing.reports?.length > 0 && (
                <section className="rounded-xl border border-red-200 bg-red-50/60 p-4">
                  <h4 className="inline-flex items-center gap-2 text-sm font-bold text-red-800">
                    <Flag className="h-4 w-4" />
                    Listing Reports
                  </h4>
                  <div className="mt-3 space-y-3">
                    {listing.reports.map((report) => (
                      <div key={report.id} className="rounded-lg border border-red-100 bg-white p-3 text-xs">
                        <p className="font-semibold text-slate-800">
                          {report.reasonType} · {report.status}
                        </p>
                        <p className="mt-1 text-slate-600">{report.description || 'No note provided'}</p>
                        {['PENDING', 'UNDER_REVIEW'].includes(report.status) && (
                          <div className="my-3 flex gap-3">
                            <button disabled={busy} type="button" className="rounded-lg bg-red-600 px-3 py-2 text-white disabled:opacity-50"
                              onClick={() => onDecision(report.id, 'approve')}>Approve report and block listing</button>
                            <button disabled={busy} type="button" className="rounded-lg border px-3 py-2 disabled:opacity-50"
                              onClick={() => onDecision(report.id, 'dismiss')}>Dismiss report</button>
                          </div>
                        )}
                        <p className="mt-1 text-slate-400">
                          Reported by {report.reporter?.email || 'user'} · {formatDate(report.createdAt)}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
