import { useState, useEffect, useRef } from "react";
import {
  Search,
  Bell,
  Calendar,
  Sun,
  Moon,
  AlertTriangle,
  Ban,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Check,
  CheckCheck,
  Menu,
  X,
  User
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useSettings } from "../context/SettingsContext";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../api";

function Header({ onToggleMobileMenu, mobileMenuOpen }) {
  const [currentDateFormatted, setCurrentDateFormatted] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(3);
  const dropdownRef = useRef(null);
  const profileDropdownRef = useRef(null);
  const searchInputRef = useRef(null);
  const mobileSearchInputRef = useRef(null);
  const navigate = useNavigate();
  const { settings, toggleTheme } = useSettings();
  const { user, logout } = useAuth();

  const getStoredReadIds = () => {
    try {
      const raw = localStorage.getItem("luna_read_notification_ids");
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  };

  const saveStoredReadIds = (ids) => {
    try {
      localStorage.setItem("luna_read_notification_ids", JSON.stringify(ids));
    } catch (e) {}
  };

  useEffect(() => {
    const updateDate = () => {
      const now = new Date();
      const options = {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric"
      };
      setCurrentDateFormatted(now.toLocaleDateString("en-US", options));
    };

    updateDate();
    const interval = setInterval(updateDate, 60000);
    return () => clearInterval(interval);
  }, []);

  // Global Ctrl+K shortcut listener to focus search
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (window.innerWidth <= 768) {
          setMobileSearchOpen(true);
          setTimeout(() => mobileSearchInputRef.current?.focus(), 50);
        } else if (searchInputRef.current) {
          searchInputRef.current.focus();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Fetch real notifications from inventory
  const loadNotifications = async () => {
    try {
      const res = await apiFetch("/api/drugs");
      if (res.ok) {
        const drugs = await res.json();
        const list = [];
        const readIds = getStoredReadIds();

        // 1. Check out-of-stock
        const outOfStock = drugs.filter((d) => d.stock === 0);
        outOfStock.forEach((d) => {
          list.push({
            id: `out-${d.id}`,
            type: "danger",
            title: "Out of Stock Warning",
            message: `${d.name} is completely out of stock!`,
            time: "Action needed",
            drugName: d.name,
            read: readIds.includes(`out-${d.id}`),
          });
        });

        // 2. Check low stock
        const lowStock = drugs.filter((d) => d.stock > 0 && d.stock <= 20);
        lowStock.forEach((d) => {
          list.push({
            id: `low-${d.id}`,
            type: "warning",
            title: "Low Stock Alert",
            message: `Only ${d.stock} units remaining for ${d.name}.`,
            time: "Restock soon",
            drugName: d.name,
            read: readIds.includes(`low-${d.id}`),
          });
        });

        // 3. Fallback alert if inventory is completely clean
        if (list.length === 0) {
          list.push({
            id: "sys-ready",
            type: "success",
            title: "System Synchronized",
            message: "All drug supplies are currently well-stocked.",
            time: "Just now",
            read: false,
          });
        }

        setNotifications(list);
        setUnreadCount(list.filter((n) => !n.read).length);
      }
    } catch (err) {
      console.error("Failed to load notifications:", err);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/drugs?search=${encodeURIComponent(searchTerm.trim())}`);
      setMobileSearchOpen(false);
    }
  };

  const markSingleAsRead = (id, e) => {
    if (e) e.stopPropagation();
    const readIds = getStoredReadIds();
    if (!readIds.includes(id)) {
      const updated = [...readIds, id];
      saveStoredReadIds(updated);
    }
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
  };

  const markAllAsRead = () => {
    const allIds = notifications.map((n) => n.id);
    saveStoredReadIds(allIds);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  const handleNotificationClick = (n) => {
    if (!n.read) markSingleAsRead(n.id);
    if (n.drugName) {
      navigate(`/drugs?search=${encodeURIComponent(n.drugName)}`);
    } else {
      navigate("/daily-sales");
    }
    setShowNotifications(false);
  };

  const displayName = settings.pharmacistName || user?.username || "Asmerom Teklay";
  const displayRole = settings.pharmacistRole || "Admin";

  return (
    <header className="app-top-header">
      {/* Mobile Hamburger Menu Toggle */}
      <button
        type="button"
        className="mobile-hamburger-btn"
        onClick={onToggleMobileMenu}
        aria-label="Toggle navigation drawer"
      >
        {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* Modern Search Bar with Ctrl+K shortcut badge (Desktop / Tablet) */}
      <form className="top-search-bar-modern" onSubmit={handleSearchSubmit}>
        <Search size={18} className="search-icon-modern" />
        <input
          ref={searchInputRef}
          type="text"
          placeholder="Search medicines, drugs..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <div className="search-shortcut-badge">
          <span>Ctrl + K</span>
        </div>
      </form>

      {/* Expandable Mobile Search Overlay (Mobile screens <= 768px) */}
      {mobileSearchOpen && (
        <div className="mobile-search-expanded-bar">
          <form className="mobile-search-form" onSubmit={handleSearchSubmit}>
            <Search size={18} className="mobile-search-form-icon" />
            <input
              ref={mobileSearchInputRef}
              type="text"
              autoFocus
              placeholder="Search medicines..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <button
              type="button"
              className="btn-close-mobile-search"
              onClick={() => setMobileSearchOpen(false)}
            >
              <X size={18} />
            </button>
          </form>
        </div>
      )}

      {/* Header Right Actions */}
      <div className="top-header-right">
        {/* Mobile Search Trigger Icon Button */}
        <button
          type="button"
          className="header-icon-pill-btn mobile-search-trigger-btn"
          onClick={() => {
            setMobileSearchOpen(!mobileSearchOpen);
            if (!mobileSearchOpen) {
              setTimeout(() => mobileSearchInputRef.current?.focus(), 60);
            }
          }}
          title="Search medicines"
        >
          <Search size={18} />
        </button>

        {/* Theme Toggle Button */}
        <button
          className="header-icon-pill-btn header-theme-toggle"
          onClick={toggleTheme}
          title={`Switch to ${settings.theme === "dark" ? "Light" : "Dark"} Mode`}
        >
          {settings.theme === "dark" ? (
            <Sun size={18} className="theme-sun-icon" />
          ) : (
            <Moon size={18} className="theme-moon-icon" />
          )}
        </button>

        {/* Notification Bell with Badge */}
        <div className="notification-wrapper-relative" ref={dropdownRef}>
          <button
            className={`notification-bell-btn-modern ${showNotifications ? "bell-active" : ""}`}
            title="Notifications"
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <Bell size={19} />
            {unreadCount > 0 && (
              <span className="notification-badge-red">{unreadCount}</span>
            )}
          </button>

          {/* Interactive Notifications Panel */}
          {showNotifications && (
            <div className="notifications-dropdown-menu-modern">
              <div className="notif-dropdown-header">
                <div className="notif-header-title">
                  <Bell size={16} className="text-blue-500" />
                  <h4>Notifications</h4>
                  {unreadCount > 0 && (
                    <span className="notif-pill-count">{unreadCount} New</span>
                  )}
                </div>
                {unreadCount > 0 ? (
                  <button className="btn-mark-read" onClick={markAllAsRead}>
                    <CheckCheck size={14} />
                    <span>Mark all read</span>
                  </button>
                ) : (
                  <span className="notif-all-caught-up">
                    <CheckCircle2 size={13} className="text-emerald-500" /> All caught up
                  </span>
                )}
              </div>

              <div className="notif-items-list">
                {notifications.length === 0 ? (
                  <div className="notif-empty-state">
                    <CheckCircle2 size={32} className="text-emerald-500" />
                    <p>No new alerts!</p>
                    <span>All inventory levels are looking healthy.</span>
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`notif-item-row ${n.read ? "notif-read" : "notif-unread"}`}
                      onClick={() => handleNotificationClick(n)}
                    >
                      <div className={`notif-icon-circle notif-type-${n.type}`}>
                        {n.type === "danger" && <Ban size={15} />}
                        {n.type === "warning" && <AlertTriangle size={15} />}
                        {n.type === "success" && <CheckCircle2 size={15} />}
                      </div>
                      <div className="notif-text-content">
                        <div className="notif-title-line">
                          <span className="notif-title">{n.title}</span>
                          <span className="notif-time">{n.time}</span>
                        </div>
                        <p className="notif-message">{n.message}</p>
                      </div>

                      <div className="notif-status-action">
                        {n.read ? (
                          <span className="notif-badge-read">
                            <Check size={12} /> Read
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="btn-mark-single-read"
                            title="Mark as read"
                            onClick={(e) => markSingleAsRead(n.id, e)}
                          >
                            <Check size={12} />
                          </button>
                        )}
                        <ChevronRight size={14} className="notif-arrow" />
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="notif-dropdown-footer">
                <button
                  className="btn-view-all-inventory"
                  onClick={() => {
                    navigate("/drugs");
                    setShowNotifications(false);
                  }}
                >
                  <span>Go to Inventory Management</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Date Dropdown Chip (Fri, Nov 28, 2026 ∨) */}
        <div className="header-date-chip-modern" title="Current Pharmacy Date">
          <Calendar size={15} className="date-chip-icon" />
          <span className="date-chip-text">{currentDateFormatted || "Today"}</span>
          <ChevronDown size={14} className="date-chip-chevron" />
        </div>

        {/* User Profile Pill Dropdown (Asmerom Teklay, Admin) */}
        <div className="header-user-profile-wrapper" ref={profileDropdownRef}>
          <button
            className="header-user-profile-pill"
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            title="User Profile Menu"
          >
            <div className="user-profile-avatar-circle">
              {settings.pharmacistPhoto ? (
                <img
                  src={settings.pharmacistPhoto}
                  alt={displayName}
                  className="user-header-avatar-img"
                />
              ) : (
                <User size={16} className="user-default-icon" />
              )}
            </div>
            <div className="user-profile-name-role">
              <span className="user-profile-name">{displayName}</span>
              <span className="user-profile-role">{displayRole}</span>
            </div>
            <ChevronDown size={15} className="user-profile-chevron" />
          </button>

          {/* Quick Profile Dropdown Menu */}
          {showProfileMenu && (
            <div className="header-profile-dropdown-card">
              <div className="profile-dropdown-header">
                <strong>{displayName}</strong>
                <span>{displayRole} &bull; {settings.pharmacyName || "Eyerus Pharmacy"}</span>
              </div>
              <div className="profile-dropdown-divider" />
              <button
                className="profile-dropdown-item"
                onClick={() => {
                  setShowProfileMenu(false);
                  navigate("/settings");
                }}
              >
                Settings & Profile
              </button>
              <button
                className="profile-dropdown-item text-red-danger"
                onClick={() => {
                  setShowProfileMenu(false);
                  if (window.confirm("Are you sure you want to sign out?")) {
                    logout();
                    navigate("/login");
                  }
                }}
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;
