import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Pill,
  ShoppingCart,
  TrendingUp,
  Settings,
  LogOut,
  X,
  Activity,
  Plus
} from "lucide-react";
import { useSettings } from "../context/SettingsContext";
import { useAuth } from "../context/AuthContext";

function Sidebar({ mobileOpen, onClose }) {
  const { settings } = useSettings();
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    if (window.confirm("Are you sure you want to sign out of the Pharmacy Portal?")) {
      logout();
      navigate("/login");
    }
  };

  const handleNavClick = () => {
    if (onClose) onClose();
  };

  const pharmacyDisplayName = settings.pharmacyName || user?.pharmacy_name || "Eyerus Pharmacy";
  const pharmacyTagline = settings.tagline || "Health Today, Better Tomorrow";

  return (
    <aside className={`app-sidebar ${mobileOpen ? "sidebar-mobile-open" : ""}`}>
      {/* Brand Header */}
      <div className="sidebar-brand-container">
        <div className="sidebar-brand-header-flex">
          {/* Modern 3D Glowing Pill Badge */}
          <div className="brand-logo-badge-modern">
            <div className="pill-badge-glow-ring">
              <svg viewBox="0 0 36 36" className="brand-pill-svg" fill="none">
                <defs>
                  <linearGradient id="pillGradGreen" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#10B981" />
                    <stop offset="100%" stopColor="#059669" />
                  </linearGradient>
                  <linearGradient id="pillGradBlue" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#38BDF8" />
                    <stop offset="100%" stopColor="#2563EB" />
                  </linearGradient>
                </defs>
                {/* 3D Pill Capsule Angled */}
                <g transform="rotate(-35 18 18)">
                  <rect x="11" y="6" width="14" height="12" rx="7" fill="url(#pillGradGreen)" />
                  <rect x="11" y="18" width="14" height="12" rx="7" fill="url(#pillGradBlue)" />
                  <line x1="11" y1="18" x2="25" y2="18" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.8" />
                  <circle cx="15" cy="11" r="2" fill="#FFFFFF" opacity="0.5" />
                </g>
              </svg>
            </div>
          </div>

          <div className="brand-text-block">
            <h1 className="brand-name">{pharmacyDisplayName}</h1>
            <p className="brand-tagline">{pharmacyTagline}</p>
          </div>

          {/* Mobile Close Button */}
          <button
            type="button"
            className="btn-sidebar-mobile-close"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="sidebar-nav-menu">
        <NavLink
          to="/"
          end
          onClick={handleNavClick}
          className={({ isActive }) =>
            `nav-item-link ${isActive ? "nav-item-active" : ""}`
          }
        >
          <LayoutDashboard size={19} className="nav-item-icon" />
          <span>Dashboard</span>
        </NavLink>

        <NavLink
          to="/drugs"
          onClick={handleNavClick}
          className={({ isActive }) =>
            `nav-item-link ${isActive ? "nav-item-active" : ""}`
          }
        >
          <Pill size={19} className="nav-item-icon" />
          <span>Inventory / All Drugs</span>
        </NavLink>

        <NavLink
          to="/sell"
          onClick={handleNavClick}
          className={({ isActive }) =>
            `nav-item-link ${isActive ? "nav-item-active" : ""}`
          }
        >
          <ShoppingCart size={19} className="nav-item-icon" />
          <span>Sell Medicine (POS)</span>
        </NavLink>

        <NavLink
          to="/daily-sales"
          onClick={handleNavClick}
          className={({ isActive }) =>
            `nav-item-link ${isActive ? "nav-item-active" : ""}`
          }
        >
          <TrendingUp size={19} className="nav-item-icon" />
          <span>Daily Sales & Reports</span>
        </NavLink>

        <NavLink
          to="/settings"
          onClick={handleNavClick}
          className={({ isActive }) =>
            `nav-item-link ${isActive ? "nav-item-active" : ""}`
          }
        >
          <Settings size={19} className="nav-item-icon" />
          <span>Settings</span>
        </NavLink>
      </nav>

      {/* Bottom Panel: Pharmacy Status & Logout */}
      <div className="sidebar-bottom-panel">
        {/* Pharmacy Status Card (Matching reference) */}
        <div className="pharmacy-status-card">
          <div className="status-cross-badge">
            <svg viewBox="0 0 24 24" className="cross-svg" fill="none">
              <rect width="24" height="24" rx="6" fill="#10B981" />
              <path
                d="M12 7V17M7 12H17"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="status-info-text">
            <h4 className="status-pharmacy-name">{pharmacyDisplayName}</h4>
            <div className="status-online-indicator">
              <span className="pulsing-green-dot" />
              <span className="online-label">Online</span>
            </div>
          </div>
        </div>

        {/* Sleek Logout Button */}
        <button
          className="btn-logout-sidebar-modern"
          onClick={handleLogout}
          title="Sign out of Pharmacy Portal"
        >
          <LogOut size={16} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
