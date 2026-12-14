import { useState } from 'react';

const LISTING_STATUSES = [
  { value: '', label: 'All' },
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'SOLD', label: 'Sold' },
  { value: 'DEACTIVATED', label: 'Suspended' },
  { value: 'REPORTED', label: 'Reported' },
];

export default function MarketplaceListingsPage() {
  const [activeStatus, setActiveStatus] = useState('');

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
    </section>
  );
}
