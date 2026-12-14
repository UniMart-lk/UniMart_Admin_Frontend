import { X } from 'lucide-react';

export default function MarketplaceListingDetailsModal({
  listing,
  loading,
  error,
  onClose,
}) {
  if (!listing && !loading && !error) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="marketplace-listing-title"
        className="w-full max-w-3xl max-h-[92vh] overflow-hidden rounded-2xl bg-white"
      >
        <header className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 id="marketplace-listing-title" className="font-bold text-slate-900">
            Marketplace Product Details
          </h2>
          <button type="button" onClick={onClose} aria-label="Close product details">
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="overflow-y-auto p-6">
          {loading ? (
            <p className="py-16 text-center text-sm text-slate-500">
              Loading product details...
            </p>
          ) : error ? (
            <p role="alert" className="text-sm text-red-700">{error}</p>
          ) : (
            <h3 className="text-xl font-bold text-slate-900">{listing?.title}</h3>
          )}
        </div>
      </div>
    </div>
  );
}
