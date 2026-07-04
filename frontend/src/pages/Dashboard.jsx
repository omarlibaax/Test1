import React, { useState, useEffect, useRef, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const chartRef = useRef(null);
  const chartInstanceRef = useRef(null);

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    try {
      const response = await api.get('/dashboard/stats');
      setStats(response.data);
    } catch (err) {
      console.error("Failed to load dashboard statistics", err);
      setError('Could not retrieve dashboard metrics. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    if (!stats || !chartRef.current) return;

    // Destroy existing chart instance if it exists to avoid overlapping
    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    const ctx = chartRef.current.getContext('2d');
    const distribution = stats.bloodGroupDistribution || {};
    const labels = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
    const dataValues = labels.map(l => distribution[l] || 0);

    chartInstanceRef.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Available Units',
          data: dataValues,
          backgroundColor: '#DC2626',
          borderRadius: 8,
          borderSkipped: false,
          hoverBackgroundColor: '#B91C1C',
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0F172A',
            titleFont: { family: 'Inter', size: 12, weight: 'bold' },
            bodyFont: { family: 'Inter', size: 12 },
            padding: 10,
            cornerRadius: 8,
            displayColors: false
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { font: { family: 'Inter', size: 11, weight: '500' } }
          },
          y: {
            grid: { color: 'rgba(226, 232, 240, 0.6)', borderDash: [5, 5] },
            ticks: { 
              font: { family: 'Inter', size: 11 },
              precision: 0
            }
          }
        }
      }
    });

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
      }
    };
  }, [stats]);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: '16px' }}>
        <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '3rem', color: 'var(--accent-red)' }}></i>
        <p style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Preparing clinical metrics dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ backgroundColor: 'rgba(230, 57, 70, 0.1)', color: 'var(--accent-red)', padding: '20px', borderRadius: 'var(--radius-md)', border: '1px solid rgba(230, 57, 70, 0.2)', textAlign: 'center' }}>
        <i className="fa-solid fa-triangle-exclamation" style={{ fontSize: '2rem', marginBottom: '10px' }}></i>
        <h2>Error Loading Dashboard</h2>
        <p>{error}</p>
        <button className="btn btn-primary" onClick={() => { setLoading(true); fetchStats(); }} style={{ marginTop: '16px' }}>
          Try Again
        </button>
      </div>
    );
  }

  const currentDateStr = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return (
    <div className="tab-panel">
      {/* Welcome Banner */}
      <div style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: '700', marginBottom: '4px' }}>Welcome back, {user?.fullName}!</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Clinical status overview for the blood bank network.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px', backgroundColor: 'var(--bg-secondary)', borderRadius: '30px', boxShadow: 'var(--card-shadow)', border: '1px solid var(--border-color)', fontSize: '0.85rem', fontWeight: 500 }}>
          <i className="fa-regular fa-calendar-days" style={{ color: 'var(--accent-red)' }}></i>
          <span>{currentDateStr}</span>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/donors')} style={{ cursor: 'pointer' }}>
          <div className="stat-info">
            <h3>Total Donors</h3>
            <h1>{stats.totalDonors}</h1>
            <span className="trend positive"><i className="fa-solid fa-arrow-trend-up"></i> Active Registry</span>
          </div>
          <div className="stat-icon icon-donors">
            <i className="fa-solid fa-users"></i>
          </div>
        </div>

        <div className="stat-card" onClick={() => navigate('/inventory')} style={{ cursor: 'pointer' }}>
          <div className="stat-info">
            <h3>Blood Bags</h3>
            <h1>{stats.totalBloodUnits}</h1>
            <span className="trend positive"><i className="fa-solid fa-circle-check"></i> In Inventory</span>
          </div>
          <div className="stat-icon icon-units">
            <i className="fa-solid fa-droplet"></i>
          </div>
        </div>

        <div className="stat-card" onClick={() => navigate('/requests')} style={{ cursor: 'pointer' }}>
          <div className="stat-info">
            <h3>Pending Orders</h3>
            <h1>{stats.pendingRequests}</h1>
            <span className="trend warning"><i className="fa-solid fa-clock"></i> Awaiting Action</span>
          </div>
          <div className="stat-icon icon-requests">
            <i className="fa-solid fa-hand-holding-droplet"></i>
          </div>
        </div>

        <div className="stat-card" onClick={() => navigate('/hospitals')} style={{ cursor: 'pointer' }}>
          <div className="stat-info">
            <h3>Partner Hospitals</h3>
            <h1>{stats.totalHospitals}</h1>
            <span className="trend positive"><i className="fa-solid fa-circle-nodes"></i> Connected</span>
          </div>
          <div className="stat-icon icon-hospitals">
            <i className="fa-solid fa-hospital"></i>
          </div>
        </div>
      </div>

      {/* Main Grid: Chart, Schedule, Feed */}
      <div className="dashboard-grid">
        {/* Chart Column */}
        <div className="dashboard-card" style={{ gridColumn: 'span 2', minHeight: '380px' }}>
          <div className="card-header">
            <h2>Blood Group Distribution</h2>
            <span className="timeframe-select">Available Units</span>
          </div>
          <div className="chart-container">
            <canvas ref={chartRef} style={{ width: '100%', height: '100%' }}></canvas>
          </div>
        </div>

        {/* Today's Schedule Panel */}
        <div className="dashboard-card" style={{ minHeight: '380px' }}>
          <div className="card-header">
            <h2>Today's Appointments</h2>
            <Link to="/appointments" className="view-all-link">Manage</Link>
          </div>
          <ul className="today-appointments-list">
            {stats.todayAppointments.length === 0 ? (
              <li style={{ justifyContent: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem', padding: '40px 0' }}>
                No appointments scheduled today.
              </li>
            ) : (
              stats.todayAppointments.map(appt => (
                <li key={appt.id}>
                  <div className="appt-left">
                    <span className="appt-time"><i className="fa-regular fa-clock"></i> {appt.appointmentTime.substring(0, 5)}</span>
                    <span className="appt-name">{appt.donorName}</span>
                    <span className="appt-bg">Donor ID: #{appt.donorId}</span>
                  </div>
                  <span className={`badge-status ${appt.status.toLowerCase()}`}>{appt.status}</span>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>

      {/* Secondary Row: Activity, Alerts, Expiring */}
      <div className="dashboard-grid-2" style={{ marginBottom: '30px' }}>
        {/* Alerts & Critical Stock */}
        <div className="dashboard-card" style={{ minHeight: '340px' }}>
          <div className="card-header">
            <h2>Critical & Low Stock Alerts</h2>
            {stats.lowStockAlerts.length > 0 && (
              <span className="badge" style={{ position: 'relative', top: 'auto', right: 'auto' }}>
                {stats.lowStockAlerts.length} Warnings
              </span>
            )}
          </div>
          <div style={{ overflowY: 'auto', flex: 1, paddingRight: '4px' }}>
            {stats.lowStockAlerts.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-secondary)', padding: '40px 0', gap: '8px' }}>
                <i className="fa-solid fa-circle-check" style={{ fontSize: '2.5rem', color: 'var(--accent-green)' }}></i>
                <p style={{ fontSize: '0.85rem' }}>All blood group stocks are within normal levels.</p>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)', textAlign: 'left' }}>
                    <th style={{ padding: '8px 0', fontWeight: '500' }}>Blood Group</th>
                    <th style={{ padding: '8px 0', fontWeight: '500' }}>Current Count</th>
                    <th style={{ padding: '8px 0', fontWeight: '500' }}>Severity</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.lowStockAlerts.map((alert, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '12px 0', fontWeight: '600' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'rgba(230, 57, 70, 0.1)', color: 'var(--accent-red)', marginRight: '8px' }}>
                          {alert.bloodGroup}
                        </span>
                      </td>
                      <td style={{ padding: '12px 0', fontWeight: '500' }}>{alert.availableUnits} units</td>
                      <td style={{ padding: '12px 0' }}>
                        <span className={`badge-status ${alert.status === 'Critical' ? 'cancelled' : 'pending'}`}>
                          {alert.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Expiring Inventory Panel */}
        <div className="dashboard-card" style={{ minHeight: '340px' }}>
          <div className="card-header">
            <h2>Bags Expiring in &le; 7 Days</h2>
            <Link to="/inventory" className="view-all-link">Inventory</Link>
          </div>
          <div style={{ overflowY: 'auto', flex: 1, paddingRight: '4px' }}>
            {stats.expiringUnits.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-secondary)', padding: '40px 0', gap: '8px' }}>
                <i className="fa-solid fa-shield-halved" style={{ fontSize: '2.5rem', color: 'var(--accent-blue)' }}></i>
                <p style={{ fontSize: '0.85rem' }}>No inventory units are nearing expiration.</p>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)', textAlign: 'left' }}>
                    <th style={{ padding: '8px 0', fontWeight: '500' }}>Bag ID / Group</th>
                    <th style={{ padding: '8px 0', fontWeight: '500' }}>Expiry Date</th>
                    <th style={{ padding: '8px 0', fontWeight: '500' }}>Time Remaining</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.expiringUnits.map((unit) => {
                    const today = new Date();
                    const exp = new Date(unit.expiryDate);
                    const diffTime = exp.getTime() - today.getTime();
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    return (
                      <tr key={unit.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '12px 0' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{ fontWeight: '600', color: 'var(--accent-red)' }}>{unit.bloodGroup}</span>
                            <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>Bag #{unit.id}</span>
                          </div>
                        </td>
                        <td style={{ padding: '12px 0', color: 'var(--text-primary)' }}>{unit.expiryDate}</td>
                        <td style={{ padding: '12px 0' }}>
                          {diffDays <= 0 ? (
                            <span className="badge-status cancelled" style={{ fontSize: '0.7rem' }}>EXPIRED</span>
                          ) : (
                            <span className="badge-status pending" style={{ fontSize: '0.7rem', backgroundColor: 'rgba(255, 159, 28, 0.1)', color: 'var(--accent-orange)' }}>
                              {diffDays} day{diffDays > 1 ? 's' : ''} left
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Last Row: Full Width Activity Log Feed */}
      <div className="dashboard-card" style={{ minHeight: '300px' }}>
        <div className="card-header">
          <h2>Clinical Audit Timeline</h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Recent logs</span>
        </div>
        <ul className="activity-list">
          {stats.recentActivities && stats.recentActivities.length > 0 ? (
            stats.recentActivities.map((act) => {
              const formattedTime = new Date(act.timestamp).toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              });
              return (
                <li key={act.id} className="history">
                  <div className="activity-marker"></div>
                  <div className="activity-info">
                    <p style={{ margin: 0, fontWeight: 500 }}>
                      <strong>{act.username}</strong>: {act.details}
                    </p>
                    <span>{formattedTime} &bull; Action: <code style={{ backgroundColor: 'var(--border-color)', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75rem' }}>{act.action}</code></span>
                  </div>
                </li>
              );
            })
          ) : (
            <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem', padding: '40px 0' }}>
              No recent logs found.
            </p>
          )}
        </ul>
      </div>
    </div>
  );
};

export default Dashboard;
