import { useEffect, useState } from 'react';
import { extractApiError } from '../services/authService';
import { fetchAdminMarketplaceListings } from '../services/marketplaceManagementService';

const LISTING_STATUSES = [
  { value: '', label: 'All' },
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'SOLD', label: 'Sold' },
  { value: 'DEACTIVATED', label: 'Suspended' },
  { value: 'REPORTED', label: 'Reported' },
];

export default function MarketplaceListingsPage() {
  const [activeStatus, setActiveStatus] = useState('');
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchAdminMarketplaceListings({ page, limit: 6, status: activeStatus })
      .then((response) => {
        if (active) {
          setListings(response.data?.listings || []);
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
  }, [activeStatus, page]);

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
            onClick={() => setActiveStatus(status.value)}
            className="rounded-full border border-slate-200 px-3 py-2 text-xs"
          >
            {status.label}
          </button>
        ))}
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
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {listings.map((listing) => (
            <li key={listing.id} className="px-4 py-3 text-sm text-slate-800">
              {listing.title}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
