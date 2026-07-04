import React, { useContext, useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthContext, AuthProvider } from './context/AuthContext';
import PrivateRoute from './components/PrivateRoute';

// Import Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Donors from './pages/Donors';
import Inventory from './pages/Inventory';
import Hospitals from './pages/Hospitals';
import Requests from './pages/Requests';
import Appointments from './pages/Appointments';
import History from './pages/History';
import Reports from './pages/Reports';
import Profile from './pages/Profile';

// App Layout Wrapper
const MainLayout = ({ children }) => {
  const { user, logout } = useContext(AuthContext);
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');
  const [notifDropdown, setNotifDropdown] = useState(false);
  const [profileDropdown, setProfileDropdown] = useState(false);
  const [notifCount, setNotifCount] = useState(0);
  const [notifs, setNotifs] = useState([]);
  
  const location = useLocation();
  const navigate = useNavigate();

  // Load notifications from dashboard stats endpoint to show badges in header!
  useEffect(() => {
    const fetchNotifs = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;
      try {
        const res = await fetch('http://localhost:8080/api/dashboard/stats', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          let count = data.pendingRequests;
          let list = [];
          if (data.pendingRequests > 0) {
            list.push({
              id: 'req',
              type: 'critical',
              text: `Pending Orders: You have ${data.pendingRequests} request(s) awaiting approval.`
            });
          }
          const lowStocks = data.lowStockAlerts.filter(s => s.status === 'Critical');
          count += lowStocks.length;
          lowStocks.forEach((s, idx) => {
            list.push({
              id: `stock-${idx}`,
              type: 'warning',
              text: `Critical Stock: ${s.bloodGroup} has only ${s.availableUnits} units.`
            });
          });
          setNotifCount(count);
          setNotifs(list);
        }
      } catch (e) {
        console.error("Notif check failed", e);
      }
    };
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    if (newTheme === 'dark') {
      document.body.classList.replace('light-mode', 'dark-mode');
    } else {
      document.body.classList.replace('dark-mode', 'light-mode');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const currentTab = location.pathname.substring(1) || 'dashboard';

  const menuItems = [
    { id: 'dashboard', path: '/dashboard', label: 'Dashboard', icon: 'fa-solid fa-chart-line' },
    { id: 'donors', path: '/donors', label: 'Donors', icon: 'fa-solid fa-users' },
    { id: 'inventory', path: '/inventory', label: 'Blood Inventory', icon: 'fa-solid fa-boxes-stacked' },
    { id: 'hospitals', path: '/hospitals', label: 'Hospitals', icon: 'fa-solid fa-hospital' },
    { id: 'requests', path: '/requests', label: 'Blood Requests', icon: 'fa-solid fa-hand-holding-droplet' },
    { id: 'appointments', path: '/appointments', label: 'Appointments', icon: 'fa-solid fa-calendar-days' },
    { id: 'history', path: '/history', label: 'Donation History', icon: 'fa-solid fa-clock-rotate-left' },
    { id: 'reports', path: '/reports', label: 'Reports', icon: 'fa-solid fa-file-invoice-dollar' },
    { id: 'profile', path: '/profile', label: 'Profile', icon: 'fa-solid fa-user-cog' },
  ];

  return (
    <div className="main-workspace">
      {/* Sidebar */}
      <aside class="sidebar">
        <div class="sidebar-header">
          <div class="logo">
            <i class="fa-solid fa-droplet logo-icon animate-pulse"></i>
            <div class="logo-text">
              <h2>BLOOD BANK</h2>
              <p>MANAGEMENT SYSTEM</p>
            </div>
          </div>
        </div>

        <nav class="sidebar-menu">
          <ul>
            {menuItems.map(item => (
              <li 
                key={item.id} 
                className={`menu-item ${currentTab === item.id ? 'active' : ''}`}
                onClick={() => navigate(item.path)}
              >
                <i className={item.icon}></i> <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </nav>

        <div class="sidebar-footer" onClick={handleLogout}>
          <i class="fa-solid fa-right-from-bracket"></i> <span>Logout</span>
        </div>
      </aside>

      {/* Main Panel Content */}
      <main class="main-content">
        <header class="navbar">
          <div class="navbar-left">
            <h2>{currentTab.charAt(0).toUpperCase() + currentTab.slice(1).replace('-', ' ')}</h2>
          </div>
          <div class="navbar-right">
            {/* Theme Toggle */}
            <button class="icon-btn theme-toggle" onClick={toggleTheme} title="Toggle Mode">
              <i class={theme === 'light' ? 'fa-solid fa-moon' : 'fa-solid fa-sun'}></i>
            </button>

            {/* Notification Badge Dropdown */}
            <div class="dropdown">
              <button class="icon-btn" onClick={() => { setNotifDropdown(!notifDropdown); setProfileDropdown(false); }}>
                <i class="fa-regular fa-bell"></i>
                {notifCount > 0 && <span class="badge">{notifCount}</span>}
              </button>
              {notifDropdown && (
                <div class="dropdown-menu notif-menu show">
                  <h3>Alerts & Warnings</h3>
                  <div class="notif-list">
                    {notifs.length === 0 ? (
                      <p class="empty-notif">No critical alerts.</p>
                    ) : (
                      notifs.map(n => (
                        <div key={n.id} class="notif-item">
                          <div className={`notif-icon ${n.type}`}><i class="fa-solid fa-triangle-exclamation"></i></div>
                          <div><p>{n.text}</p></div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* ProfileDropdown */}
            <div class="dropdown profile-dropdown">
              <div class="user-profile-badge" onClick={() => { setProfileDropdown(!profileDropdown); setNotifDropdown(false); }}>
                <img src={user?.photo && user.photo.trim() !== '' ? user.photo : 'https://via.placeholder.com/35'} alt="Avatar" class="avatar-img" />
                <div class="user-profile-info">
                  <span class="username">{user?.fullName || 'User'}</span>
                  <span class="user-role">{user?.role || 'Staff'}</span>
                </div>
                <i class="fa-solid fa-angle-down arrow-icon"></i>
              </div>
              {profileDropdown && (
                <div class="dropdown-menu show">
                  <Link to="/profile" onClick={() => setProfileDropdown(false)}><i class="fa-regular fa-user"></i> My Profile</Link>
                  <hr />
                  <a href="#" onClick={handleLogout}><i class="fa-solid fa-right-from-bracket"></i> Logout</a>
                </div>
              )}
            </div>
          </div>
        </header>

        <div class="content-body" onClick={() => { setNotifDropdown(false); setProfileDropdown(false); }}>
          {children}
        </div>
      </main>
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          
          <Route path="/dashboard" element={
            <PrivateRoute>
              <MainLayout><Dashboard /></MainLayout>
            </PrivateRoute>
          } />
          <Route path="/donors" element={
            <PrivateRoute>
              <MainLayout><Donors /></MainLayout>
            </PrivateRoute>
          } />
          <Route path="/inventory" element={
            <PrivateRoute>
              <MainLayout><Inventory /></MainLayout>
            </PrivateRoute>
          } />
          <Route path="/hospitals" element={
            <PrivateRoute>
              <MainLayout><Hospitals /></MainLayout>
            </PrivateRoute>
          } />
          <Route path="/requests" element={
            <PrivateRoute>
              <MainLayout><Requests /></MainLayout>
            </PrivateRoute>
          } />
          <Route path="/appointments" element={
            <PrivateRoute>
              <MainLayout><Appointments /></MainLayout>
            </PrivateRoute>
          } />
          <Route path="/history" element={
            <PrivateRoute>
              <MainLayout><History /></MainLayout>
            </PrivateRoute>
          } />
          <Route path="/reports" element={
            <PrivateRoute>
              <MainLayout><Reports /></MainLayout>
            </PrivateRoute>
          } />
          <Route path="/profile" element={
            <PrivateRoute>
              <MainLayout><Profile /></MainLayout>
            </PrivateRoute>
          } />

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
