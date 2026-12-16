import {
  BadgeCheck,
  Calendar,
  Car,
  Flag,
  Layers,
  Loader2,
  MapPin,
  Package,
  Shield,
  Star,
  Store,
  X,
} from 'lucide-react';

const PERIOD_LABELS = {
  HOURLY: 'Hour',
  DAILY: 'Day',
  WEEKLY: 'Week',
  MONTHLY: 'Month',
};

const STATUS_BADGE_MAP = {
  ACTIVE: { label: 'Active', className: 'bg-[#10B981] text-white' },
  INACTIVE: { label: 'Inactive', className: 'bg-[#64748B] text-white' },
  DEACTIVATED: { label: 'Suspended', className: 'bg-[#F97316] text-white' },
  SUSPENDED: { label: 'Suspended', className: 'bg-[#F97316] text-white' },
  PENDING_REVIEW: { label: 'Pending Review', className: 'bg-[#F59E0B] text-white' },
  REPORTED: { label: 'Reported', className: 'bg-[#EF4444] text-white' },
};

const ASSET_STATUS_STYLES = {
  AVAILABLE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  RENTED: 'bg-amber-50 text-amber-700 border-amber-200',
  MAINTENANCE: 'bg-orange-50 text-orange-700 border-orange-200',
  RETIRED: 'bg-slate-100 text-slate-600 border-slate-200',
};

function formatRentalPrice(value, period = 'DAILY') {
  const amount = Number(value);
  const unit = PERIOD_LABELS[period] || 'Day';
  return Number.isFinite(amount) ? `LKR ${amount.toLocaleString()} / ${unit}` : 'Price unavailable';
}

function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString();
}

function maskEmail(email) {
  if (!email || typeof email !== 'string' || !email.includes('@')) return 'Verified user';
  const [local, domain] = email.split('@');
  if (local.length <= 2) return `${local[0] || '*'}***@${domain}`;
  return `${local.slice(0, 2)}***@${domain}`;
}

function getProviderName(provider) {
  return (
    provider?.displayName ||
    provider?.user?.userProfile?.fullName ||
    provider?.user?.email?.split('@')?.[0] ||
    'Provider'
  );
}

function getAvailabilityDotClass(available, total) {
  if (available <= 0) return 'bg-[#EF4444]';
  if (total > 0 && available === total) return 'bg-[#10B981]';
  return 'bg-[#F59E0B]';
}

export default function RentalListingDetailsModal({
  listing,
  loading,
  error,
  busy,
  focusReports = false,
  onDecision,
  onStatusAction,
  onViewProvider,
  onClose,
}) {
  if (!listing && !loading && !error) return null;

  const providerName = getProviderName(listing?.provider);
  const statusMeta = STATUS_BADGE_MAP[listing?.status] || {
    label: listing?.status || 'Unknown',
    className: 'bg-slate-200 text-slate-700',
  };
  const availableAssets = listing?.availableAssets ?? 0;
  const totalAssets = listing?.totalAssets ?? (listing?.assets?.length || 0);
  const pickupLocation =
    listing?.vehicleDetail?.pickupLocationName ||
    listing?.equipmentDetail?.pickupLocationName ||
    'Location not set';
  const subtype =
    listing?.vehicleDetail?.vehicleType ||
    listing?.equipmentDetail?.equipmentType ||
    listing?.itemType;
  const specifications =
    listing?.vehicleDetail?.specifications || listing?.equipmentDetail?.specifications || '';
  const openReportsCount = listing?.openReportsCount ?? 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rental-listing-modal-title"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
      >
        <header className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <h2 id="rental-listing-modal-title" className="font-bold text-slate-900">
              Rental Listing Details
            </h2>
            {listing && (
              <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-[#2563EB]">
                #{listing.id}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rental details"
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-6">
          {loading ? (
            <div className="flex items-center justify-center gap-2.5 py-16 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-[#2563EB]" />
              <span>Loading rental listing details...</span>
            </div>
          ) : error ? (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          ) : (
            <div className="space-y-6">
              {focusReports && listing.reports?.length > 0 && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
                  <Flag className="h-4 w-4 shrink-0 text-[#EF4444]" />
                  <span>
                    Reviewing {openReportsCount || listing.reports.length} report
                    {(openReportsCount || listing.reports.length) === 1 ? '' : 's'} filed against this rental listing. Scroll to Listing Reports below to approve or dismiss.
                  </span>
                </div>
              )}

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
                      {listing.itemType === 'VEHICLE' ? (
                        <Car className="h-9 w-9" />
                      ) : (
                        <Package className="h-9 w-9" />
                      )}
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
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${statusMeta.className}`}>
                        {statusMeta.label}
                      </span>
                      {listing.status === 'ACTIVE' && openReportsCount > 0 && (
                        <Flag
                          className="h-4 w-4 fill-[#EF4444] text-[#EF4444]"
                          aria-label="Active listing with open reports"
                        />
                      )}
                    </div>
                  </div>

                  <div>
                    <p className="text-2xl font-bold text-slate-900">
                      {formatRentalPrice(listing.rentalPrice, listing.rentalPeriod)}
                    </p>
                    {listing.securityDeposit !== null && listing.securityDeposit !== undefined && (
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                        <Shield className="h-3.5 w-3.5 text-slate-400" />
                        Security Deposit: LKR {Number(listing.securityDeposit).toLocaleString()}
                      </p>
                    )}
                  </div>

                  <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">
                    {listing.description || 'No description provided.'}
                  </p>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg bg-slate-50 p-3">
                      <span className="text-slate-500">Condition</span>
                      <p className="mt-1 font-semibold text-slate-800">{listing.condition || '—'}</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3">
                      <span className="text-slate-500">Item Type</span>
                      <p className="mt-1 font-semibold text-slate-800">
                        {String(subtype || '—').replaceAll('_', ' ')}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3">
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Layers className="h-3.5 w-3.5" /> Availability
                      </span>
                      <p className="mt-1 inline-flex items-center gap-1.5 font-semibold text-slate-800">
                        <span
                          className={`h-2 w-2 rounded-full ${getAvailabilityDotClass(availableAssets, totalAssets)}`}
                        />
                        {availableAssets} / {totalAssets} Available
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3">
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Calendar className="h-3.5 w-3.5" /> Created
                      </span>
                      <p className="mt-1 font-semibold text-slate-800">{formatDate(listing.createdAt)}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 text-sm text-slate-600">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <span>{pickupLocation}</span>
                  </div>
                </div>
              </div>

              {(listing.vehicleDetail?.makeModel || specifications) && (
                <section className="rounded-xl border border-slate-200 p-4">
                  <h4 className="mb-2 text-sm font-bold text-slate-900">Specifications</h4>
                  <dl className="grid gap-2 sm:grid-cols-2">
                    {listing.vehicleDetail?.makeModel && (
                      <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm">
                        <dt className="text-xs text-slate-500">Make &amp; Model</dt>
                        <dd className="mt-0.5 font-medium text-slate-800">
                          {listing.vehicleDetail.makeModel}
                        </dd>
                      </div>
                    )}
                    {specifications && (
                      <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm sm:col-span-2">
                        <dt className="text-xs text-slate-500">Details</dt>
                        <dd className="mt-0.5 whitespace-pre-wrap font-medium text-slate-800">
                          {specifications}
                        </dd>
                      </div>
                    )}
                  </dl>
                </section>
              )}

              {listing.assets?.length > 0 && (
                <section>
                  <h4 className="mb-2 text-sm font-bold text-slate-900">
                    Physical Assets ({listing.assets.length})
                  </h4>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {listing.assets.map((asset) => (
                      <div
                        key={asset.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-800">
                            {asset.assetIdentifier}
                          </p>
                          {asset.notes && (
                            <p className="mt-0.5 truncate text-slate-500">{asset.notes}</p>
                          )}
                        </div>
                        <span
                          className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                            ASSET_STATUS_STYLES[asset.status] || 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {asset.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">Provider Profile</p>
                    <p className="truncate font-semibold text-slate-900">{providerName}</p>
                    <p className="truncate text-xs text-slate-500">
                      {listing.provider?.user?.email
                        ? maskEmail(listing.provider.user.email)
                        : 'Email unavailable'}
                    </p>
                  </div>
                  {onViewProvider && (
                    <button
                      type="button"
                      onClick={() => onViewProvider(listing.provider?.id)}
                      disabled={!listing.provider?.id}
                      aria-label={`View profile for ${providerName}`}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-[#2563EB] hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Store className="h-3.5 w-3.5" />
                      View Profile
                    </button>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 text-amber-500" />
                    {Number(listing.provider?.overallRating || 0).toFixed(1)}{' '}
                    ({listing.provider?.totalReviews || 0} reviews)
                  </span>
                  <span>Total bookings: {listing.bookingsCount ?? 0}</span>
                </div>
              </section>

              {listing.reports?.length > 0 && (
                <section className="rounded-xl border border-red-200 bg-red-50/60 p-4">
                  <h4 className="inline-flex items-center gap-2 text-sm font-bold text-red-800">
                    <Flag className="h-4 w-4" />
                    Listing Reports ({listing.reports.length})
                  </h4>
                  <div className="mt-3 space-y-3">
                    {listing.reports.map((report) => (
                      <div key={report.id} className="rounded-lg border border-red-100 bg-white p-3 text-xs">
                        <p className="font-semibold text-slate-800">
                          {report.reasonType} · {report.status}
                        </p>
                        <p className="mt-1 text-slate-600">{report.description || 'No note provided'}</p>
                        {['PENDING', 'UNDER_REVIEW'].includes(report.status) && onDecision && (
                          <div className="my-3 flex flex-wrap gap-2.5">
                            <button
                              disabled={busy}
                              type="button"
                              onClick={() => onDecision(report.id, 'approve')}
                              className="cursor-pointer rounded-lg bg-[#EF4444] px-3 py-2 font-medium text-white hover:bg-red-600 disabled:opacity-50"
                            >
                              Approve report and mark Reported
                            </button>
                            <button
                              disabled={busy}
                              type="button"
                              onClick={() => onDecision(report.id, 'dismiss')}
                              className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                            >
                              Dismiss report
                            </button>
                          </div>
                        )}
                        <p className="mt-1 text-slate-400">
                          Reported by{' '}
                          {report.reporter?.userProfile?.fullName || maskEmail(report.reporter?.email)}{' '}
                          · {formatDate(report.createdAt)}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <p className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                <BadgeCheck className="h-3.5 w-3.5" />
                Rental details loaded from UniMart database.
              </p>
            </div>
          )}
        </div>

        {listing && !loading && !error && onStatusAction && (
          <footer className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50 px-6 py-3.5">
            {listing.status === 'ACTIVE' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onStatusAction(listing, 'SUSPEND')}
                className="cursor-pointer rounded-lg border border-red-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#EF4444] hover:bg-red-50 disabled:opacity-60"
              >
                Suspend Listing
              </button>
            )}
            {(listing.status === 'DEACTIVATED' || listing.status === 'SUSPENDED') && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onStatusAction(listing, 'ACTIVATE')}
                className="cursor-pointer rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                Activate Listing
              </button>
            )}
            {listing.status === 'PENDING_REVIEW' && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onStatusAction(listing, 'REJECT')}
                  className="cursor-pointer rounded-lg border border-red-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#EF4444] hover:bg-red-50 disabled:opacity-60"
                >
                  Reject
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onStatusAction(listing, 'APPROVE')}
                  className="cursor-pointer rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  Approve
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Close
            </button>
          </footer>
        )}
      </div>
    </div>
  );
}
