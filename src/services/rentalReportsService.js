import api from './api';

const VALID_TYPES = ['listing', 'chat', 'all'];
const VALID_QUEUES = ['open', 'approved', 'dismissed'];
const VALID_DECISIONS = ['approve', 'dismiss'];

// Validate report ID
function validateReportId(reportId) {
  const id = Number(reportId);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error('Invalid report ID.');
  }

  return id;
}

// Fetch rental reports
export async function fetchRentalReports(
  type = 'listing',
  queue = 'open',
  page = 1
) {
  if (!VALID_TYPES.includes(type)) {
    throw new Error('Invalid report type.');
  }

  if (!VALID_QUEUES.includes(queue)) {
    throw new Error('Invalid report queue.');
  }

  if (!Number.isSafeInteger(page) || page < 1) {
    throw new Error('Invalid page number.');
  }

  const response = await api.get('/admin/rental-reports', {
    params: { type, queue, page },
  });

  return response.data;
}

// Fetch a specific rental report
export async function fetchRentalReport(
  reportId,
  { signal } = {}
) {
  const id = validateReportId(reportId);

  const response = await api.get(
    `/admin/rental-reports/${id}`,
    { signal }
  );

  return response.data;
}

// Approve or dismiss a rental report
export async function decideRentalReport(
  reportId,
  decision,
  note = ''
) {
  const id = validateReportId(reportId);

  if (!VALID_DECISIONS.includes(decision)) {
    throw new Error('Invalid report decision.');
  }

  if (typeof note !== 'string' || note.length > 1000) {
    throw new Error('Admin notes must not exceed 1000 characters.');
  }

  const response = await api.patch(
    `/admin/rental-reports/${id}`,
    {
      decision,
      note: note.trim(),
    }
  );

  // Refresh admin report counts
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new Event('unimart-reports-updated')
    );
  }

  return response.data;
}