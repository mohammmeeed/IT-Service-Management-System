// frontend/src/pages/DashboardPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale, LinearScale, BarElement, PointElement,
  LineElement, ArcElement, Title, Tooltip, Legend, Filler
);

/* ─── KPI Card ─────────────────────────────────────────────────── */
const KpiCard = ({ label, value, icon, gradient, sub, loading }) => (
  <div className="col-12 col-sm-6 col-lg-4 col-xl">
    <div className={`stat-card ${gradient} p-4`}>
      <div className="d-flex justify-content-between align-items-start mb-3">
        <span className="stat-label">{label}</span>
        <i className={`bi ${icon} fs-4`} style={{ opacity: 0.5 }} />
      </div>
      {loading ? (
        <div className="skeleton" style={{ height: 40, width: 80 }} />
      ) : (
        <div className="stat-number mb-1">{value ?? 0}</div>
      )}
      <div className="stat-sub">{sub}</div>
    </div>
  </div>
);

/* ─── Chart skeleton ───────────────────────────────────────────── */
const ChartSkeleton = () => (
  <div className="d-flex flex-column gap-2 p-2">
    <div className="skeleton" style={{ height: 16, width: '60%' }} />
    <div className="skeleton" style={{ height: 180 }} />
  </div>
);

/* ─── Priority badge ───────────────────────────────────────────── */
const PriorityBadge = ({ name, color }) => {
  const isCritical = name?.toUpperCase() === 'CRITICAL';
  return (
    <span
      className={`badge ${isCritical ? 'badge-critical-pulse' : ''}`}
      style={{ backgroundColor: color || '#6c757d', fontSize: '0.72rem' }}
    >
      {name}
    </span>
  );
};

/* ─── Status badge ─────────────────────────────────────────────── */
const StatusBadge = ({ name, color }) => (
  <span className="badge" style={{ backgroundColor: color || '#0d6efd', fontSize: '0.72rem' }}>
    {name}
  </span>
);

/* ══════════════════════════════════════════════════════════════════ */
const DashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [metrics, setMetrics] = useState({
    open_tickets: 0, critical_tickets: 0, in_progress_tickets: 0,
    resolved_today: 0, total_assets: 0, online_network_devices: 0,
    active_technicians: 0
  });

  const [charts, setCharts] = useState({
    tickets_by_status: [], tickets_by_priority: [],
    tickets_over_time: [], assets_by_category: []
  });

  const [recentTickets, setRecentTickets] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const response = await api.get('/api/dashboard');
      if (response.data.success) {
        const data = response.data.data;
        if (data.metrics) setMetrics(data.metrics);
        if (data.charts) setCharts(data.charts);
        if (data.recent_tickets) setRecentTickets(data.recent_tickets);
        setLastUpdated(new Date());
      }
    } catch (err) {
      console.warn('Dashboard fetch error:', err);
      setError('Could not reach the backend API. Ensure the PHP server is running.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchDashboard(); }, [fetchDashboard]);

  /* ─── Chart configs ─────────────────────────────────────────── */
  const doughnutOpts = {
    maintainAspectRatio: false,
    cutout: '65%',
    plugins: {
      legend: { position: 'bottom', labels: { font: { size: 11 }, padding: 12, usePointStyle: true } }
    }
  };

  const barOpts = {
    maintainAspectRatio: false,
    indexAxis: 'y',
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color: '#f1f5f9' }, ticks: { font: { size: 11 } } },
      y: { grid: { display: false }, ticks: { font: { size: 11 } } }
    }
  };

  const lineOpts = {
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { mode: 'index', intersect: false }
    },
    scales: {
      x: { grid: { display: false }, ticks: { font: { size: 11 } } },
      y: { grid: { color: '#f1f5f9' }, ticks: { font: { size: 11 }, precision: 0 } }
    }
  };

  const barVertOpts = {
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: false }, ticks: { font: { size: 10 } } },
      y: { grid: { color: '#f1f5f9' }, ticks: { font: { size: 11 }, precision: 0 } }
    }
  };

  const statusChartData = {
    labels: charts.tickets_by_status.map(s => s.label),
    datasets: [{
      data: charts.tickets_by_status.map(s => parseInt(s.value) || 0),
      backgroundColor: charts.tickets_by_status.map(s => s.color || '#0d6efd'),
      borderWidth: 2,
      borderColor: '#fff'
    }]
  };

  const priorityChartData = {
    labels: charts.tickets_by_priority.map(p => p.label),
    datasets: [{
      data: charts.tickets_by_priority.map(p => parseInt(p.value) || 0),
      backgroundColor: charts.tickets_by_priority.map(p => p.color || '#fd7e14'),
      borderRadius: 6,
      borderSkipped: false
    }]
  };

  const timeLabels = charts.tickets_over_time.length
    ? charts.tickets_over_time.map(t => t.label)
    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const timeValues = charts.tickets_over_time.length
    ? charts.tickets_over_time.map(t => parseInt(t.value) || 0)
    : [0, 0, 0, 0, 0, 0, 0];

  const timeChartData = {
    labels: timeLabels,
    datasets: [{
      label: 'New Tickets',
      data: timeValues,
      borderColor: '#3b82f6',
      backgroundColor: (ctx) => {
        const gradient = ctx.chart.ctx.createLinearGradient(0, 0, 0, 200);
        gradient.addColorStop(0, 'rgba(59, 130, 246, 0.25)');
        gradient.addColorStop(1, 'rgba(59, 130, 246, 0)');
        return gradient;
      },
      fill: true,
      tension: 0.4,
      pointBackgroundColor: '#3b82f6',
      pointRadius: 4,
      borderWidth: 2
    }]
  };

  const assetChartData = {
    labels: charts.assets_by_category.map(a => a.label),
    datasets: [{
      data: charts.assets_by_category.map(a => parseInt(a.value) || 0),
      backgroundColor: ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#06b6d4', '#ef4444'],
      borderRadius: 6,
      borderSkipped: false
    }]
  };

  const kpiCards = [
    { label: 'Open Tickets',      value: metrics.open_tickets,          icon: 'bi-ticket-perforated', gradient: 'bg-gradient-primary', sub: 'Active Incident Queue' },
    { label: 'Critical Tickets',  value: metrics.critical_tickets,       icon: 'bi-exclamation-octagon', gradient: 'bg-gradient-danger', sub: 'Urgent SLA Clocks' },
    { label: 'In Progress',       value: metrics.in_progress_tickets,    icon: 'bi-clock-history', gradient: 'bg-gradient-warning', sub: 'Being Worked On' },
    { label: 'Resolved Today',    value: metrics.resolved_today,         icon: 'bi-check-circle', gradient: 'bg-gradient-success', sub: 'Closed This Day' },
    { label: 'Total Assets',      value: metrics.total_assets,           icon: 'bi-laptop', gradient: 'bg-gradient-purple', sub: 'ITAM Inventory' },
    { label: 'Online Devices',    value: metrics.online_network_devices, icon: 'bi-diagram-3', gradient: 'bg-gradient-info', sub: 'Network Hardware' },
    { label: 'Active Technicians',value: metrics.active_technicians,     icon: 'bi-people', gradient: 'bg-gradient-slate', sub: 'Engineers On Duty' }
  ];

  return (
    <div className="fade-in">
      {/* ── Page Header ── */}
      <div className="page-header d-flex flex-wrap align-items-center justify-content-between">
        <div>
          <h1 className="page-title">
            <i className="bi bi-grid-1x2 text-primary me-2" />
            Service Desk Dashboard
          </h1>
          <p className="page-subtitle">
            Welcome back, <strong>{user?.first_name || user?.username}</strong>
            <span className="badge bg-primary ms-2" style={{ fontSize: '0.7rem', verticalAlign: 'middle' }}>
              {user?.role_name}
            </span>
            {lastUpdated && (
              <span className="ms-3 text-muted" style={{ fontSize: '0.78rem' }}>
                <i className="bi bi-arrow-clockwise me-1" />
                Updated {lastUpdated.toLocaleTimeString()}
              </span>
            )}
          </p>
        </div>
        <div className="d-flex gap-2 mt-2 mt-md-0">
          <button
            className="btn btn-outline-secondary btn-sm"
            onClick={() => fetchDashboard(true)}
            disabled={refreshing}
          >
            <i className={`bi bi-arrow-clockwise me-1 ${refreshing ? 'spin' : ''}`} />
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
          <button className="btn btn-primary fw-semibold btn-sm px-3" onClick={() => navigate('/tickets/new')}>
            <i className="bi bi-plus-lg me-1" /> New Ticket
          </button>
        </div>
      </div>

      {/* ── Error Alert ── */}
      {error && (
        <div className="alert alert-warning alert-dismissible fade show mb-4 py-2" role="alert">
          <i className="bi bi-exclamation-triangle-fill me-2" />
          {error}
          <button type="button" className="btn-close" onClick={() => setError('')} />
        </div>
      )}

      {/* ── KPI Cards ── */}
      <div className="row g-3 mb-4">
        {kpiCards.map((card) => (
          <KpiCard key={card.label} loading={loading} {...card} />
        ))}
      </div>

      {/* ── 4 Charts ── */}
      <div className="row g-4 mb-4">
        {/* Chart 1: Tickets by Status — Doughnut */}
        <div className="col-12 col-md-6 col-xl-3">
          <div className="chart-card h-100">
            <div className="chart-title">
              <i className="bi bi-pie-chart-fill text-primary" />
              Tickets by Status
            </div>
            {loading ? <ChartSkeleton /> : (
              <div style={{ height: 230 }}>
                <Doughnut data={statusChartData} options={doughnutOpts} />
              </div>
            )}
          </div>
        </div>

        {/* Chart 2: Tickets by Priority — Horizontal Bar */}
        <div className="col-12 col-md-6 col-xl-3">
          <div className="chart-card h-100">
            <div className="chart-title">
              <i className="bi bi-bar-chart-steps text-warning" />
              Tickets by Priority
            </div>
            {loading ? <ChartSkeleton /> : (
              <div style={{ height: 230 }}>
                <Bar data={priorityChartData} options={barOpts} />
              </div>
            )}
          </div>
        </div>

        {/* Chart 3: Tickets Over Time — Area Line */}
        <div className="col-12 col-md-6 col-xl-3">
          <div className="chart-card h-100">
            <div className="chart-title">
              <i className="bi bi-graph-up-arrow text-success" />
              Tickets Over Time
            </div>
            {loading ? <ChartSkeleton /> : (
              <div style={{ height: 230 }}>
                <Line data={timeChartData} options={lineOpts} />
              </div>
            )}
          </div>
        </div>

        {/* Chart 4: Assets by Category — Vertical Bar */}
        <div className="col-12 col-md-6 col-xl-3">
          <div className="chart-card h-100">
            <div className="chart-title">
              <i className="bi bi-collection-fill text-purple" style={{ color: '#8b5cf6' }} />
              Assets by Category
            </div>
            {loading ? <ChartSkeleton /> : (
              <div style={{ height: 230 }}>
                <Bar data={assetChartData} options={barVertOpts} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Recent Tickets ── */}
      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white py-3 d-flex justify-content-between align-items-center border-bottom">
          <h5 className="fw-bold mb-0 text-dark" style={{ fontSize: '0.975rem' }}>
            <i className="bi bi-clock-history text-primary me-2" />
            Recent Incident Queue
          </h5>
          <button className="btn btn-sm btn-outline-primary px-3" onClick={() => navigate('/tickets')}>
            View All <i className="bi bi-arrow-right ms-1" />
          </button>
        </div>

        {loading ? (
          <div className="card-body p-4">
            {[1,2,3,4,5].map(i => (
              <div key={i} className="d-flex gap-3 mb-3">
                <div className="skeleton" style={{ height: 18, width: 100 }} />
                <div className="skeleton flex-grow-1" style={{ height: 18 }} />
                <div className="skeleton" style={{ height: 18, width: 70 }} />
                <div className="skeleton" style={{ height: 18, width: 70 }} />
              </div>
            ))}
          </div>
        ) : recentTickets.length === 0 ? (
          <div className="card-body empty-state py-5">
            <i className="bi bi-inbox empty-state-icon" />
            <div className="empty-state-title">No recent tickets</div>
            <div className="empty-state-subtitle">New incident reports will appear here.</div>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Summary</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Reporter</th>
                </tr>
              </thead>
              <tbody>
                {recentTickets.map(t => (
                  <tr
                    key={t.id}
                    style={{ cursor: 'pointer' }}
                    className={t.priority_name === 'Critical' ? 'ticket-row-critical' : ''}
                    onClick={() => navigate(`/tickets/${t.id}`)}
                  >
                    <td>
                      <span className="badge bg-primary bg-opacity-10 text-primary fw-bold font-monospace" style={{ fontSize: '0.75rem' }}>
                        {t.ticket_number}
                      </span>
                    </td>
                    <td className="fw-semibold text-dark" style={{ maxWidth: 280 }}>
                      <div className="text-truncate">{t.title}</div>
                    </td>
                    <td>
                      <PriorityBadge name={t.priority_name} color={t.priority_color} />
                    </td>
                    <td>
                      <StatusBadge name={t.status_name} color={t.status_color} />
                    </td>
                    <td className="text-muted" style={{ fontSize: '0.825rem' }}>
                      {t.creator_first_name
                        ? `${t.creator_first_name} ${t.creator_last_name}`
                        : t.creator_username || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
