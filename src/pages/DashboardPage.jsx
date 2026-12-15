import { Archive, Flag, Store, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import KpiCard from '../components/dashboard/KpiCard';
import ListingsCategoryChart from '../components/dashboard/ListingsCategoryChart';
import RecentActivityTable from '../components/dashboard/RecentActivityTable';
import UserGrowthChart from '../components/dashboard/UserGrowthChart';
import api from '../services/api';

/**
 * Primary UniMart Admin Dashboard overview screen.
 */
export default function DashboardPage() {
  const { searchQuery = '' } = useOutletContext() || {};
  const [showAllActivity, setShowAllActivity] = useState(false);
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState(null);
  const [userGrowth, setUserGrowth] = useState([]);
  const [listingsByCategory, setListingsByCategory] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);

  useEffect(() => {
    let active = true;
    api
      .get('/admin/analytics/metrics')
      .then((res) => {
        if (!active) return;
        const payload = res.data?.data || {};
        setMetrics(payload.metrics || null);
        setUserGrowth(Array.isArray(payload.userGrowth) ? payload.userGrowth : []);
        setListingsByCategory(
          Array.isArray(payload.listingsByCategory) ? payload.listingsByCategory : []
        );
        setRecentActivity(
          Array.isArray(payload.recentActivity) ? payload.recentActivity : []
        );
      })
      .catch(() => {
        if (!active) return;
        setMetrics(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const totalBuyers = metrics?.totalBuyers ?? 0;
  const newBuyersThisWeek = metrics?.newBuyersThisWeek ?? 0;
  const verifiedProviders = metrics?.verifiedProviders ?? 0;
  const pendingProviders = metrics?.pendingProviders ?? 0;
  const activeListings = metrics?.activeListings ?? 0;
  const newListingsThisWeek = metrics?.newListingsThisWeek ?? 0;
  const pendingReports = metrics?.pendingReports ?? 0;

  const kpiCards = [
    {
      id: 'total-users',
      icon: User,
      iconBgClass: 'bg-[#EFF6FF]',
      iconColorClass: 'text-[#2563EB]',
      value: loading ? '—' : totalBuyers.toLocaleString(),
      label: 'Total Users',
      subtext: loading ? 'Loading...' : `+${newBuyersThisWeek} this week`,
      subtextColorClass: 'text-[#10B981]',
    },
    {
      id: 'total-providers',
      icon: Store,
      iconBgClass: 'bg-[#ECFDF5]',
      iconColorClass: 'text-[#10B981]',
      value: loading ? '—' : verifiedProviders.toLocaleString(),
      label: 'Verified Providers',
      subtext: loading
        ? 'Loading...'
        : pendingProviders > 0
          ? `${pendingProviders} pending review`
          : 'All verified',
      subtextColorClass: pendingProviders > 0 ? 'text-[#D97706]' : 'text-[#10B981]',
    },
    {
      id: 'active-listings',
      icon: Archive,
      iconBgClass: 'bg-[#FEF3C7]',
      iconColorClass: 'text-[#D97706]',
      value: loading ? '—' : activeListings.toLocaleString(),
      label: 'Active Listings',
      subtext: loading ? 'Loading...' : `+${newListingsThisWeek} this week`,
      subtextColorClass: 'text-[#10B981]',
    },
    {
      id: 'pending-reports',
      icon: Flag,
      iconBgClass: 'bg-[#FEE2E2]',
      iconColorClass: 'text-[#EF4444]',
      value: loading ? '—' : pendingReports.toLocaleString(),
      label: 'Pending Reports',
      subtext: loading
        ? 'Loading...'
        : pendingReports > 0
          ? 'Needs attention'
          : 'All clear',
      subtextColorClass: pendingReports > 0 ? 'text-[#EF4444]' : 'text-[#10B981]',
    },
  ];

  const normalized = searchQuery.trim().toLowerCase();
  const matchingRows = normalized
    ? recentActivity.filter(
        (row) =>
          row.user.toLowerCase().includes(normalized) ||
          row.action.toLowerCase().includes(normalized) ||
          row.status.toLowerCase().includes(normalized) ||
          row.time.toLowerCase().includes(normalized)
      )
    : recentActivity;

  const visibleRows = showAllActivity ? matchingRows : matchingRows.slice(0, 5);

  return (
    <div className="space-y-5 max-w-[1400px]">
      {/* Top 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {kpiCards.map((card) => (
          <KpiCard key={card.id} {...card} />
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <UserGrowthChart series={userGrowth} loading={loading} />
        <ListingsCategoryChart categories={listingsByCategory} loading={loading} />
      </div>

      {/* Recent Activity Table */}
      <RecentActivityTable
        rows={visibleRows}
        onViewAll={() => setShowAllActivity((prev) => !prev)}
      />
    </div>
  );
}

