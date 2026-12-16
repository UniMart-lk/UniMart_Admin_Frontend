import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle2,
  Cloud,
  Database,
  FolderOpen,
  Image as ImageIcon,
  KeyRound,
  Mail,
  MessageSquare,
  RefreshCw,
  Server,
  ShieldAlert,
  Store,
  UserCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../services/api';

function formatUptime(totalSeconds = 0) {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const days = Math.floor(sec / 86400);
  const hours = Math.floor((sec % 86400) / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m ${sec % 60}s`;
}

function formatBytesToGB(bytes = 0) {
  return `${(bytes / (1024 ** 3)).toFixed(2)} GB`;
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function formatTimeOnly(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

function statusDotColor(status) {
  const s = String(status || '').toLowerCase();
  if (['online', 'connected', 'operational'].includes(s)) return 'bg-[#10B981]';
  if (['degraded', 'paused'].includes(s)) return 'bg-[#F59E0B]';
  return 'bg-[#EF4444]';
}

function statusTextColor(status) {
  const s = String(status || '').toLowerCase();
  if (['online', 'connected', 'operational'].includes(s)) return 'text-[#059669]';
  if (['degraded', 'paused'].includes(s)) return 'text-[#D97706]';
  return 'text-[#DC2626]';
}

function severityBadgeClass(severity) {
  if (severity === 'Critical') return 'bg-[#B91C1C] text-white';
  if (severity === 'Error') return 'bg-[#EF4444] text-white';
  return 'bg-[#F59E0B] text-white';
}

function polarToCartesian(cx, cy, radius, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function createDonutPath(cx, cy, outerR, innerR, startAngle, endAngle) {
  const os = polarToCartesian(cx, cy, outerR, startAngle);
  const oe = polarToCartesian(cx, cy, outerR, endAngle);
  const ie = polarToCartesian(cx, cy, innerR, endAngle);
  const is = polarToCartesian(cx, cy, innerR, startAngle);
  const large = endAngle - startAngle > 180 ? 1 : 0;
  return [
    `M ${os.x.toFixed(2)} ${os.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${large} 1 ${oe.x.toFixed(2)} ${oe.y.toFixed(2)}`,
    `L ${ie.x.toFixed(2)} ${ie.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${large} 0 ${is.x.toFixed(2)} ${is.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function LatencyAreaChart({ series = [] }) {
  const width = 460;
  const height = 165;
  const padX = 16;
  const padTop = 14;
  const padBottom = 14;

  if (!series.length) {
    return (
      <div className="h-44 flex items-center justify-center text-sm text-slate-400">
        Waiting for API request samples...
      </div>
    );
  }

  const ptsSource = series.length === 1 ? [series[0], series[0]] : series;
  const values = ptsSource.map((p) => p.value);
  const maxVal = Math.max(20, ...values, 1);
  const minVal = 0;

  const points = ptsSource.map((item, idx) => {
    const x = padX + (idx / (ptsSource.length - 1)) * (width - padX * 2);
    const y =
      padTop +
      (1 - (item.value - minVal) / (maxVal - minVal)) * (height - padTop - padBottom);
    return { ...item, x, y };
  });

  const linePath = points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const baselineY = height - padBottom;
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${baselineY} L ${points[0].x.toFixed(1)} ${baselineY} Z`;

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-40">
        <defs>
          <linearGradient id="latencyFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0.2, 0.45, 0.7, 0.95].map((ratio, idx) => (
          <line
            key={idx}
            x1={padX}
            x2={width - padX}
            y1={padTop + ratio * (height - padTop - padBottom)}
            y2={padTop + ratio * (height - padTop - padBottom)}
            stroke="#E2E8F0"
            strokeDasharray="3 3"
          />
        ))}
        <path d={areaPath} fill="url(#latencyFill)" />
        <path
          d={linePath}
          fill="none"
          stroke="#2563EB"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div className="flex items-center justify-between px-2 text-[11px] text-slate-400">
        <span>{points[0]?.time}</span>
        {points.length > 2 && <span>{points[Math.floor(points.length / 2)]?.time}</span>}
        <span>{points[points.length - 1]?.time}</span>
      </div>
    </div>
  );
}

function RealtimeActivityChart({ timeline = [] }) {
  const width = 820;
  const height = 190;
  const padX = 16;
  const padTop = 16;
  const padBottom = 16;

  if (!timeline.length) {
    return (
      <div className="h-44 flex items-center justify-center text-sm text-slate-400">
        Collecting live session timeline...
      </div>
    );
  }

  const source = timeline.length === 1 ? [timeline[0], timeline[0]] : timeline;
  const maxVal = Math.max(
    4,
    ...source.map((p) => Math.max(p.users || 0, p.providers || 0, p.admins || 0))
  );

  const buildPath = (key) =>
    source
      .map((item, idx) => {
        const x = padX + (idx / (source.length - 1)) * (width - padX * 2);
        const y =
          padTop +
          (1 - (Number(item[key] || 0) / maxVal)) * (height - padTop - padBottom);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-48">
        {[0.15, 0.4, 0.65, 0.9].map((ratio, idx) => (
          <line
            key={idx}
            x1={padX}
            x2={width - padX}
            y1={padTop + ratio * (height - padTop - padBottom)}
            y2={padTop + ratio * (height - padTop - padBottom)}
            stroke="#E2E8F0"
            strokeDasharray="4 4"
          />
        ))}
        <path d={buildPath('users')} fill="none" stroke="#2563EB" strokeWidth="2.5" strokeLinecap="round" />
        <path d={buildPath('providers')} fill="none" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" />
        <path d={buildPath('admins')} fill="none" stroke="#8B5CF6" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <div className="flex items-center justify-between px-2 text-[11px] text-slate-400">
        <span>{source[0]?.time}</span>
        {source.length > 2 && <span>{source[Math.floor(source.length / 2)]?.time}</span>}
        <span>{source[source.length - 1]?.time}</span>
      </div>
    </div>
  );
}

const COMM_ICONS = {
  'realtime-messaging': MessageSquare,
  'email-delivery': Mail,
  'otp-verification': KeyRound,
  'in-app-notifications': Bell,
  'image-upload': ImageIcon,
};

export default function SystemMonitorPage() {
  const [activeTab, setActiveTab] = useState('overview'); // overview | performance | logs | activity
  const [refreshSeconds, setRefreshSeconds] = useState(30);
  const [rangeMinutes, setRangeMinutes] = useState(5);
  const [monitor, setMonitor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Modals
  const [showDbModal, setShowDbModal] = useState(false);
  const [showStorageModal, setShowStorageModal] = useState(false);
  const [showSessionsModal, setShowSessionsModal] = useState(false);
  const [showThresholdsModal, setShowThresholdsModal] = useState(false);
  const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);
  const [logSeverityFilter, setLogSeverityFilter] = useState('ALL');

  // Maintenance & Threshold form states
  const [maintenanceReason, setMaintenanceReason] = useState('');
  const [maintenanceSaving, setMaintenanceSaving] = useState(false);
  const [thresholdForm, setThresholdForm] = useState({
    apiLatencyWarningMs: '500',
    apiLatencyCriticalMs: '1500',
    memoryWarningPercent: '80',
  });

  const fetchMonitor = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      setError('');
      try {
        const res = await api.get('/admin/system-monitor', {
          params: { rangeMinutes },
        });
        const data = res.data?.data?.monitor;
        if (data) {
          setMonitor(data);
          if (data.alertThresholds) {
            setThresholdForm({
              apiLatencyWarningMs: String(data.alertThresholds.apiLatencyWarningMs || 500),
              apiLatencyCriticalMs: String(data.alertThresholds.apiLatencyCriticalMs || 1500),
              memoryWarningPercent: String(data.alertThresholds.memoryWarningPercent || 80),
            });
          }
          if (data.maintenance?.reason !== undefined) {
            setMaintenanceReason(data.maintenance.reason || '');
          }
        }
      } catch (err) {
        setError(err.response?.data?.message || err.message || 'Failed to load system telemetry.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [rangeMinutes]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await fetchMonitor(false);
    })();
    return () => {
      active = false;
    };
  }, [fetchMonitor]);

  useEffect(() => {
    if (!refreshSeconds) return undefined;
    const id = window.setInterval(() => {
      fetchMonitor(true);
    }, refreshSeconds * 1000);
    return () => window.clearInterval(id);
  }, [refreshSeconds, fetchMonitor]);

  const handleToggleMaintenance = async (nextEnabled, reasonOverride) => {
    setMaintenanceSaving(true);
    try {
      const res = await api.patch('/admin/system-monitor/maintenance', {
        enabled: nextEnabled,
        reason: reasonOverride !== undefined ? reasonOverride : maintenanceReason,
      });
      const updated = res.data?.data?.maintenance;
      if (updated) {
        setMonitor((prev) => (prev ? { ...prev, maintenance: updated } : prev));
      }
      setShowMaintenanceModal(false);
      fetchMonitor(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update maintenance mode.');
    } finally {
      setMaintenanceSaving(false);
    }
  };

  const handleSaveThresholds = async (e) => {
    e.preventDefault();
    try {
      await api.patch('/admin/system-monitor/thresholds', {
        apiLatencyWarningMs: Number(thresholdForm.apiLatencyWarningMs),
        apiLatencyCriticalMs: Number(thresholdForm.apiLatencyCriticalMs),
        memoryWarningPercent: Number(thresholdForm.memoryWarningPercent),
      });
      setShowThresholdsModal(false);
      fetchMonitor(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update alert thresholds.');
    }
  };

  const storageSlices = useMemo(() => {
    const items = (monitor?.services?.storage?.breakdown || []).filter((i) => i.count > 0);
    const total = items.reduce((sum, i) => sum + i.count, 0);
    if (!total) return [];
    const gap = items.length > 1 ? 2.4 : 0;
    return items.reduce(
      (acc, seg) => {
        const sweep = Math.min(359.5, (seg.count / total) * 360);
        acc.list.push({
          ...seg,
          path: createDonutPath(80, 80, 70, 46, acc.cursor + gap / 2, acc.cursor + sweep - gap / 2),
        });
        acc.cursor += sweep;
        return acc;
      },
      { cursor: -90, list: [] }
    ).list;
  }, [monitor]);

  const services = monitor?.services || {};
  const resources = monitor?.resources || {};
  const latency = monitor?.apiLatency || {};
  const alerts = monitor?.alerts || [];
  const logs = useMemo(() => monitor?.systemLogs || [], [monitor]);
  const adminActivity = monitor?.adminActivity || [];
  const maintenance = monitor?.maintenance || { enabled: false };

  const filteredLogs = useMemo(() => {
    if (logSeverityFilter === 'ALL') return logs;
    return logs.filter((l) => l.severity === logSeverityFilter);
  }, [logs, logSeverityFilter]);

  if (loading && !monitor) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
        Loading live system telemetry...
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-[1400px]">
      {/* Top Sub-Navigation & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'overview', label: 'Overview', icon: CheckCircle2 },
            { id: 'performance', label: 'Performance' },
            { id: 'logs', label: `System Logs${logs.length ? ` (${logs.length})` : ''}` },
            { id: 'activity', label: 'Admin Activity' },
          ].map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5" />}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-[13px] font-medium text-slate-700">
            <span
              className={`w-2 h-2 rounded-full ${
                monitor?.overallStatus === 'All operational'
                  ? 'bg-[#10B981]'
                  : monitor?.overallStatus === 'Degraded'
                    ? 'bg-[#F59E0B]'
                    : 'bg-[#EF4444]'
              }`}
            />
            <span>{monitor?.overallStatus || 'Checking...'}</span>
          </div>

          <select
            value={refreshSeconds}
            onChange={(e) => setRefreshSeconds(Number(e.target.value))}
            aria-label="Auto refresh interval"
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-[13px] font-medium text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value={10}>Every 10 seconds</option>
            <option value={30}>Every 30 seconds</option>
            <option value={60}>Every 60 seconds</option>
            <option value={0}>Manual only</option>
          </select>

          <button
            type="button"
            onClick={() => fetchMonitor(true)}
            disabled={refreshing}
            className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg border border-[#2563EB] bg-white text-[13px] font-medium text-[#2563EB] hover:bg-blue-50 transition cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Timestamp & Live Indicator */}
      <div className="flex flex-wrap items-center gap-2 text-[12px] text-slate-500">
        <span>Last updated: {formatTimeOnly(monitor?.generatedAt)}</span>
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
          <span className="w-2 h-2 rounded-full bg-[#10B981]" />
          Live Monitoring
        </span>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <>
          {/* 4 Service Health Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* Backend Server */}
            <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="flex items-center justify-between mb-3">
                <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                  <Server className="w-4.5 h-4.5" />
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </div>
              <p className="text-[12.5px] text-slate-500 font-medium">Backend Server</p>
              <div className="flex items-center gap-2 mt-1">
                <span className={`w-2 h-2 rounded-full ${statusDotColor(services.backend?.status)}`} />
                <span className={`text-[18px] font-bold ${statusTextColor(services.backend?.status)}`}>
                  {services.backend?.status || 'Online'}
                </span>
              </div>
              <p className="text-[12px] text-slate-600 mt-1.5">
                Uptime: {formatUptime(services.backend?.uptimeSeconds)}
              </p>
              <p className="text-[11.5px] text-slate-400 mt-0.5">{services.backend?.framework}</p>
            </div>

            {/* Database */}
            <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="flex items-center justify-between mb-3">
                <div className="w-9 h-9 rounded-lg bg-[#ECFDF5] text-[#10B981] flex items-center justify-center">
                  <Database className="w-4.5 h-4.5" />
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </div>
              <p className="text-[12.5px] text-slate-500 font-medium">Database</p>
              <div className="flex items-center gap-2 mt-1">
                <span className={`w-2 h-2 rounded-full ${statusDotColor(services.database?.status)}`} />
                <span className={`text-[18px] font-bold ${statusTextColor(services.database?.status)}`}>
                  {services.database?.status || 'Disconnected'}
                </span>
              </div>
              <p className="text-[12px] text-slate-600 mt-1.5">
                Response time:{' '}
                {services.database?.responseTimeMs !== null
                  ? `${services.database?.responseTimeMs} ms`
                  : 'N/A'}
              </p>
              <p className="text-[11.5px] text-slate-400 mt-0.5">{services.database?.engine}</p>
            </div>

            {/* File Storage */}
            <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="flex items-center justify-between mb-3">
                <div className="w-9 h-9 rounded-lg bg-[#F5F3FF] text-[#8B5CF6] flex items-center justify-center">
                  <Cloud className="w-4.5 h-4.5" />
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </div>
              <p className="text-[12.5px] text-slate-500 font-medium">File Storage</p>
              <div className="flex items-center gap-2 mt-1">
                <span className={`w-2 h-2 rounded-full ${statusDotColor(services.storage?.status)}`} />
                <span className={`text-[18px] font-bold ${statusTextColor(services.storage?.status)}`}>
                  {services.storage?.status || 'Unknown'}
                </span>
              </div>
              <p className="text-[12px] text-slate-600 mt-1.5 truncate">
                {services.storage?.status === 'Operational'
                  ? `Bucket: ${services.storage?.bucketName}`
                  : services.storage?.error || 'Check configuration'}
              </p>
              <p className="text-[11.5px] text-slate-400 mt-0.5">Supabase Storage</p>
            </div>

            {/* Real-Time Chat */}
            <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="flex items-center justify-between mb-3">
                <div className="w-9 h-9 rounded-lg bg-[#FEF3C7] text-[#D97706] flex items-center justify-center">
                  <MessageSquare className="w-4.5 h-4.5" />
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </div>
              <p className="text-[12.5px] text-slate-500 font-medium">Real-Time Chat</p>
              <div className="flex items-center gap-2 mt-1">
                <span className={`w-2 h-2 rounded-full ${statusDotColor(services.realtime?.status)}`} />
                <span className={`text-[18px] font-bold ${statusTextColor(services.realtime?.status)}`}>
                  {services.realtime?.status || 'Disconnected'}
                </span>
              </div>
              <p className="text-[12px] text-slate-600 mt-1.5">
                {services.realtime?.socketConnections ?? 0} active connections
              </p>
              <p className="text-[11.5px] text-slate-400 mt-0.5">Socket.IO</p>
            </div>
          </div>

          {/* System Alerts */}
          <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4.5 h-4.5 text-[#F59E0B]" />
                <h2 className="text-[15.5px] font-semibold text-slate-900">System Alerts</h2>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowThresholdsModal(true)}
                  className="text-[13px] font-medium text-[#2563EB] hover:underline cursor-pointer"
                >
                  Alert Thresholds
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('logs')}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  View All Logs
                </button>
              </div>
            </div>

            {alerts.length === 0 ? (
              <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 flex items-center gap-2.5 text-[13.5px] text-[#065F46] font-medium">
                <CheckCircle2 className="w-4.5 h-4.5 text-[#10B981] shrink-0" />
                <span>All systems operational. No critical issues detected.</span>
              </div>
            ) : (
              <div className="space-y-2">
                {alerts.map((alert, idx) => (
                  <div
                    key={idx}
                    className={`rounded-lg border px-4 py-3 flex items-center gap-2.5 text-[13.5px] font-medium ${
                      alert.severity === 'Critical'
                        ? 'border-red-200 bg-red-50 text-red-800'
                        : 'border-amber-200 bg-amber-50 text-amber-800'
                    }`}
                  >
                    <ShieldAlert className="w-4.5 h-4.5 shrink-0" />
                    <span>{alert.message}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* RESOURCE USAGE + API RESPONSE TIME + DB + STORAGE (Overview & Performance) */}
      {(activeTab === 'overview' || activeTab === 'performance') && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Server Resource Usage */}
            <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <h2 className="text-[15.5px] font-semibold text-slate-900">
                Server Resource Usage
              </h2>
              <p className="text-[12px] text-slate-500 mt-0.5 mb-4">
                CPU and memory: backend Node.js process · Disk: hosting server
              </p>

              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between text-[13px] mb-1.5">
                    <span>
                      <strong className="text-slate-800">CPU Usage</strong>{' '}
                      <span className="text-slate-400">Backend process</span>
                    </span>
                    <span className="font-semibold text-slate-800 tabular-nums">
                      {resources.cpuPercent ?? 0}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#2563EB] transition-all"
                      style={{ width: `${Math.min(100, resources.cpuPercent ?? 0)}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[13px] mb-1.5">
                    <span>
                      <strong className="text-slate-800">Memory Usage</strong>{' '}
                      <span className="text-slate-400">
                        {formatBytesToGB(resources.systemMemoryUsedBytes)} /{' '}
                        {formatBytesToGB(resources.systemMemoryTotalBytes)}
                      </span>
                    </span>
                    <span className="font-semibold text-slate-800 tabular-nums">
                      {resources.systemMemoryPercent ?? 0}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#2563EB] transition-all"
                      style={{ width: `${Math.min(100, resources.systemMemoryPercent ?? 0)}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[13px] mb-1.5">
                    <span>
                      <strong className="text-slate-800">Disk Usage</strong>{' '}
                      <span className="text-slate-400">
                        {resources.disk
                          ? `${formatBytesToGB(resources.disk.usedBytes)} / ${formatBytesToGB(resources.disk.totalBytes)} · Hosting server`
                          : 'Unavailable on this host'}
                      </span>
                    </span>
                    <span className="font-semibold text-slate-800 tabular-nums">
                      {resources.disk ? `${resources.disk.percent}%` : '—'}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#2563EB] transition-all"
                      style={{ width: `${Math.min(100, resources.disk?.percent ?? 0)}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 divide-y divide-slate-100 border-t border-slate-100 text-[13px]">
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-500">Server Uptime</span>
                  <span className="font-medium text-slate-800">
                    {formatUptime(services.backend?.uptimeSeconds)}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-500">Node.js Version</span>
                  <span className="font-medium text-slate-800">{services.backend?.nodeVersion}</span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-500">Environment</span>
                  <span className="font-medium text-slate-800 capitalize">
                    {services.backend?.environment}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-500">Last Restart</span>
                  <span className="font-medium text-slate-800">
                    {formatDateTime(services.backend?.startedAt)}
                  </span>
                </div>
              </div>
            </section>

            {/* API Response Time */}
            <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col justify-between">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div>
                  <h2 className="text-[15.5px] font-semibold text-slate-900">
                    API Response Time
                  </h2>
                  <p className="text-[12px] text-slate-500 mt-0.5">
                    Average response time in milliseconds
                  </p>
                </div>

                <select
                  value={rangeMinutes}
                  onChange={(e) => setRangeMinutes(Number(e.target.value))}
                  aria-label="API latency window"
                  className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[12.5px] text-slate-700 focus:outline-none focus:border-blue-500"
                >
                  <option value={5}>Last 5 minutes</option>
                  <option value={15}>Last 15 minutes</option>
                  <option value={60}>Last 1 hour</option>
                </select>
              </div>

              <LatencyAreaChart series={latency.series || []} />

              <div className="grid grid-cols-3 gap-3 mt-4">
                <div className="rounded-lg bg-slate-50 border border-slate-100 py-3 text-center">
                  <p className="text-[18px] font-bold text-slate-900 tabular-nums">
                    {latency.averageMs ?? 0} ms
                  </p>
                  <p className="text-[11.5px] text-slate-500 mt-0.5">Average</p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-100 py-3 text-center">
                  <p className="text-[18px] font-bold text-slate-900 tabular-nums">
                    {latency.peakMs ?? 0} ms
                  </p>
                  <p className="text-[11.5px] text-slate-500 mt-0.5">Peak</p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-100 py-3 text-center">
                  <p className="text-[18px] font-bold text-slate-900 tabular-nums">
                    {latency.minMs ?? 0} ms
                  </p>
                  <p className="text-[11.5px] text-slate-500 mt-0.5">Minimum</p>
                </div>
              </div>
            </section>
          </div>

          {/* Database Overview + Storage Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Database Overview */}
            <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5 mb-4">
                  <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                    <Database className="w-4 h-4" />
                  </div>
                  <h2 className="text-[15.5px] font-semibold text-slate-900">
                    Database Overview
                  </h2>
                </div>

                <div className="divide-y divide-slate-100 text-[13px]">
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500">Database Engine</span>
                    <span className="font-medium text-slate-800">{services.database?.engine}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500">Database Name</span>
                    <span className="font-medium text-slate-800">
                      {services.database?.databaseName}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500">Connection Status</span>
                    <span
                      className={`inline-flex items-center gap-1.5 font-medium ${statusTextColor(
                        services.database?.status
                      )}`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${statusDotColor(
                          services.database?.status
                        )}`}
                      />
                      {services.database?.status}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500">Response Time</span>
                    <span className="font-medium text-slate-800">
                      {services.database?.responseTimeMs !== null
                        ? `${services.database?.responseTimeMs} ms`
                        : 'N/A'}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500">Total Tables</span>
                    <span className="font-medium text-slate-800">
                      {services.database?.totalTables ?? 0}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500">Last Successful Connection</span>
                    <span className="font-medium text-slate-800">
                      {formatTimeOnly(services.database?.lastCheckedAt)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => setShowDbModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#2563EB] text-[13px] font-medium text-[#2563EB] hover:bg-blue-50 transition cursor-pointer"
                >
                  <Database className="w-4 h-4" />
                  <span>View Database Statistics</span>
                </button>
              </div>
            </section>

            {/* Storage Overview */}
            <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col justify-between">
              <div>
                <h2 className="text-[15.5px] font-semibold text-slate-900">Storage Overview</h2>
                <p className="text-[12px] text-slate-500 mt-0.5">
                  Supabase Storage · Stored file references
                </p>

                <div className="mt-4 flex flex-col sm:flex-row items-center gap-6">
                  <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
                    {storageSlices.length > 0 ? (
                      <svg viewBox="0 0 160 160" className="w-36 h-36">
                        {storageSlices.map((slice) => (
                          <path key={slice.label} d={slice.path} fill={slice.color} />
                        ))}
                      </svg>
                    ) : (
                      <div className="w-32 h-32 rounded-full border-[12px] border-slate-100" />
                    )}
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-[19px] font-bold text-slate-900 tabular-nums">
                        {services.storage?.totalAssets ?? 0}
                      </span>
                      <span className="text-[11px] text-slate-500">Files</span>
                    </div>
                  </div>

                  <ul className="w-full space-y-2">
                    {(services.storage?.breakdown || []).map((item) => (
                      <li
                        key={item.label}
                        className="flex items-center justify-between text-[13px]"
                      >
                        <span className="flex items-center gap-2 text-slate-700 font-medium">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          <span>{item.label}</span>
                        </span>
                        <span className="text-slate-500 tabular-nums">{item.count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => setShowStorageModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#2563EB] text-[13px] font-medium text-[#2563EB] hover:bg-blue-50 transition cursor-pointer"
                >
                  <FolderOpen className="w-4 h-4" />
                  <span>View Storage Details</span>
                </button>
              </div>
            </section>
          </div>
        </>
      )}

      {/* REAL-TIME ACTIVITY + COMMUNICATION SERVICES + ERRORS + MAINTENANCE (Overview) */}
      {activeTab === 'overview' && (
        <>
          {/* Real-Time User Activity */}
          <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11.5px] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                  Live
                </span>
                <h2 className="text-[15.5px] font-semibold text-slate-900">
                  Real-Time User Activity
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setShowSessionsModal(true)}
                className="px-3.5 py-1.5 rounded-lg border border-[#2563EB] text-[12.5px] font-medium text-[#2563EB] hover:bg-blue-50 transition cursor-pointer"
              >
                View Active Sessions
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4">
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                  <Users className="w-4.5 h-4.5" />
                </div>
                <div>
                  <p className="text-[20px] font-bold text-slate-900 leading-tight tabular-nums">
                    {services.realtime?.onlineUsers ?? 0}
                  </p>
                  <p className="text-[11.5px] text-slate-500">Online Users</p>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                  <Store className="w-4.5 h-4.5" />
                </div>
                <div>
                  <p className="text-[20px] font-bold text-slate-900 leading-tight tabular-nums">
                    {services.realtime?.onlineProviders ?? 0}
                  </p>
                  <p className="text-[11.5px] text-slate-500">Online Providers</p>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                  <UserCheck className="w-4.5 h-4.5" />
                </div>
                <div>
                  <p className="text-[20px] font-bold text-slate-900 leading-tight tabular-nums">
                    {services.realtime?.activeAdmins ?? 0}
                  </p>
                  <p className="text-[11.5px] text-slate-500">Active Admins</p>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                  <Activity className="w-4.5 h-4.5" />
                </div>
                <div>
                  <p className="text-[20px] font-bold text-slate-900 leading-tight tabular-nums">
                    {services.realtime?.socketConnections ?? 0}
                  </p>
                  <p className="text-[11.5px] text-slate-500">Socket Connections</p>
                </div>
              </div>
            </div>

            <RealtimeActivityChart timeline={services.realtime?.timeline || []} />

            <div className="mt-3 flex flex-wrap items-center gap-4 text-[12px] text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-[#2563EB]" /> Users
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-[#10B981]" /> Providers
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-[#8B5CF6]" /> Admins
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5">
              Unique online users are counted separately from Socket.IO connections (one user may hold several connections).
            </p>
          </section>

          {/* Communication Services */}
          <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <h2 className="text-[15.5px] font-semibold text-slate-900 mb-3">
              Communication Services
            </h2>
            <div className="divide-y divide-slate-100">
              {(monitor?.communicationServices || []).map((svc) => {
                const Icon = COMM_ICONS[svc.id] || Activity;
                return (
                  <div
                    key={svc.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-[13.5px] font-medium text-slate-800">{svc.name}</span>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-[12px] font-medium text-slate-700">
                        <span className={`w-2 h-2 rounded-full ${statusDotColor(svc.status)}`} />
                        {svc.status}
                      </span>
                      <span className="text-[12px] text-slate-500 min-w-[190px] text-right">
                        {svc.detail}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Recent System Errors */}
          <section className="bg-white rounded-xl border border-slate-200/80 overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100">
              <h2 className="text-[15.5px] font-semibold text-slate-900">Recent System Errors</h2>
              <button
                type="button"
                onClick={() => setActiveTab('logs')}
                className="text-[13px] font-medium text-[#2563EB] hover:underline cursor-pointer"
              >
                View All Logs
              </button>
            </div>

            {logs.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-slate-500">
                No system errors or warnings recorded since last server start.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                      <th className="py-3 px-4">LOG ID</th>
                      <th className="py-3 px-4">DATE AND TIME</th>
                      <th className="py-3 px-4">MODULE</th>
                      <th className="py-3 px-4">MESSAGE</th>
                      <th className="py-3 px-4">SEVERITY</th>
                      <th className="py-3 px-4 text-right">ACTION</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[13px]">
                    {logs.slice(0, 5).map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 font-medium text-[#2563EB]">#{log.id}</td>
                        <td className="py-3 px-4 text-slate-600">{formatDateTime(log.timestamp)}</td>
                        <td className="py-3 px-4 text-slate-700">{log.module}</td>
                        <td className="py-3 px-4 text-slate-700">{log.message}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-md text-[11.5px] font-semibold ${severityBadgeClass(
                              log.severity
                            )}`}
                          >
                            {log.severity}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedLog(log)}
                            className="text-[#2563EB] font-medium hover:underline cursor-pointer"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* System Maintenance */}
          <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="flex items-center gap-2 mb-3">
              <Wrench className="w-4.5 h-4.5 text-slate-700" />
              <h2 className="text-[15.5px] font-semibold text-slate-900">System Maintenance</h2>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[13.5px] font-semibold text-slate-800">Maintenance Mode</p>
                <p className="text-[12.5px] text-slate-500 mt-0.5">
                  Temporarily restrict platform access while maintenance activities are performed.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[12.5px] font-semibold text-slate-600">
                  {maintenance.enabled ? 'ON' : 'OFF'}
                </span>
                <button
                  type="button"
                  disabled={maintenanceSaving}
                  onClick={() => handleToggleMaintenance(!maintenance.enabled)}
                  aria-label="Toggle Maintenance Mode"
                  className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${
                    maintenance.enabled ? 'bg-[#2563EB]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      maintenance.enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => setShowMaintenanceModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#2563EB] text-[13px] font-medium text-[#2563EB] hover:bg-blue-50 transition cursor-pointer"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Schedule Maintenance</span>
                </button>
              </div>
            </div>
          </section>
        </>
      )}

      {/* TAB 3: FULL SYSTEM LOGS */}
      {activeTab === 'logs' && (
        <section className="bg-white rounded-xl border border-slate-200/80 overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100">
            <h2 className="text-[15.5px] font-semibold text-slate-900">System Logs</h2>
            <div className="flex items-center gap-2">
              {['ALL', 'Critical', 'Error', 'Warning'].map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setLogSeverityFilter(sev)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium cursor-pointer ${
                    logSeverityFilter === sev
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {sev === 'ALL' ? 'All' : sev}
                </button>
              ))}
            </div>
          </div>

          {filteredLogs.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-slate-500">
              No matching system logs recorded.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                    <th className="py-3 px-4">LOG ID</th>
                    <th className="py-3 px-4">DATE AND TIME</th>
                    <th className="py-3 px-4">MODULE</th>
                    <th className="py-3 px-4">MESSAGE</th>
                    <th className="py-3 px-4">SEVERITY</th>
                    <th className="py-3 px-4 text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[13px]">
                  {filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-medium text-[#2563EB]">#{log.id}</td>
                      <td className="py-3 px-4 text-slate-600">{formatDateTime(log.timestamp)}</td>
                      <td className="py-3 px-4 text-slate-700">{log.module}</td>
                      <td className="py-3 px-4 text-slate-700">{log.message}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-md text-[11.5px] font-semibold ${severityBadgeClass(
                            log.severity
                          )}`}
                        >
                          {log.severity}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedLog(log)}
                          className="text-[#2563EB] font-medium hover:underline cursor-pointer"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 4: ADMIN ACTIVITY */}
      {activeTab === 'activity' && (
        <section className="bg-white rounded-xl border border-slate-200/80 overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-[15.5px] font-semibold text-slate-900">Admin Activity</h2>
          </div>

          {adminActivity.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-slate-500">
              No administrative actions recorded in this session yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                    <th className="py-3 px-4">TIME</th>
                    <th className="py-3 px-4">ADMIN</th>
                    <th className="py-3 px-4">ACTION</th>
                    <th className="py-3 px-4">DETAILS</th>
                    <th className="py-3 px-4">STATUS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[13px]">
                  {adminActivity.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 text-slate-600">{formatDateTime(item.timestamp)}</td>
                      <td className="py-3 px-4 font-medium text-slate-800">{item.adminEmail}</td>
                      <td className="py-3 px-4 text-slate-700">{item.action}</td>
                      <td className="py-3 px-4 text-slate-500">{item.target || '—'}</td>
                      <td className="py-3 px-4">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11.5px] font-semibold">
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* MODAL: Database Statistics */}
      {showDbModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">Database Table Statistics</h3>
              <button type="button" onClick={() => setShowDbModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 max-h-[65vh] overflow-y-auto divide-y divide-slate-100 text-[13px]">
              {(services.database?.tableStats || []).map((row) => (
                <div key={row.table} className="py-2 flex items-center justify-between">
                  <span className="font-mono text-slate-700">{row.table}</span>
                  <span className="font-semibold text-slate-900 tabular-nums">{row.rows} rows</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Storage Details */}
      {showStorageModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">Supabase Storage Details</h3>
              <button type="button" onClick={() => setShowStorageModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-[13px]">
              <div className="flex justify-between">
                <span className="text-slate-500">Status</span>
                <span className={`font-semibold ${statusTextColor(services.storage?.status)}`}>
                  {services.storage?.status}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Bucket</span>
                <span className="font-medium text-slate-800">{services.storage?.bucketName || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Asset References</span>
                <span className="font-semibold text-slate-900">{services.storage?.totalAssets ?? 0}</span>
              </div>
              <div className="pt-2 border-t border-slate-100 space-y-2">
                {(services.storage?.breakdown || []).map((b) => (
                  <div key={b.label} className="flex justify-between">
                    <span className="text-slate-600">{b.label}</span>
                    <span className="font-medium text-slate-800">{b.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Active Sessions */}
      {showSessionsModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">Active Socket.IO Sessions</h3>
              <button type="button" onClick={() => setShowSessionsModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-[13.5px]">
              <div className="flex justify-between">
                <span className="text-slate-500">Online Users</span>
                <span className="font-semibold text-slate-900">{services.realtime?.onlineUsers ?? 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Online Providers</span>
                <span className="font-semibold text-slate-900">{services.realtime?.onlineProviders ?? 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Active Admins</span>
                <span className="font-semibold text-slate-900">{services.realtime?.activeAdmins ?? 0}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-100">
                <span className="text-slate-500">Total Socket Connections</span>
                <span className="font-bold text-[#2563EB]">{services.realtime?.socketConnections ?? 0}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Alert Thresholds */}
      {showThresholdsModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveThresholds}
            className="bg-white rounded-2xl w-full max-w-md shadow-xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">Alert Thresholds</h3>
              <button type="button" onClick={() => setShowThresholdsModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-[13px]">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  API Latency Warning (ms)
                </label>
                <input
                  type="number"
                  min={50}
                  value={thresholdForm.apiLatencyWarningMs}
                  onChange={(e) =>
                    setThresholdForm((f) => ({ ...f, apiLatencyWarningMs: e.target.value }))
                  }
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  API Latency Critical (ms)
                </label>
                <input
                  type="number"
                  min={100}
                  value={thresholdForm.apiLatencyCriticalMs}
                  onChange={(e) =>
                    setThresholdForm((f) => ({ ...f, apiLatencyCriticalMs: e.target.value }))
                  }
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Host Memory Warning (%)
                </label>
                <input
                  type="number"
                  min={10}
                  max={99}
                  value={thresholdForm.memoryWarningPercent}
                  onChange={(e) =>
                    setThresholdForm((f) => ({ ...f, memoryWarningPercent: e.target.value }))
                  }
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowThresholdsModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-sm text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#2563EB] text-sm font-medium text-white"
              >
                Save Thresholds
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: Schedule Maintenance */}
      {showMaintenanceModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">Configure Maintenance Mode</h3>
              <button type="button" onClick={() => setShowMaintenanceModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-[13px]">
              <label className="block font-medium text-slate-700">
                Maintenance Notice Message
              </label>
              <textarea
                rows={3}
                value={maintenanceReason}
                onChange={(e) => setMaintenanceReason(e.target.value)}
                placeholder="e.g. Scheduled database upgrade. Back online in 15 minutes."
                className="w-full p-3 rounded-lg border border-slate-200"
              />
            </div>
            <div className="px-5 py-3.5 bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowMaintenanceModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-sm text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={maintenanceSaving}
                onClick={() => handleToggleMaintenance(true, maintenanceReason)}
                className="px-4 py-2 rounded-lg bg-[#2563EB] text-sm font-medium text-white"
              >
                Enable Maintenance Mode
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: View System Log */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">Log #{selectedLog.id}</h3>
              <button type="button" onClick={() => setSelectedLog(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-2.5 text-[13px]">
              <div className="flex justify-between">
                <span className="text-slate-500">Timestamp</span>
                <span className="text-slate-800">{formatDateTime(selectedLog.timestamp)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Module</span>
                <span className="text-slate-800">{selectedLog.module}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Severity</span>
                <span className="font-semibold text-slate-800">{selectedLog.severity}</span>
              </div>
              <div>
                <p className="text-slate-500 mb-1">Message</p>
                <p className="p-2.5 rounded-lg bg-slate-50 text-slate-800">{selectedLog.message}</p>
              </div>
              {selectedLog.details && (
                <div>
                  <p className="text-slate-500 mb-1">Request Details</p>
                  <pre className="p-2.5 rounded-lg bg-slate-900 text-slate-100 text-[12px] overflow-x-auto">
                    {JSON.stringify(selectedLog.details, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
