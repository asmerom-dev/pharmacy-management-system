import { useState, useRef } from "react";
import {
  Settings as SettingsIcon,
  Save,
  Shield,
  User,
  Camera,
  Trash2,
  Sun,
  Moon,
  Sparkles,
  CheckCircle2,
  Lock,
  KeyRound,
  AlertCircle,
  Building,
  Coins
} from "lucide-react";
import { useSettings } from "../context/SettingsContext";
import { useAuth } from "../context/AuthContext";

function Settings() {
  const { settings, updateSettings } = useSettings();
  const { changePassword } = useAuth();
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    pharmacyName: settings.pharmacyName || "Eyerus Pharmacy",
    tagline: settings.tagline || "Health Today, Better Tomorrow",
    pharmacistName: settings.pharmacistName || "Asmerom Teklay",
    pharmacistRole: settings.pharmacistRole || "Admin",
    pharmacistPhoto: settings.pharmacistPhoto || "",
    theme: settings.theme || "light",
    currency: settings.currency || "ETB",
    taxRate: settings.taxRate || 15,
  });

  const [savedSuccess, setSavedSuccess] = useState(false);

  // Password change state
  const [pwData, setPwData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [pwSuccess, setPwSuccess] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwSubmitting, setPwSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("Image file must be under 2MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev) => ({ ...prev, pharmacistPhoto: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePhoto = () => {
    setFormData((prev) => ({ ...prev, pharmacistPhoto: "" }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleThemeSelect = (selectedTheme) => {
    setFormData((prev) => ({ ...prev, theme: selectedTheme }));
    updateSettings({ theme: selectedTheme });
  };

  const handleSave = (e) => {
    e.preventDefault();
    updateSettings(formData);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3500);
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwError("");
    setPwSuccess("");

    if (!pwData.currentPassword || !pwData.newPassword) {
      setPwError("Please enter both current and new password.");
      return;
    }

    if (pwData.newPassword.length < 6) {
      setPwError("New password must be at least 6 characters long.");
      return;
    }

    if (pwData.newPassword !== pwData.confirmPassword) {
      setPwError("New passwords do not match.");
      return;
    }

    try {
      setPwSubmitting(true);
      await changePassword(pwData.currentPassword, pwData.newPassword);
      setPwSuccess("Security master password updated successfully!");
      setPwData({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setTimeout(() => setPwSuccess(""), 4000);
    } catch (err) {
      setPwError(err.message || "Failed to update password.");
    } finally {
      setPwSubmitting(false);
    }
  };

  return (
    <div className="modern-settings-page">
      {/* Page Header */}
      <div className="modern-page-header">
        <div className="header-title-flex">
          <div className="header-icon-badge-blue">
            <SettingsIcon size={24} className="text-white" />
          </div>
          <div>
            <h1 className="modern-header-title">Settings &amp; Configuration</h1>
            <p className="modern-header-subtitle">
              Manage pharmacy branding, staff profiles, theme preferences, tax rates, and portal security.
            </p>
          </div>
        </div>
      </div>

      {savedSuccess && (
        <div className="modern-banner-alert alert-success settings-alert-anim">
          <CheckCircle2 size={18} />
          <span>All settings &amp; pharmacy configuration updated successfully!</span>
        </div>
      )}

      <form onSubmit={handleSave} className="settings-form-layout-modern">
        {/* Section 1: Appearance & Theme */}
        <div className="modern-settings-card">
          <div className="settings-card-header">
            <div className="settings-card-title-flex">
              <Sparkles size={18} className="text-blue-600" />
              <h3>Visual Theme &amp; Atmosphere</h3>
            </div>
          </div>

          <div className="theme-selection-grid-modern">
            <div
              className={`theme-modern-choice-card ${formData.theme === "light" ? "theme-choice-active" : ""}`}
              onClick={() => handleThemeSelect("light")}
            >
              <div className="theme-choice-icon-wrap bg-blue-50 text-blue-600">
                <Sun size={24} />
              </div>
              <div className="theme-choice-text">
                <h4 className="theme-choice-title">Modern Electric Clean (Light)</h4>
                <p className="theme-choice-desc">
                  Frosted crystal cards, vibrant electric blue accents, and pristine typography.
                </p>
              </div>
              <div className="theme-radio-indicator">
                {formData.theme === "light" && <div className="theme-radio-inner-dot" />}
              </div>
            </div>

            <div
              className={`theme-modern-choice-card ${formData.theme === "dark" ? "theme-choice-active" : ""}`}
              onClick={() => handleThemeSelect("dark")}
            >
              <div className="theme-choice-icon-wrap bg-slate-800 text-indigo-400">
                <Moon size={24} />
              </div>
              <div className="theme-choice-text">
                <h4 className="theme-choice-title">Midnight Slate (Dark)</h4>
                <p className="theme-choice-desc">
                  Deep dark indigo navy canvas with glowing cyan accents for night shifts.
                </p>
              </div>
              <div className="theme-radio-indicator">
                {formData.theme === "dark" && <div className="theme-radio-inner-dot" />}
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Pharmacist Profile */}
        <div className="modern-settings-card">
          <div className="settings-card-header">
            <div className="settings-card-title-flex">
              <User size={18} className="text-blue-600" />
              <h3>Staff / Pharmacist Profile</h3>
            </div>
          </div>

          <div className="profile-modern-row">
            <div className="profile-avatar-circle-preview">
              {formData.pharmacistPhoto ? (
                <img
                  src={formData.pharmacistPhoto}
                  alt="Pharmacist Profile"
                  className="avatar-full-img"
                />
              ) : (
                <div className="avatar-placeholder-sphere">
                  <User size={36} className="text-blue-500" />
                </div>
              )}
            </div>

            <div className="profile-uploader-info">
              <h4>Profile Picture</h4>
              <p>Upload a clean profile avatar or photo (JPG, PNG, max 2MB). Shown in header and sidebar.</p>

              <div className="profile-btn-row">
                <input
                  type="file"
                  accept="image/*"
                  ref={fileInputRef}
                  style={{ display: "none" }}
                  onChange={handlePhotoUpload}
                />
                <button
                  type="button"
                  className="btn-upload-photo-modern"
                  onClick={() => fileInputRef.current.click()}
                >
                  <Camera size={15} />
                  <span>{formData.pharmacistPhoto ? "Change Photo" : "Upload Photo"}</span>
                </button>

                {formData.pharmacistPhoto && (
                  <button
                    type="button"
                    className="btn-remove-photo-modern"
                    onClick={handleRemovePhoto}
                  >
                    <Trash2 size={15} />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="settings-grid-two-cols" style={{ marginTop: "20px" }}>
            <div className="modern-input-group">
              <label>Pharmacist / Owner Name</label>
              <input
                type="text"
                name="pharmacistName"
                value={formData.pharmacistName}
                onChange={handleChange}
                placeholder="e.g. Asmerom Teklay"
                required
              />
            </div>

            <div className="modern-input-group">
              <label>Role / Position Title</label>
              <input
                type="text"
                name="pharmacistRole"
                value={formData.pharmacistRole}
                onChange={handleChange}
                placeholder="e.g. Admin, Chief Pharmacist"
                required
              />
            </div>
          </div>
        </div>

        {/* Section 3: Pharmacy Branding */}
        <div className="modern-settings-card">
          <div className="settings-card-header">
            <div className="settings-card-title-flex">
              <Building size={18} className="text-blue-600" />
              <h3>Pharmacy Branding &amp; Identity</h3>
            </div>
          </div>

          <div className="settings-grid-two-cols">
            <div className="modern-input-group">
              <label>Pharmacy Name</label>
              <input
                type="text"
                name="pharmacyName"
                value={formData.pharmacyName}
                onChange={handleChange}
                placeholder="e.g. Eyerus Pharmacy"
                required
              />
            </div>

            <div className="modern-input-group">
              <label>Tagline / Slogan</label>
              <input
                type="text"
                name="tagline"
                value={formData.tagline}
                onChange={handleChange}
                placeholder="e.g. Health Today, Better Tomorrow"
                required
              />
            </div>
          </div>
        </div>

        {/* Section 4: Financial Configuration */}
        <div className="modern-settings-card">
          <div className="settings-card-header">
            <div className="settings-card-title-flex">
              <Coins size={18} className="text-blue-600" />
              <h3>Currency &amp; Tax Settings</h3>
            </div>
          </div>

          <div className="settings-grid-two-cols">
            <div className="modern-input-group">
              <label>System Currency</label>
              <input
                type="text"
                name="currency"
                value={formData.currency}
                onChange={handleChange}
                placeholder="ETB"
                required
              />
            </div>

            <div className="modern-input-group">
              <label>VAT / Sales Tax Percentage (%)</label>
              <input
                type="number"
                step="0.5"
                name="taxRate"
                value={formData.taxRate}
                onChange={handleChange}
                required
              />
            </div>
          </div>
        </div>

        {/* Save All Preferences Button */}
        <div className="settings-save-footer">
          <button type="submit" className="btn-primary-gradient btn-save-large">
            <Save size={18} />
            <span>Save All Preferences</span>
          </button>
        </div>
      </form>

      {/* Section 5: Security & Password */}
      <div className="modern-settings-card" style={{ marginTop: "24px" }}>
        <div className="settings-card-header">
          <div className="settings-card-title-flex">
            <Lock size={18} className="text-blue-600" />
            <h3>Portal Security &amp; Password</h3>
          </div>
        </div>

        {pwSuccess && (
          <div className="modern-banner-alert alert-success" style={{ marginBottom: "16px" }}>
            <CheckCircle2 size={18} />
            <span>{pwSuccess}</span>
          </div>
        )}

        {pwError && (
          <div className="modern-banner-alert alert-danger" style={{ marginBottom: "16px" }}>
            <AlertCircle size={18} />
            <span>{pwError}</span>
          </div>
        )}

        <form onSubmit={handlePasswordSubmit}>
          <div className="settings-grid-three-cols">
            <div className="modern-input-group">
              <label>Current Password</label>
              <input
                type="password"
                placeholder="Enter current password"
                value={pwData.currentPassword}
                onChange={(e) => setPwData({ ...pwData, currentPassword: e.target.value })}
                required
              />
            </div>

            <div className="modern-input-group">
              <label>New Password</label>
              <input
                type="password"
                placeholder="At least 6 characters"
                value={pwData.newPassword}
                onChange={(e) => setPwData({ ...pwData, newPassword: e.target.value })}
                required
              />
            </div>

            <div className="modern-input-group">
              <label>Confirm New Password</label>
              <input
                type="password"
                placeholder="Re-type new password"
                value={pwData.confirmPassword}
                onChange={(e) => setPwData({ ...pwData, confirmPassword: e.target.value })}
                required
              />
            </div>
          </div>

          <div style={{ marginTop: "16px" }}>
            <button
              type="submit"
              className="btn-security-update"
              disabled={pwSubmitting}
            >
              <KeyRound size={16} />
              <span>{pwSubmitting ? "Updating..." : "Update Master Password"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Settings;
