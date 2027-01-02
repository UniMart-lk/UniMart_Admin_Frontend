import { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ADMIN_NAV_ITEMS } from '../../config/navigation';
import { useAuth } from '../../context/useAuth';
import api from '../../services/api';
import Sidebar from './Sidebar';
import TopHeader from './TopHeader';
import AdminAccountModal from './AdminAccountModal';

/**
 * Responsive shell wrapping all UniMart Admin views.
 */
export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [adminModalTab, setAdminModalTab] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [supportUnread,setSupportUnread] = useState(0);
  useEffect(() => {
    let version=0;
    const refresh=async()=>{
      const request=++version;
      try {
        const {data}=await api.get('/support?countOnly=true');
        if(request===version)setSupportUnread(data.unread);
      } catch { /* Keep the previous badge until the next refresh. */ }
    };
    refresh();
    const timer=setInterval(refresh,15000);
    window.addEventListener('support-read',refresh);
    return ()=>{version++;clearInterval(timer);window.removeEventListener('support-read',refresh);};
  },[]);
  const [openReports, setOpenReports] = useState(0);

  useEffect(() => {
    let request = 0;
    const refresh = async () => {
      const current = ++request;
      try {
        const response = await api.get('/admin/marketplace-reports', { params: { countOnly: true } });
        if (request === current) setOpenReports(response.data.total);
      } catch {
        // Keep the last successful count until the next refresh.
      }
    };
    refresh();
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    window.addEventListener('unimart-reports-updated', refresh);
    return () => {
      request++;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('unimart-reports-updated', refresh);
    };
  }, []);

  const [pendingVerifications, setPendingVerifications] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();
  const { admin, logout } = useAuth();

  const refreshBadgeCounts = useCallback(() => {
    api
      .get('/admin/analytics/dashboard/badges')
      .then((res) => {
        const pending = res.data?.data?.pendingProviders;
        if (typeof pending === 'number') {
          setPendingVerifications(pending);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshBadgeCounts();

    const handleUpdated = (event) => {
      const count = event?.detail?.pendingCount;
      if (typeof count === 'number') {
        setPendingVerifications(count);
      } else {
        refreshBadgeCounts();
      }
    };

    window.addEventListener('unimart-verifications-updated', handleUpdated);
    return () =>
      window.removeEventListener(
        'unimart-verifications-updated',
        handleUpdated
      );
  }, [refreshBadgeCounts]);

  const currentNav =
    ADMIN_NAV_ITEMS.find((item) =>
      item.path === '/'
        ? location.pathname === '/' || location.pathname === '/dashboard'
        : location.pathname.startsWith(item.path)
    ) || ADMIN_NAV_ITEMS[0];

  const isVerificationDetails = /^\/verifications\/[^/]+/.test(
    location.pathname
  );
  const headerTitle = isVerificationDetails
    ? 'Verification Details'
    : currentNav.headerTitle || currentNav.label;

  const adminName = admin?.userProfile?.fullName || 'Super Admin';

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="h-dvh overflow-hidden bg-[#F8FAFC] flex text-slate-900">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
        onOpenAdminProfile={() => setAdminModalTab('profile')}
        adminName={adminName}
        badgeCounts={{ pendingVerifications, openReports, supportUnread }}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopHeader
          title={headerTitle}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenSidebar={() => setSidebarOpen(true)}
          onOpenAdminProfile={() => setAdminModalTab('profile')}
          onOpenAddAdmin={() => setAdminModalTab('admins')}
          showSearch={!currentNav.hideHeaderSearch}
        />

        <main key={location.state?.notification ? location.key : location.pathname} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
          <Outlet context={{ searchQuery, setSearchQuery }} />
        </main>
      </div>

      {adminModalTab && (
        <AdminAccountModal
          initialTab={adminModalTab}
          onClose={() => setAdminModalTab(null)}
        />
      )}
    </div>
  );
}

