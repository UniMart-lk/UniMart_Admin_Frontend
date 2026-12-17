import { useLocation } from 'react-router-dom';
import {
  Ban,
  Camera,
  Car,
  Check,
  CheckCircle2,
  Flag,
  Loader2,
  Package,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import Pagination from '../components/common/Pagination';
import ProviderDetailsModal from '../components/providers/ProviderDetailsModal';
import RentalListingDetailsModal from '../components/rentals/RentalListingDetailsModal';
import { extractApiError } from '../services/authService';
import { fetchAdminProviderById } from '../services/providerManagementService';
import {
  bulkDeleteAdminRentalListings,
  bulkUpdateAdminRentalListingStatus,
  fetchAdminRentalListingById,
  fetchAdminRentalListings,
  reviewRentalReport,
  updateAdminRentalListingStatus,
} from '../services/rentalManagementService';

const PAGE_LIMIT = 6;

const RENTAL_STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'SUSPENDED', label: 'Suspended' },
  { value: 'PENDING_REVIEW', label: 'Pending Edits' },
  { value: 'OPEN_REPORTS', label: 'Open Reports' },
  { value: 'REPORTED', label: 'Reported' },
];

const STATUS_BADGES = {
  ACTIVE: { label: 'Active', className: 'bg-[#10B981] text-white' },
  INACTIVE: { label: 'Inactive', className: 'bg-[#64748B] text-white' },
  DEACTIVATED: { label: 'Suspended', className: 'bg-[#F97316] text-white' },
  SUSPENDED: { label: 'Suspended', className: 'bg-[#F97316] text-white' },
  PENDING_REVIEW: { label: 'Pending Review', className: 'bg-[#F59E0B] text-white' },
  REPORTED: { label: 'Reported', className: 'bg-[#EF4444] text-white' },
};

const PERIOD_LABELS = {
  HOURLY: 'Hour',
  DAILY: 'Day',
  WEEKLY: 'Week',
  MONTHLY: 'Month',
};

function getListingIcon(listing) {
  const category = (listing?.category?.name || '').toLowerCase();
  if (listing?.itemType === 'VEHICLE' || category.includes('vehicle')) return Car;
  if (category.includes('camera')) return Camera;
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

function formatRentalPrice(value, period = 'DAILY') {
  const amount = Number(value);
  const unit = PERIOD_LABELS[period] || 'Day';
  return Number.isFinite(amount) ? `LKR ${amount.toLocaleString()} / ${unit}` : '—';
}

function getAvailabilityDotClass(available, total) {
  if (available <= 0) return 'bg-[#EF4444]';
  if (total > 0 && available === total) return 'bg-[#10B981]';
  return 'bg-[#F59E0B]';
}

export default function RentalListingsPage() {
  const { state } = useLocation();
  const [activeStatus, setActiveStatus] = useState(state?.notification === 'ADMIN_RENTAL_REPORT' ? 'OPEN_REPORTS' : '');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('');
  const [availability, setAvailability] = useState('');
  const [sort, setSort] = useState('recent');

  const [listings, setListings] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [categories, setCategories] = useState([]);
  const [page, setPage] = useState(1);
  const [refreshAttempt, setRefreshAttempt] = useState(0);

  const [selectedListingIds, setSelectedListingIds] = useState([]);
  const [busyListingId, setBusyListingId] = useState(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [statusDialog, setStatusDialog] = useState(null); // { listing, mode: 'SUSPEND' | 'REJECT' }
  const [statusNote, setStatusNote] = useState('');

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteNote, setDeleteNote] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [detailListing, setDetailListing] = useState(null);
  const [detailFocusReports, setDetailFocusReports] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  const [providerDetails, setProviderDetails] = useState(null);
  const [providerLoading, setProviderLoading] = useState(false);
  const [providerError, setProviderError] = useState('');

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
        return fetchAdminRentalListings({
          page,
          limit: PAGE_LIMIT,
          search: debouncedSearch,
          status: activeStatus,
          category,
          availability,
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
          setLoadError(extractApiError(error, 'Failed to load rental listings.'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeStatus, availability, category, debouncedSearch, page, refreshAttempt, sort]);

  const allOnPageSelected =
    listings.length > 0 &&
    listings.every((listing) => selectedListingIds.includes(Number(listing.id)));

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

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCategory('');
    setAvailability('');
    setActiveStatus('');
    setSort('recent');
    setPage(1);
  };

  const handleListingStatusChange = async (listing, nextStatus, note = '', actionLabel = '') => {
    setBusyListingId(listing.id);
    setErrorMessage('');
    setFeedback('');
    try {
      await updateAdminRentalListingStatus(listing.id, nextStatus, note);
      const verb =
        actionLabel ||
        (nextStatus === 'SUSPENDED' || nextStatus === 'DEACTIVATED'
          ? 'suspended'
          : 'activated');
      setFeedback(`"${listing.title}" ${verb} successfully. The provider was notified.`);
      setRefreshAttempt((current) => current + 1);
      if (detailListing?.id === listing.id) {
        const refreshed = await fetchAdminRentalListingById(listing.id);
        setDetailListing(refreshed);
      }
      return true;
    } catch (error) {
      setErrorMessage(extractApiError(error, 'Could not update the rental listing status.'));
      return false;
    } finally {
      setBusyListingId(null);
    }
  };

  const handleConfirmStatusDialog = async () => {
    if (!statusDialog) return;
    const { listing, mode } = statusDialog;
    const verb = mode === 'REJECT' ? 'rejected' : 'suspended';
    const updated = await handleListingStatusChange(
      listing,
      'SUSPENDED',
      statusNote.trim(),
      verb
    );
    if (updated) {
      setStatusDialog(null);
      setStatusNote('');
    }
  };

  const handleBulkStatusChange = async (nextStatus) => {
    if (!selectedListingIds.length || bulkBusy) return;
    setBulkBusy(true);
    setErrorMessage('');
    setFeedback('');
    try {
      const res = await bulkUpdateAdminRentalListingStatus(selectedListingIds, nextStatus);
      setFeedback(
        res.message ||
          `${selectedListingIds.length} rental listing(s) ${nextStatus === 'ACTIVE' ? 'activated' : 'suspended'}.`
      );
      setSelectedListingIds([]);
      setRefreshAttempt((current) => current + 1);
    } catch (error) {
      setErrorMessage(extractApiError(error, 'Could not update the selected rental listings.'));
    } finally {
      setBulkBusy(false);
    }
  };

  const handleDeleteListings = async () => {
    if (!selectedListingIds.length || deleteBusy) return;
    setDeleteBusy(true);
    setDeleteError('');
    try {
      const deletedCount = selectedListingIds.length;
      await bulkDeleteAdminRentalListings(selectedListingIds, deleteNote.trim());
      setFeedback(
        `${deletedCount} rental listing${deletedCount === 1 ? '' : 's'} deleted. The provider${deletedCount === 1 ? ' was' : 's were'} notified.`
      );
      setDeleteDialogOpen(false);
      setDeleteNote('');
      setSelectedListingIds([]);
      setRefreshAttempt((current) => current + 1);
    } catch (error) {
      setDeleteError(
        extractApiError(error, 'Could not delete the selected rental listings.')
      );
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleOpenDetails = async (listing, focusReports = false) => {
    setDetailListing(null);
    setDetailFocusReports(focusReports);
    setDetailError('');
    setDetailLoading(true);
    try {
      const details = await fetchAdminRentalListingById(listing.id);
      setDetailListing(details);
    } catch (error) {
      setDetailError(extractApiError(error, 'Could not load rental listing details.'));
    } finally {
      setDetailLoading(false);
    }
  };

  const handleReportDecision = async (reportId, decision) => {
    if (busyListingId || !detailListing) return;
    setBusyListingId(detailListing.id);
    setDetailError('');
    try {
      await reviewRentalReport(detailListing.id, reportId, decision);
      setDetailListing(null);
      setFeedback(
        decision === 'approve'
          ? 'Report approved. Rental listing moved to Reported.'
          : 'Report dismissed.'
      );
      setRefreshAttempt((value) => value + 1);
    } catch (error) {
      setDetailError(extractApiError(error, 'Could not review this report.'));
    } finally {
      setBusyListingId(null);
    }
  };

  const handleModalStatusAction = async (listing, action) => {
    if (action === 'SUSPEND' || action === 'REJECT') {
      setStatusNote('');
      setErrorMessage('');
      setStatusDialog({ listing, mode: action });
      return;
    }
    if (action === 'ACTIVATE' || action === 'APPROVE') {
      await handleListingStatusChange(
        listing,
        'ACTIVE',
        '',
        action === 'APPROVE' ? 'approved' : 'activated'
      );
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
      setProviderError(extractApiError(error, 'Could not load provider profile.'));
    } finally {
      setProviderLoading(false);
    }
  };

  const hasActiveFilters = Boolean(
    searchInput || category || availability || activeStatus || sort !== 'recent'
  );

  return (
    <section className="space-y-4 max-w-350">
      {/* Row 1: Search & Dropdown Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex w-full items-center sm:w-80">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search rental name, ID or provider"
            aria-label="Search rental listings"
            className="h-9.5 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-9 text-[13px] text-slate-700 placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/15"
          />
          <button
            type="button"
            onClick={handleResetFilters}
            title={hasActiveFilters ? 'Reset search and filters' : 'Filter rentals'}
            aria-label={hasActiveFilters ? 'Reset search and filters' : 'Filter rentals'}
            className="absolute right-2.5 cursor-pointer p-0.5 text-[#2563EB] hover:text-blue-700"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
            className="h-9.5 min-w-38.75 cursor-pointer rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-700 focus:border-[#2563EB] focus:outline-none"
          >
            <option value="">All Categories</option>
            {categories.map((item) => (
              <option key={item.id} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>

          <select
            value={availability}
            onChange={(event) => {
              setAvailability(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by availability"
            className="h-9.5 min-w-37.5 cursor-pointer rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-700 focus:border-[#2563EB] focus:outline-none"
          >
            <option value="">All Availability</option>
            <option value="AVAILABLE">Available (1+ units)</option>
            <option value="FULL">Fully Available</option>
            <option value="PARTIAL">Partially Available</option>
            <option value="UNAVAILABLE">Unavailable (0 units)</option>
          </select>

          <select
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
            aria-label="Sort rental listings"
            className="h-9.5 min-w-35 cursor-pointer rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-700 focus:border-[#2563EB] focus:outline-none"
          >
            <option value="recent">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="title_asc">Title: A-Z</option>
          </select>

          <button
            type="button"
            disabled={loading}
            onClick={() => setRefreshAttempt((current) => current + 1)}
            aria-label="Refresh rental listings"
            title="Refresh rental listings"
            className="inline-flex h-9.5 w-9.5 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Row 2: Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {RENTAL_STATUS_FILTERS.map((pill) => {
          const isActive = activeStatus === pill.value;
          return (
            <button
              key={pill.value || 'all'}
              type="button"
              aria-pressed={isActive}
              onClick={() => {
                setActiveStatus(pill.value);
                setPage(1);
              }}
              className={`inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-[12.5px] font-medium transition-colors ${
                isActive
                  ? 'border-[#2563EB] bg-[#2563EB] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {isActive && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
              <span>{pill.label}</span>
            </button>
          );
        })}
      </div>

      {/* Bulk Selection Bar */}
      {selectedListingIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-[#F1F5F9] px-4 py-2.5">
          <span className="text-[13px] font-semibold text-[#2563EB]">
            {selectedListingIds.length} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulkStatusChange('ACTIVE')}
              className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>Activate</span>
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulkStatusChange('SUSPENDED')}
              className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <Ban className="h-3.5 w-3.5 text-slate-500" />
              <span>Suspend</span>
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => {
                setDeleteNote('');
                setDeleteError('');
                setDeleteDialogOpen(true);
              }}
              className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 text-[12.5px] font-medium text-[#EF4444] hover:bg-red-50 disabled:opacity-60"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete selected</span>
            </button>
          </div>
        </div>
      )}

      {/* Feedback & Error Banners */}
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

      {/* Table */}
      {loading ? (
        <div className="rounded-xl border border-slate-200/80 bg-white py-14 text-center text-sm text-slate-500">
          <span className="inline-flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
            Loading rental listings...
          </span>
        </div>
      ) : loadError ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {loadError}
        </p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-260 border-collapse text-left">
              <thead className="border-b border-slate-200/80 bg-[#F1F5F9] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-11 py-3.5 pl-5 pr-3">
                    <input
                      type="checkbox"
                      checked={allOnPageSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all rental listings on this page"
                      className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-[#2563EB] align-middle"
                    />
                  </th>
                  <th className="px-4 py-3.5">Rental ID</th>
                  <th className="px-4 py-3.5">Listing</th>
                  <th className="px-4 py-3.5">Provider</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Rental Price</th>
                  <th className="px-4 py-3.5">Availability</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 text-[13px]">
                {listings.length ? (
                  listings.map((listing) => {
                    const statusMeta = STATUS_BADGES[listing.status] || {
                      label: listing.status || 'Unknown',
                      className: 'bg-slate-200 text-slate-700',
                    };
                    const availableAssets = listing.availableAssets ?? 0;
                    const totalAssets = listing.totalAssets ?? 0;
                    const hasOpenReports = (listing.openReportsCount ?? 0) > 0;
                    const Icon = getListingIcon(listing);
                    const isBusy = busyListingId === listing.id;

                    return (
                      <tr key={listing.id} className="transition-colors hover:bg-slate-50/70">
                        <td className="py-3.5 pl-5 pr-3">
                          <input
                            type="checkbox"
                            checked={selectedListingIds.includes(Number(listing.id))}
                            onChange={() => toggleListingSelection(listing.id)}
                            aria-label={`Select ${listing.title}`}
                            className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-[#2563EB] align-middle"
                          />
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleOpenDetails(listing)}
                            className="cursor-pointer font-medium text-[#2563EB] hover:underline"
                          >
                            #{listing.id}
                          </button>
                        </td>

                        <td className="px-4 py-3.5 font-medium text-slate-900">
                          <div className="flex items-center gap-3">
                            {listing.images?.[0]?.imageUrl ? (
                              <img
                                src={listing.images[0].imageUrl}
                                alt=""
                                className="h-10 w-10 shrink-0 rounded-md bg-slate-100 object-cover"
                              />
                            ) : (
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-500">
                                <Icon className="h-5 w-5" />
                              </span>
                            )}
                            <span className="line-clamp-2 max-w-50">{listing.title}</span>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-slate-700">
                          <span className="line-clamp-2 max-w-38.75">
                            {getProviderName(listing.provider)}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-slate-500">
                          <span className="line-clamp-2 max-w-37.5">
                            {listing.category?.name || 'Uncategorized'}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 font-semibold text-slate-800 whitespace-nowrap">
                          {formatRentalPrice(listing.rentalPrice, listing.rentalPeriod)}
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="inline-flex items-center gap-2 text-slate-700">
                            <span
                              className={`h-2 w-2 rounded-full ${getAvailabilityDotClass(
                                availableAssets,
                                totalAssets
                              )}`}
                            />
                            <span>
                              {availableAssets} / {totalAssets} Available
                            </span>
                          </span>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <span
                              className={`inline-flex rounded-md px-2.5 py-1 text-[11px] font-semibold leading-none ${statusMeta.className}`}
                            >
                              {statusMeta.label}
                            </span>
                            {listing.status === 'ACTIVE' && hasOpenReports && (
                              <Flag
                                className="h-3.5 w-3.5 fill-[#EF4444] text-[#EF4444]"
                                aria-label={`${listing.openReportsCount} open report(s)`}
                                title={`${listing.openReportsCount} open report(s)`}
                              />
                            )}
                          </div>
                        </td>

                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-3.5">
                            <button
                              type="button"
                              onClick={() => handleOpenDetails(listing)}
                              className="cursor-pointer text-[13px] font-medium text-[#2563EB] hover:text-blue-700"
                            >
                              View
                            </button>

                            {listing.status === 'ACTIVE' && hasOpenReports && (
                              <button
                                type="button"
                                onClick={() => handleOpenDetails(listing, true)}
                                className="h-8 cursor-pointer rounded-lg border border-blue-400 bg-white px-3 text-[12.5px] font-medium text-[#2563EB] transition-colors hover:bg-blue-50"
                              >
                                Review Reports
                              </button>
                            )}

                            {listing.status === 'ACTIVE' && !hasOpenReports && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setStatusNote('');
                                  setErrorMessage('');
                                  setStatusDialog({ listing, mode: 'SUSPEND' });
                                }}
                                className="h-8 min-w-21 cursor-pointer rounded-lg border border-red-300 bg-white px-3 text-[12.5px] font-medium text-[#EF4444] transition-colors hover:bg-red-50 disabled:opacity-60"
                              >
                                Suspend
                              </button>
                            )}

                            {(listing.status === 'DEACTIVATED' || listing.status === 'SUSPENDED') && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleListingStatusChange(listing, 'ACTIVE', '', 'activated')
                                }
                                className="h-8 min-w-21 cursor-pointer rounded-lg border border-blue-400 bg-white px-3 text-[12.5px] font-medium text-[#2563EB] transition-colors hover:bg-blue-50 disabled:opacity-60"
                              >
                                {isBusy ? 'Saving...' : 'Activate'}
                              </button>
                            )}

                            {listing.status === 'PENDING_REVIEW' && (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleListingStatusChange(listing, 'ACTIVE', '', 'approved')
                                  }
                                  className="h-8 min-w-20.5 cursor-pointer rounded-lg border border-blue-400 bg-white px-3 text-[12.5px] font-medium text-[#2563EB] transition-colors hover:bg-blue-50 disabled:opacity-60"
                                >
                                  {isBusy ? 'Saving...' : 'Approve'}
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    setStatusNote('');
                                    setErrorMessage('');
                                    setStatusDialog({ listing, mode: 'REJECT' });
                                  }}
                                  className="h-8 min-w-18.5 cursor-pointer rounded-lg border border-red-300 bg-white px-3 text-[12.5px] font-medium text-[#EF4444] transition-colors hover:bg-red-50 disabled:opacity-60"
                                >
                                  Reject
                                </button>
                              </>
                            )}

                            {listing.status === 'REPORTED' && (
                              <button
                                type="button"
                                onClick={() => handleOpenDetails(listing, true)}
                                className="cursor-pointer text-[13px] font-medium text-[#2563EB] hover:text-blue-700"
                              >
                                View Reports
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={9} className="px-6 py-12 text-center text-slate-400">
                      No matching rental listings found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      {!loading && !loadError && (
        <Pagination
          page={page}
          limit={PAGE_LIMIT}
          total={total}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      )}

      {/* Bulk Delete Dialog */}
      {deleteDialogOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-900/45 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-rentals-title"
            className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
              <div>
                <h2 id="delete-rentals-title" className="font-bold text-slate-900">
                  Delete selected rental listings?
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedListingIds.length} selected listing{selectedListingIds.length === 1 ? '' : 's'} will be permanently removed if they have no booking history. Each provider will be notified.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !deleteBusy && setDeleteDialogOpen(false)}
                disabled={deleteBusy}
                aria-label="Close delete confirmation"
                className="cursor-pointer p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5">
              <label htmlFor="rental-delete-note" className="block text-xs font-semibold text-slate-700">
                Note for each provider <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <textarea
                id="rental-delete-note"
                value={deleteNote}
                onChange={(event) => setDeleteNote(event.target.value)}
                maxLength={1000}
                rows={4}
                placeholder="Explain why these rental listings are being removed..."
                className="mt-2 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
              />
              {deleteError && <p role="alert" className="mt-2 text-xs text-red-700">{deleteError}</p>}
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
              <button
                type="button"
                disabled={deleteBusy}
                onClick={() => setDeleteDialogOpen(false)}
                className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteBusy}
                onClick={handleDeleteListings}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-60"
              >
                {deleteBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {deleteBusy ? 'Deleting...' : 'Delete Selected'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Suspend / Reject Dialog */}
      {statusDialog && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-900/45 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="rental-status-dialog-title"
            className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 id="rental-status-dialog-title" className="font-bold text-slate-900">
                {statusDialog.mode === 'REJECT'
                  ? 'Reject pending rental review?'
                  : 'Suspend rental listing?'}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                The provider will be notified that “{statusDialog.listing.title}” has been{' '}
                {statusDialog.mode === 'REJECT' ? 'rejected and suspended' : 'suspended'}.
              </p>
            </div>
            <div className="p-5">
              <label htmlFor="rental-suspension-note" className="block text-xs font-semibold text-slate-700">
                Note for provider <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <textarea
                id="rental-suspension-note"
                value={statusNote}
                onChange={(event) => setStatusNote(event.target.value)}
                maxLength={1000}
                rows={4}
                placeholder={
                  statusDialog.mode === 'REJECT'
                    ? 'Explain what changes are needed before approval...'
                    : 'Explain why this rental listing is being suspended...'
                }
                className="mt-2 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
              <button
                type="button"
                disabled={busyListingId === statusDialog.listing.id}
                onClick={() => setStatusDialog(null)}
                className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyListingId === statusDialog.listing.id}
                onClick={handleConfirmStatusDialog}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#EF4444] px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-600 disabled:opacity-60"
              >
                {busyListingId === statusDialog.listing.id && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                {busyListingId === statusDialog.listing.id
                  ? 'Saving...'
                  : statusDialog.mode === 'REJECT'
                    ? 'Reject Listing'
                    : 'Suspend Listing'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rental Listing Details Modal */}
      {(detailLoading || detailError || detailListing) && (
        <RentalListingDetailsModal
          listing={detailListing}
          loading={detailLoading}
          error={detailError}
          busy={Boolean(busyListingId)}
          focusReports={detailFocusReports}
          onDecision={handleReportDecision}
          onStatusAction={handleModalStatusAction}
          onViewProvider={handleViewProvider}
          onClose={() => {
            setDetailListing(null);
            setDetailError('');
            setDetailFocusReports(false);
          }}
        />
      )}

      {/* Provider Details Modal (Read-only) */}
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
