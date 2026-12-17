import {
  Archive,
  Car,
  Flag,
  LayoutGrid,
  Monitor,
  ShieldCheck,
  Star,
  Store,
  Tag,
  Users,
} from 'lucide-react';

export const ADMIN_NAV_ITEMS = [
  { path: '/', label: 'Dashboard', hideHeaderSearch: true, icon: LayoutGrid },
  {
    path: '/users',
    label: 'Users',
    headerTitle: 'User Management',
    hideHeaderSearch: true,
    icon: Users,
  },
  {
    path: '/providers',
    label: 'Providers',
    headerTitle: 'Provider Management',
    hideHeaderSearch: true,
    icon: Store,
  },
  {
    path: '/verifications',
    label: 'Verifications',
    headerTitle: 'Provider Verifications',
    hideHeaderSearch: true,
    icon: ShieldCheck,
    badgeKey: 'pendingVerifications',
    badge: 0,
  },
  {
    path: '/marketplace-listings',
    label: 'Marketplace Listings',
    hideHeaderSearch: true,
    icon: Archive,
  },
  {
    path: '/rental-listings',
    label: 'Rental Listings',
    headerTitle: 'Rental Listings Management',
    hideHeaderSearch: true,
    icon: Car,
  },
  {
    path: '/categories',
    label: 'Categories',
    headerTitle: 'Category Management',
    hideHeaderSearch: true,
    icon: Tag,
  },
  { path: '/reports', label: 'Reports', icon: Flag, badgeKey: 'openReports', hideHeaderSearch: true },
  { path: '/reviews', label: 'Reviews', headerTitle: 'Review Management', hideHeaderSearch: true, icon: Star },
  { path: '/system-monitor', label: 'System Monitor', hideHeaderSearch: true, icon: Monitor },
];

