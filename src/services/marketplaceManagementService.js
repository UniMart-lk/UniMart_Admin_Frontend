import api from './api';

export async function fetchAdminMarketplaceListings({
  page = 1,
  limit = 6,
  search = '',
  status = '',
  category = '',
  sort = 'recent',
} = {}) {
  const params = { page, limit, sort };
  if (search.trim()) params.search = search.trim();
  if (status) params.status = status;
  if (category) params.category = category;

  const response = await api.get('/admin/marketplace-listings', { params });
  return response.data;
}

export async function fetchAdminMarketplaceListingById(listingId) {
  const response = await api.get(`/admin/marketplace-listings/${listingId}`);
  return response.data?.data?.listing;
}

export async function updateAdminMarketplaceListingStatus(listingId, status, note = '') {
  const response = await api.patch(`/admin/marketplace-listings/${listingId}/status`, {
    status,
    note,
  });
  return response.data;
}

export async function fetchMarketplaceReports(queue, page) {
  const response = await api.get('/admin/marketplace-reports', { params: { queue, page } });
  return response.data;
}

export async function reviewMarketplaceReport(listingId, reportId, decision) {
  await api.patch(`/admin/marketplace-listings/${listingId}/reports/${reportId}`, { decision });
  window.dispatchEvent(new Event('unimart-reports-updated'));
}

export async function bulkDeleteAdminMarketplaceListings(ids, note = '') {
  const response = await api.delete('/admin/marketplace-listings', {
    data: { ids, note },
  });
  return response.data;
}
