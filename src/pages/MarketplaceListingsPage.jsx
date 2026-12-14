import { BookOpen, Package, Smartphone, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { extractApiError } from '../services/authService';
import { fetchAdminMarketplaceListings } from '../services/marketplaceManagementService';

const LISTING_STATUSES = [
  { value: '', label: 'All', countKey: 'all' },
  { value: 'AVAILABLE', label: 'Available', countKey: 'available' },
  { value: 'SOLD', label: 'Sold', countKey: 'sold' },
  { value: 'DEACTIVATED', label: 'Suspended', countKey: 'deactivated' },
  { value: 'REPORTED', label: 'Reported', countKey: 'reported' },
];

const STATUS_STYLES = {
  AVAILABLE: 'bg-emerald-500 text-white',
  SOLD: 'bg-slate-400 text-white',
  SUSPENDED: 'bg-amber-600 text-white',
  REPORTED: 'bg-red-500 text-white',
};

function getListingStatus(listing) {
  if (listing.reports?.some((report) =>
    ['PENDING', 'UNDER_REVIEW'].includes(report.status)
  )) {
    return 'REPORTED';
  }
  return listing.status === 'DEACTIVATED' ? 'SUSPENDED' : listing.status;
}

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
  const [categories, setCategories] = useState([]);
  const [counts, setCounts] = useState({});
  const [selectedListingIds, setSelectedListingIds] = useState([]);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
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
    setLoading(true);
    fetchAdminMarketplaceListings({
      page,
      limit: 6,
      search: debouncedSearch,
      status: activeStatus,
      category,
      sort,
    })
      .then((response) => {
        if (active) {
          setListings(response.data?.listings || []);
          setCategories(response.data?.categories || []);
          if (response.counts) setCounts(response.counts);
          setErrorMessage('');
        }
      })
      .catch((error) => {
        if (active) {
          setErrorMessage(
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
  }, [activeStatus, category, debouncedSearch, page, sort]);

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

  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-xl font-bold text-slate-900">Marketplace Listings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Review and manage products listed on UniMart.
        </p>
      </header>
      <div className="flex flex-wrap gap-2">
        {LISTING_STATUSES.map((status) => (
          <button
            key={status.value || 'all'}
            type="button"
            aria-pressed={activeStatus === status.value}
            onClick={() => {
              setActiveStatus(status.value);
              setPage(1);
            }}
            className={`rounded-full border px-3 py-2 text-xs ${
              activeStatus === status.value
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            {status.label} ({Number(counts[status.countKey] || 0).toLocaleString()})
          </button>
        ))}
      </div>
      {selectedListingIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5">
          <span className="text-sm font-semibold text-blue-600">
            {selectedListingIds.length} selected
          </span>
          <button
            type="button"
            onClick={() => setDeleteDialogOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 text-xs font-semibold text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete selected
          </button>
        </div>
      )}
      <label className="block max-w-sm">
        <span className="sr-only">Search marketplace listings</span>
        <input
          type="search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search products or providers..."
          className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-blue-500 focus:outline-none"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <select
          value={category}
          onChange={(event) => {
            setCategory(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by category"
          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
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
          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
        >
          <option value="recent">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="title_asc">Title: A-Z</option>
        </select>
      </div>
      {loading ? (
        <p className="py-12 text-center text-sm text-slate-500">
          Loading marketplace listings...
        </p>
      ) : errorMessage ? (
        <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {errorMessage}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-100 text-xs uppercase text-slate-500">
              <tr>
                <th className="w-11 pl-5 pr-2 py-3">
                  <input
                    type="checkbox"
                    checked={allOnPageSelected}
                    onChange={toggleSelectAll}
                    aria-label="Select all marketplace listings on this page"
                    className="h-4 w-4 accent-blue-600"
                  />
                </th>
                <th className="px-5 py-3">Listing</th>
                <th className="px-4 py-3">Provider</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {listings.length ? listings.map((listing) => (
                <tr key={listing.id}>
                  <td className="pl-5 pr-2 py-3">
                    <input
                      type="checkbox"
                      checked={selectedListingIds.includes(Number(listing.id))}
                      onChange={() => toggleListingSelection(listing.id)}
                      aria-label={`Select ${listing.title}`}
                      className="h-4 w-4 accent-blue-600"
                    />
                  </td>
                  <td className="px-5 py-3 font-medium text-slate-900">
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
                  <td className="px-4 py-3 text-slate-700">{getProviderName(listing.provider)}</td>
                  <td className="px-4 py-3 text-slate-500">{listing.category?.name || 'Uncategorized'}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">{formatPrice(listing.price)}</td>
                  <td className="px-4 py-3">
                    {(() => {
                      const status = getListingStatus(listing);
                      return (
                        <span className={`inline-flex rounded-md px-2.5 py-1 text-[11px] font-semibold ${STATUS_STYLES[status] || 'bg-slate-200 text-slate-700'}`}>
                          {status || 'Unknown'}
                        </span>
                      );
                    })()}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button type="button" className="font-semibold text-blue-600">View</button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={7} className="px-6 py-14 text-center text-slate-400">
                    No matching marketplace listings found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
