import { useState, useEffect } from "react";
import { apiFetch } from "../api";
import { X, Pill, Save, Calendar, CheckCircle2 } from "lucide-react";

function AddDrugModal({ isOpen, onClose, onDrugAdded, editingDrug }) {
  const [formData, setFormData] = useState({
    name: "",
    category: "",
    price: "",
    stock: "",
    expiry_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (editingDrug) {
      setFormData({
        name: editingDrug.name || "",
        category: editingDrug.category || "",
        price: editingDrug.price !== undefined ? editingDrug.price.toString() : "",
        stock: editingDrug.stock !== undefined ? editingDrug.stock.toString() : "",
        expiry_date: editingDrug.expiry_date || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      });
    } else {
      setFormData({
        name: "",
        category: "",
        price: "",
        stock: "",
        expiry_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      });
    }
    setError("");
  }, [editingDrug, isOpen]);

  if (!isOpen) return null;

  const categories = [
    "Pain Reliever",
    "Antibiotic",
    "Gastric",
    "Diabetes",
    "Blood Pressure",
    "Allergy",
    "Blood Thinner",
    "Vitamin",
    "Respiratory",
    "Cholesterol"
  ];

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.name || !formData.category || !formData.price || formData.stock === "") {
      setError("Please fill in all required fields.");
      return;
    }

    try {
      setLoading(true);
      const url = editingDrug ? `/api/drugs/${editingDrug.id}` : "/api/drugs";
      const method = editingDrug ? "PUT" : "POST";

      const res = await apiFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          category: formData.category,
          price: parseFloat(formData.price),
          stock: parseInt(formData.stock, 10),
          expiry_date: formData.expiry_date,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save medication");
      }

      const resultDrug = await res.json();
      if (onDrugAdded) onDrugAdded(resultDrug);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container-modern" onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="modal-header-modern">
          <div className="modal-title-flex">
            <div className="modal-title-sphere">
              <Pill size={18} className="text-white" />
            </div>
            <h3>{editingDrug ? "Edit Medicine Details" : "Add New Medicine"}</h3>
          </div>
          <button className="modal-close-btn-modern" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Modal Content */}
        <form onSubmit={handleSubmit} className="modal-body-form-modern">
          {error && <div className="modern-banner-alert alert-danger mb-4">{error}</div>}

          <div className="modal-form-grid">
            <div className="modern-input-group">
              <label>
                Medicine Name <span className="req-star">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Paracetamol 500mg"
                required
              />
            </div>

            <div className="modern-input-group">
              <label>
                Category <span className="req-star">*</span>
              </label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                required
              >
                <option value="">Select category...</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="modern-input-group">
              <label>
                Unit Price (ETB) <span className="req-star">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                name="price"
                value={formData.price}
                onChange={handleChange}
                placeholder="e.g. 45.00"
                required
              />
            </div>

            <div className="modern-input-group">
              <label>
                Stock Units in Inventory <span className="req-star">*</span>
              </label>
              <input
                type="number"
                name="stock"
                value={formData.stock}
                onChange={handleChange}
                placeholder="e.g. 100"
                required
              />
            </div>

            <div className="modern-input-group full-span">
              <label>
                Expiry Date <span className="req-star">*</span>
              </label>
              <div className="date-input-wrap">
                <input
                  type="date"
                  name="expiry_date"
                  value={formData.expiry_date}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>

          {/* Modal Footer Buttons */}
          <div className="modal-footer-modern">
            <button
              type="button"
              className="btn-cancel-modern"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary-gradient"
              disabled={loading}
            >
              <Save size={16} />
              <span>{loading ? "Saving..." : editingDrug ? "Update Medicine" : "Save Medicine"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddDrugModal;
