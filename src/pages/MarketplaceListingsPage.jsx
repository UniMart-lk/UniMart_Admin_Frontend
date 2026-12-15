import {
  BookOpen,
  Check,
  Loader2,
  Package,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { extractApiError } from '../services/authService';
import Pagination from '../components/common/Pagination';
import MarketplaceListingDetailsModal from '../components/marketplace/MarketplaceListingDetailsModal';
import ProviderDetailsModal from '../components/providers/ProviderDetailsModal';
import { fetchAdminProviderById } from '../services/providerManagementService';
import {
  bulkDeleteAdminMarketplaceListings,
  fetchAdminMarketplaceListingById,
  fetchAdminMarketplaceListings,
  reviewMarketplaceReport,
  updateAdminMarketplaceListingStatus,
} from '../services/marketplaceManagementService';

const LISTING_STATUSES = [
  { value: '', label: 'All', countKey: 'all' },
  { value: 'AVAILABLE', label: 'Available', countKey: 'available' },
  { value: 'SOLD', label: 'Sold', countKey: 'sold' },
  { value: 'DEACTIVATED', label: 'Suspended', countKey: 'deactivated' },
  { value: 'PENDING_REVIEW', label: 'Pending edits', countKey: 'pending' },
  { value: 'OPEN_REPORTS', label: 'Open reports', countKey: 'openReports' },
  { value: 'REPORTED', label: 'Reported', countKey: 'reported' },
];
const PAGE_LIMIT = 6;

const STATUS_STYLES = {
  AVAILABLE: 'bg-emerald-500 text-white',
  SOLD: 'bg-slate-400 text-white',
  DEACTIVATED: 'bg-slate-500 text-white',
  PENDING_REVIEW: 'bg-amber-600 text-white',
  REPORTED: 'bg-red-500 text-white',
};
const STATUS_LABELS = {
  AVAILABLE: 'Available',
  SOLD: 'Sold',
  DEACTIVATED: 'Suspended',
  PENDING_REVIEW: 'Pending review',
  REPORTED: 'Reported',
};


function getProductIcon(category = '') {
  const normalized = category.toLowerCase();
  if (normalized.includes('book')) return BookOpen;
  if (normalized.includes('electronic')) return Smartphone;
  return Package;
}

function getProviderName(provider) {
  return (
    provider?.displayName ||
    provider?.user?.userProfile?.fullName ||
    provider?.user?.email?.split('@')?.[0] ||
    'Provider'
  );
}

function formatPrice(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? `LKR ${amount.toLocaleString()}` : '—';
}

export default function MarketplaceListingsPage() {
  const [activeStatus, setActiveStatus] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('recent');
  const [listings, setListings] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [categories, setCategories] = useState([]);
  const [selectedListingIds, setSelectedListingIds] = useState([]);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteNote, setDeleteNote] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [refreshAttempt, setRefreshAttempt] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [busyListingId, setBusyListingId] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusDialogListing, setStatusDialogListing] = useState(null);
  const [statusNote, setStatusNote] = useState('');
  const [detailListing, setDetailListing] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [providerDetails, setProviderDetails] = useState(null);
  const [providerLoading, setProviderLoading] = useState(false);
  const [providerError, setProviderError] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (!active) return null;
        setLoading(true);
        return fetchAdminMarketplaceListings({
          page,
          limit: PAGE_LIMIT,
          search: debouncedSearch,
          status: activeStatus,
          category,
          sort,
        });
      })
      .then((response) => {
        if (active && response) {
          setListings(response.data?.listings || []);
          setTotal(response.total ?? 0);
          setTotalPages(response.totalPages || 1);
          setCategories(response.data?.categories || []);
          setLoadError('');
        }
      })
      .catch((error) => {
        if (active) {
          setLoadError(
            extractApiError(error, 'Failed to load marketplace listings.')
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeStatus, category, debouncedSearch, page, refreshAttempt, sort]);

  const allOnPageSelected =
    listings.length > 0 &&
    listings.every((listing) =>
      selectedListingIds.includes(Number(listing.id))
    );

  const toggleSelectAll = () => {
    const currentPageIds = listings.map((listing) => Number(listing.id));
    setSelectedListingIds((previous) =>
      allOnPageSelected
        ? previous.filter((id) => !currentPageIds.includes(id))
        : [...new Set([...previous, ...currentPageIds])]
    );
  };

  const toggleListingSelection = (listingId) => {
    const id = Number(listingId);
    setSelectedListingIds((previous) =>
      previous.includes(id)
        ? previous.filter((selectedId) => selectedId !== id)
        : [...previous, id]
    );
  };

  const handleDeleteListings = async () => {
    if (!selectedListingIds.length || deleteBusy) return;
    setDeleteBusy(true);
    setDeleteError('');
    try {
      const deletedCount = selectedListingIds.length;
      await bulkDeleteAdminMarketplaceListings(selectedListingIds, deleteNote.trim());
      setFeedback(`${deletedCount} listing${deletedCount === 1 ? '' : 's'} deleted. The provider${deletedCount === 1 ? ' was' : 's were'} notified.`);
      setDeleteDialogOpen(false);
      setDeleteNote('');
      setSelectedListingIds([]);
      setRefreshAttempt((current) => current + 1);
    } catch (error) {
      setDeleteError(
        extractApiError(error, 'Could not delete the selected marketplace listings.')
      );
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleListingStatusChange = async (listing, status, note = '') => {
    setBusyListingId(listing.id);
    setErrorMessage('');
    setFeedback('');
    try {
      await updateAdminMarketplaceListingStatus(listing.id, status, note);
      setFeedback(
        `"${listing.title}" ${status === 'DEACTIVATED' ? 'suspended' : 'activated'} successfully. The provider was notified.`
      );
      setRefreshAttempt((current) => current + 1);
      return true;
    } catch (error) {
      setErrorMessage(
        extractApiError(error, 'Could not update the marketplace listing status.')
      );
      return false;
    } finally {
      setBusyListingId(null);
    }
  };

  const handleDeactivateListing = async () => {
    if (!statusDialogListing) return;
    const updated = await handleListingStatusChange(
      statusDialogListing,
      'DEACTIVATED',
      statusNote.trim()
    );
    if (updated) {
      setStatusDialogListing(null);
      setStatusNote('');
    }
  };

  const handleReportDecision = async (reportId, decision) => {
    if (busyListingId) return;
    setBusyListingId(detailListing.id);
    try {
      await reviewMarketplaceReport(detailListing.id, reportId, decision);
      setDetailListing(null);
      setFeedback(decision === 'approve' ? 'Report approved. Listing moved to Reported.' : 'Report dismissed.');
      setRefreshAttempt((value) => value + 1);
    } catch (error) {
      setDetailError(extractApiError(error, 'Could not review this report.'));
    } finally {
      setBusyListingId(null);
    }
  };

  const handleOpenDetails = async (listing) => {
    setDetailListing(null);
    setDetailError('');
    setDetailLoading(true);
    try {
      const details = await fetchAdminMarketplaceListingById(listing.id);
      setDetailListing(details);
    } catch (error) {
      setDetailError(
        extractApiError(error, 'Could not load marketplace listing details.')
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const handleViewProvider = async (providerId) => {
    if (!providerId) return;
    setProviderDetails(null);
    setProviderError('');
    setProviderLoading(true);
    try {
      const provider = await fetchAdminProviderById(providerId);
      setProviderDetails(provider);
    } catch (error) {
      setProviderError(
        extractApiError(error, 'Could not load provider profile.')
      );
    } finally {
      setProviderLoading(false);
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex w-56 items-center sm:w-64">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Product name or ID"
              aria-label="Search by product name or ID"
              className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-[13px] text-slate-700 placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
            <button
              type="button"
              onClick={() => setSearchInput('')}
              title={searchInput ? 'Clear search' : 'Filters'}
              aria-label={searchInput ? 'Clear search' : 'Filter marketplace listings'}
              className="absolute right-2.5 cursor-pointer p-0.5 text-slate-500 hover:text-slate-800"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {LISTING_STATUSES.map((status) => {
              const isActive = activeStatus === status.value;
              return (
                <button
                  key={status.value || 'all'}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    setActiveStatus(status.value);
                    setPage(1);
                  }}
                  className={`inline-flex h-8.5 items-center gap-1.5 rounded-full border px-3.5 text-[12.5px] font-medium transition-colors ${
                    isActive
                      ? 'border-[#2563EB] bg-[#2563EB] text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {isActive && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
                  {status.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
            className="h-9 min-w-[150px] cursor-pointer rounded-lg border border-slate-200 bg-white px-3 text-[12.5px] font-medium text-slate-700 focus:border-[#2563EB] focus:outline-none"
          >
            <option value="">All Categories</option>
            {categories.map((item) => (
              <option key={item.id} value={item.name}>{item.name}</option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
            aria-label="Sort marketplace listings"
            className="h-9 min-w-[130px] cursor-pointer rounded-lg border border-slate-200 bg-white px-3 text-[12.5px] font-medium text-slate-700 focus:border-[#2563EB] focus:outline-none"
          >
            <option value="recent">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="title_asc">Title: A-Z</option>
          </select>
          <button
            type="button"
            disabled={loading}
            onClick={() => setRefreshAttempt((current) => current + 1)}
            aria-label="Refresh listings"
            title="Refresh listings"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>
      {selectedListingIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5">
          <span className="text-sm font-semibold text-blue-600">
            {selectedListingIds.length} selected
          </span>
          <button
            type="button"
            onClick={() => {
              setDeleteNote('');
              setDeleteError('');
              setDeleteDialogOpen(true);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 text-xs font-semibold text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete selected
          </button>
        </div>
      )}
      {feedback && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {feedback}
        </div>
      )}
      {errorMessage && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMessage}
        </div>
      )}
      {loading ? (
        <p className="py-12 text-center text-sm text-slate-500">
          Loading marketplace listings...
        </p>
      ) : loadError ? (
        <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {loadError}
        </p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead className="border-b border-slate-200/80 bg-[#F1F5F9] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="w-11 pl-5 pr-3 py-3.5">
                  <input
                    type="checkbox"
                    checked={allOnPageSelected}
                    onChange={toggleSelectAll}
                    aria-label="Select all marketplace listings on this page"
                    className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-[#2563EB]"
                  />
                </th>
                <th className="whitespace-nowrap px-4 py-3.5">Product ID</th>
                <th className="px-4 py-3.5">Listing</th>
                <th className="px-4 py-3.5">Provider</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {listings.length ? listings.map((listing) => (
                <tr key={listing.id} className="transition-colors hover:bg-slate-50/70">
                  <td className="pl-5 pr-3 py-3.5">
                    <input
                      type="checkbox"
                      checked={selectedListingIds.includes(Number(listing.id))}
                      onChange={() => toggleListingSelection(listing.id)}
                      aria-label={`Select ${listing.title}`}
                      className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-[#2563EB]"
                    />
                  </td>
                  <td className="px-4 py-3.5 tabular-nums text-slate-600">#{listing.id}</td>
                  <td className="px-4 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      {listing.images?.[0]?.imageUrl ? (
                        <img
                          src={listing.images[0].imageUrl}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded-md bg-slate-100 object-cover"
                        />
                      ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-500">
                          {(() => {
                            const Icon = getProductIcon(listing.category?.name);
                            return <Icon className="h-5 w-5" />;
                          })()}
                        </span>
                      )}
                      <span className="line-clamp-2">{listing.title}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">{getProviderName(listing.provider)}</td>
                  <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap">{listing.category?.name || 'Uncategorized'}</td>
                  <td className="px-4 py-3.5 font-medium text-slate-800 whitespace-nowrap">{formatPrice(listing.price)}</td>
                  <td className="px-4 py-3.5">
                    {(() => {
                      const status = listing.status;
                      return (
                        <span className={`inline-flex rounded-md px-2.5 py-1 text-[11px] font-semibold leading-none ${STATUS_STYLES[status] || 'bg-slate-200 text-slate-700'}`}>
                          {STATUS_LABELS[status] || status || 'Unknown'}
                        </span>
                      );
                    })()}
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => handleOpenDetails(listing)}
                        className="text-[13px] font-medium text-[#2563EB] hover:text-blue-700"
                      >
                        {listing.reports?.length ? 'Review reports' : 'View'}
                      </button>
                      {listing.status === 'AVAILABLE' || listing.status === 'PENDING_REVIEW' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setStatusNote('');
                            setErrorMessage('');
                            setStatusDialogListing(listing);
                          }}
                          className="min-w-[94px] h-8 rounded-lg border border-red-300 bg-white px-3 text-[12.5px] font-medium text-[#EF4444] transition-colors hover:bg-red-50"
                        >
                          {listing.status === 'PENDING_REVIEW' ? 'Reject edit' : 'Suspend'}
                        </button>
                      ) : null}
                      {['DEACTIVATED', 'PENDING_REVIEW'].includes(listing.status) ? (
                        <button
                          type="button"
                          disabled={busyListingId === listing.id}
                          onClick={() =>
                            handleListingStatusChange(listing, 'AVAILABLE')
                          }
                          className="min-w-[82px] h-8 rounded-lg border border-blue-400 bg-white px-3 text-[12.5px] font-medium text-[#2563EB] transition-colors hover:bg-blue-50 disabled:opacity-60"
                        >
                          {busyListingId === listing.id ? 'Saving...' : listing.status === 'PENDING_REVIEW' ? 'Approve edit' : 'Activate'}
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-slate-400">
                    No matching marketplace listings found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          </div>
        </div>
      )}
      {!loading && !loadError && (
        <Pagination
          page={page}
          limit={PAGE_LIMIT}
          total={total}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      )}
      {deleteDialogOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/45 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-listings-title"
            className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
              <div>
                <h2 id="delete-listings-title" className="font-bold text-slate-900">
                  Delete selected listings?
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedListingIds.length} selected listing{selectedListingIds.length === 1 ? '' : 's'} will be permanently removed. Each provider will be notified.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !deleteBusy && setDeleteDialogOpen(false)}
                disabled={deleteBusy}
                aria-label="Close delete confirmation"
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5">
              <label htmlFor="listing-delete-note" className="block text-xs font-semibold text-slate-700">
                Note for each provider <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <textarea
                id="listing-delete-note"
                value={deleteNote}
                onChange={(event) => setDeleteNote(event.target.value)}
                maxLength={1000}
                rows={4}
                placeholder="Explain why these listings are being removed..."
                className="mt-2 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
              />
              {deleteError && <p role="alert" className="mt-2 text-xs text-red-700">{deleteError}</p>}
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
              <button
                type="button"
                disabled={deleteBusy}
                onClick={() => setDeleteDialogOpen(false)}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteBusy}
                onClick={handleDeleteListings}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-60"
              >
                {deleteBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {deleteBusy ? 'Deleting...' : 'Delete Selected'}
              </button>
            </div>
          </div>
        </div>
      )}
      {statusDialogListing && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/45 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="deactivate-listing-title"
            className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 id="deactivate-listing-title" className="font-bold text-slate-900">
                {statusDialogListing.status === 'PENDING_REVIEW' ? 'Reject changes and keep suspended?' : 'Suspend listing?'}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                The provider will be notified that “{statusDialogListing.title}” has been suspended.
              </p>
            </div>
            <div className="p-5">
              <label htmlFor="listing-suspension-note" className="block text-xs font-semibold text-slate-700">
                Note for provider <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <textarea
                id="listing-suspension-note"
                value={statusNote}
                onChange={(event) => setStatusNote(event.target.value)}
                maxLength={1000}
                rows={4}
                placeholder="Explain why this listing is being suspended..."
                className="mt-2 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
              <button
                type="button"
                disabled={busyListingId === statusDialogListing.id}
                onClick={() => setStatusDialogListing(null)}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyListingId === statusDialogListing.id}
                onClick={handleDeactivateListing}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-60"
              >
                {busyListingId === statusDialogListing.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {busyListingId === statusDialogListing.id ? 'Saving...' : statusDialogListing.status === 'PENDING_REVIEW' ? 'Reject changes' : 'Suspend Listing'}
              </button>
            </div>
          </div>
        </div>
      )}
      {(detailLoading || detailError || detailListing) && (
        <MarketplaceListingDetailsModal
          listing={detailListing}
          busy={Boolean(busyListingId)}
          onDecision={handleReportDecision}
          loading={detailLoading}
          error={detailError}
          onViewProvider={handleViewProvider}
          onClose={() => {
            setDetailListing(null);
            setDetailError('');
          }}
        />
      )}
      {(providerLoading || providerError || providerDetails) && (
        <ProviderDetailsModal
          provider={providerDetails}
          loading={providerLoading}
          error={providerError}
          onToggleAccountStatus={() => {}}
          onVerifyDecision={() => {}}
          onClose={() => {
            setProviderDetails(null);
            setProviderError('');
          }}
          readOnly
        />
      )}
    </section>
  );
}
