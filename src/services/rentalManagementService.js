import api from './api';

export async function fetchAdminRentalListings({
  page = 1,
  limit = 6,
  search = '',
  status = '',
  category = '',
  availability = '',
  sort = 'recent',
} = {}) {
  const params = { page, limit, sort };
  if (search.trim()) params.search = search.trim();
  if (status) params.status = status;
  if (category) params.category = category;
  if (availability) params.availability = availability;

  const response = await api.get('/admin/rental-listings', { params });
  return response.data;
}

export async function fetchAdminRentalListingById(listingId) {
  const response = await api.get(`/admin/rental-listings/${listingId}`);
  return response.data?.data?.listing;
}

export async function updateAdminRentalListingStatus(listingId, status, note = '') {
  const response = await api.patch(`/admin/rental-listings/${listingId}/status`, {
    status,
    note,
  });
  return response.data;
}

export async function bulkUpdateAdminRentalListingStatus(ids, status, note = '') {
  const response = await api.patch('/admin/rental-listings/bulk-status', {
    ids,
    status,
    note,
  });
  return response.data;
}

export async function reviewRentalReport(listingId, reportId, decision, note = '') {
  const response = await api.patch(`/admin/rental-listings/${listingId}/reports/${reportId}`, {
    decision,
    note,
  });
  window.dispatchEvent(new Event('unimart-reports-updated'));
  return response.data;
}

export async function bulkDeleteAdminRentalListings(ids, note = '') {
  const response = await api.delete('/admin/rental-listings', {
    data: { ids, note },
  });
  return response.data;
}
