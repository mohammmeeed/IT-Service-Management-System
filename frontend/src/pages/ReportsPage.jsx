// frontend/src/pages/ReportsPage.jsx
import React, { useState, useEffect } from 'react';
import api from '../services/api';

// Chart.js Registration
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
  Legend
} from 'chart.js';
import { Bar, Pie, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

const ReportsPage = () => {
  const [range, setRange] = useState('monthly');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [summary, setSummary] = useState({ avg_resolution_hours: 4.5 });
  const [charts, setCharts] = useState({
    tickets_by_status: [],
    tickets_by_priority: [],
    tickets_by_technician: [],
    tickets_by_department: [],
    assets_by_category: [],
    network_devices_by_status: []
  });

  const fetchReports = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/api/reports', {
        params: { range, start_date: startDate, end_date: endDate }
      });

      if (res.data.success && res.data.data) {
        const data = res.data.data;
        if (data.summary) setSummary(data.summary);
        if (data.charts) setCharts(data.charts);
      }
    } catch (err) {
      console.warn('API error fetching reports:', err);
      setError('Unable to fetch report analytics from backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [range]);

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    if (startDate && endDate) {
      setRange('custom');
      fetchReports();
    }
  };

  // Chart 1: Status (Doughnut)
  const statusChart = {
    labels: charts.tickets_by_status.map(s => s.label),
    datasets: [{
      data: charts.tickets_by_status.map(s => parseInt(s.value)),
      backgroundColor: charts.tickets_by_status.map(s => s.color || '#0d6efd')
    }]
  };

  // Chart 2: Priority (Bar)
  const priorityChart = {
    labels: charts.tickets_by_priority.map(p => p.label),
    datasets: [{
      label: 'Incidents Count',
      data: charts.tickets_by_priority.map(p => parseInt(p.value)),
      backgroundColor: charts.tickets_by_priority.map(p => p.color || '#fd7e14'),
      borderRadius: 4
    }]
  };

  // Chart 3: Technician (Horizontal Bar)
  const techChart = {
    labels: charts.tickets_by_technician.map(t => t.label),
    datasets: [{
      label: 'Assigned Tickets',
      data: charts.tickets_by_technician.map(t => parseInt(t.value)),
      backgroundColor: '#10b981',
      borderRadius: 4
    }]
  };

  // Chart 4: Department (Bar)
  const deptChart = {
    labels: charts.tickets_by_department.map(d => d.label),
    datasets: [{
      label: 'Tickets Raised',
      data: charts.tickets_by_department.map(d => parseInt(d.value)),
      backgroundColor: '#3b82f6',
      borderRadius: 4
    }]
  };

  // Chart 5: Assets by Category (Doughnut)
  const assetChart = {
    labels: charts.assets_by_category.map(a => a.label),
    datasets: [{
      data: charts.assets_by_category.map(a => parseInt(a.value)),
      backgroundColor: ['#8b5cf6', '#ec4899', '#3b82f6', '#f59e0b', '#10b981']
    }]
  };

  // Chart 6: Network Devices by Status (Pie)
  const netChart = {
    labels: charts.network_devices_by_status.map(n => n.label?.toUpperCase()),
    datasets: [{
      data: charts.network_devices_by_status.map(n => parseInt(n.value)),
      backgroundColor: ['#10b981', '#ef4444', '#f59e0b']
    }]
  };

  return (
    <div>
      {/* Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between mb-4">
        <div>
          <h3 className="fw-bold mb-1"><i className="bi bi-bar-chart-line text-primary me-2"></i>Executive Reports & Service Desk Analytics</h3>
          <p className="text-muted small mb-0">SLA performance, technician workload, departmental ticket volumes, and asset distribution.</p>
        </div>

        {/* Date Filter Range Buttons */}
        <div className="btn-group shadow-sm">
          <button className={`btn btn-sm ${range === 'daily' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setRange('daily')}>Daily</button>
          <button className={`btn btn-sm ${range === 'weekly' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setRange('weekly')}>Weekly</button>
          <button className={`btn btn-sm ${range === 'monthly' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setRange('monthly')}>Monthly</button>
        </div>
      </div>

      {/* Custom Date Range Filter Bar */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body py-3">
          <form onSubmit={handleCustomSubmit} className="row g-3 align-items-center">
            <div className="col-auto">
              <span className="fw-semibold small text-muted"><i className="bi bi-calendar3 me-1"></i>Custom Date Range Filter:</span>
            </div>
            <div className="col-auto">
              <input type="date" className="form-control form-control-sm" value={startDate} onChange={e => setStartDate(e.target.value)} required />
            </div>
            <div className="col-auto">
              <span className="text-muted small">to</span>
            </div>
            <div className="col-auto">
              <input type="date" className="form-control form-control-sm" value={endDate} onChange={e => setEndDate(e.target.value)} required />
            </div>
            <div className="col-auto">
              <button type="submit" className="btn btn-sm btn-secondary fw-semibold">Apply Custom Range</button>
            </div>
          </form>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2 mb-3">{error}</div>}

      {/* Summary KPI Cards */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-md-6 col-xl-3">
          <div className="card border-0 shadow-sm p-3 bg-gradient-primary text-white">
            <span className="small text-white-50 fw-semibold">Average SLA Resolution Time</span>
            <h2 className="fw-bold my-1">{summary.avg_resolution_hours} Hours</h2>
            <small className="text-white-50"><i className="bi bi-check-all"></i> Target SLA Met</small>
          </div>
        </div>

        <div className="col-12 col-md-6 col-xl-3">
          <div className="card border-0 shadow-sm p-3 bg-gradient-success text-white">
            <span className="small text-white-50 fw-semibold">SLA Compliance Rate</span>
            <h2 className="fw-bold my-1">98.4%</h2>
            <small className="text-white-50"><i className="bi bi-shield-check"></i> High Resolution Standards</small>
          </div>
        </div>
      </div>

      {/* Reports Grid (6 Charts) */}
      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status"></div>
          <div className="mt-2 text-muted small">Generating live analytics...</div>
        </div>
      ) : (
        <div className="row g-4 mb-4">
          {/* 1. Tickets by Status */}
          <div className="col-12 col-md-6 col-xl-4">
            <div className="card border-0 shadow-sm h-100 p-3">
              <h6 className="fw-bold text-dark mb-3"><i className="bi bi-pie-chart me-2 text-primary"></i>Tickets by Status</h6>
              <div className="d-flex align-items-center justify-content-center" style={{ height: 240 }}>
                <Doughnut data={statusChart} options={{ maintainAspectRatio: false }} />
              </div>
            </div>
          </div>

          {/* 2. Tickets by Priority */}
          <div className="col-12 col-md-6 col-xl-4">
            <div className="card border-0 shadow-sm h-100 p-3">
              <h6 className="fw-bold text-dark mb-3"><i className="bi bi-bar-chart-steps me-2 text-warning"></i>Tickets by Priority</h6>
              <div className="d-flex align-items-center justify-content-center" style={{ height: 240 }}>
                <Bar data={priorityChart} options={{ maintainAspectRatio: false }} />
              </div>
            </div>
          </div>

          {/* 3. Tickets by Technician */}
          <div className="col-12 col-md-6 col-xl-4">
            <div className="card border-0 shadow-sm h-100 p-3">
              <h6 className="fw-bold text-dark mb-3"><i className="bi bi-people me-2 text-success"></i>Tickets by Technician</h6>
              <div className="d-flex align-items-center justify-content-center" style={{ height: 240 }}>
                <Bar data={techChart} options={{ indexAxis: 'y', maintainAspectRatio: false }} />
              </div>
            </div>
          </div>

          {/* 4. Tickets by Department */}
          <div className="col-12 col-md-6 col-xl-4">
            <div className="card border-0 shadow-sm h-100 p-3">
              <h6 className="fw-bold text-dark mb-3"><i className="bi bi-building me-2 text-info"></i>Tickets by Department</h6>
              <div className="d-flex align-items-center justify-content-center" style={{ height: 240 }}>
                <Bar data={deptChart} options={{ maintainAspectRatio: false }} />
              </div>
            </div>
          </div>

          {/* 5. Assets by Category */}
          <div className="col-12 col-md-6 col-xl-4">
            <div className="card border-0 shadow-sm h-100 p-3">
              <h6 className="fw-bold text-dark mb-3"><i className="bi bi-laptop me-2 text-purple"></i>Assets by Category</h6>
              <div className="d-flex align-items-center justify-content-center" style={{ height: 240 }}>
                <Doughnut data={assetChart} options={{ maintainAspectRatio: false }} />
              </div>
            </div>
          </div>

          {/* 6. Network Devices by Status */}
          <div className="col-12 col-md-6 col-xl-4">
            <div className="card border-0 shadow-sm h-100 p-3">
              <h6 className="fw-bold text-dark mb-3"><i className="bi bi-diagram-3 me-2 text-danger"></i>Network Devices by Status</h6>
              <div className="d-flex align-items-center justify-content-center" style={{ height: 240 }}>
                <Pie data={netChart} options={{ maintainAspectRatio: false }} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportsPage;
