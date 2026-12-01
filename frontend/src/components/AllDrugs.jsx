import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { apiFetch } from "../api";
import {
  Pill,
  Plus,
  Search,
  Edit3,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Filter,
  ChevronLeft,
  ChevronRight,
  Boxes,
  Calendar,
  Sparkles,
  RefreshCw,
  X
} from "lucide-react";
import AddDrugModal from "./AddDrugModal";

const DEFAULT_SAMPLE_DRUGS = [
  { id: 1, name: "Paracetamol 500mg", category: "Analgesic", price: 25.00, stock: 120, expiry_date: "2027-05-15" },
  { id: 2, name: "Amoxicillin 500mg", category: "Antibiotics", price: 85.00, stock: 65, expiry_date: "2026-12-20" },
  { id: 3, name: "Ibuprofen 400mg", category: "Anti-inflammatory", price: 35.00, stock: 45, expiry_date: "2027-02-10" },
  { id: 4, name: "Metformin 500mg", category: "Antidiabetic", price: 55.00, stock: 80, expiry_date: "2027-08-30" },
  { id: 5, name: "Omeprazole 20mg", category: "Gastrointestinal", price: 40.00, stock: 15, expiry_date: "2026-11-20" },
  { id: 6, name: "Aspirin 75mg", category: "Cardiovascular", price: 20.00, stock: 95, expiry_date: "2027-04-12" },
  { id: 7, name: "Azithromycin 500mg", category: "Antibiotics", price: 110.00, stock: 0, expiry_date: "2026-10-18" },
  { id: 8, name: "Cetirizine 10mg", category: "Antihistamine", price: 18.00, stock: 8, expiry_date: "2027-01-25" },
  { id: 9, name: "Ciprofloxacin 500mg", category: "Antibiotics", price: 75.00, stock: 32, expiry_date: "2027-06-14" },
  { id: 10, name: "Atorvastatin 20mg", category: "Cardiovascular", price: 65.00, stock: 50, expiry_date: "2027-09-01" },
];

function AllDrugs() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [drugs, setDrugs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(searchParams.get("search") || "");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDrug, setEditingDrug] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const fetchDrugs = async () => {
    try {
      setLoading(true);
      const res = await apiFetch("/api/drugs");
      if (res.ok) {
        const data = await res.json();
        setDrugs(Array.isArray(data) && data.length > 0 ? data : DEFAULT_SAMPLE_DRUGS);
      } else {
        setDrugs(DEFAULT_SAMPLE_DRUGS);
      }
    } catch (err) {
      console.error("Error fetching drugs, using demo stock:", err);
      setDrugs(DEFAULT_SAMPLE_DRUGS);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrugs();
  }, []);

  useEffect(() => {
    const q = searchParams.get("search");
    if (q !== null) setSearchTerm(q);
  }, [searchParams]);

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete "${name}" from inventory?`)) {
      try {
        const res = await apiFetch(`/api/drugs/${id}`, { method: "DELETE" });
        if (res.ok) {
          setDrugs(drugs.filter((d) => d.id !== id));
        } else {
          alert("Failed to delete medication.");
        }
      } catch (err) {
        console.error("Error deleting drug:", err);
      }
    }
  };

  // Categories list
  const categories = ["All", ...new Set(drugs.map((d) => d.category).filter(Boolean))];

  // Quick counts
  const totalCount = drugs.length;
  const inStockCount = drugs.filter((d) => d.stock > 20).length;
  const lowStockCount = drugs.filter((d) => d.stock > 0 && d.stock <= 20).length;
  const outOfStockCount = drugs.filter((d) => d.stock === 0).length;

  // Filtering
  const filteredDrugs = drugs.filter((drug) => {
    const matchesSearch =
      drug.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (drug.category && drug.category.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory =
      selectedCategory === "All" || drug.category === selectedCategory;

    let status = "In Stock";
    if (drug.stock === 0) status = "Out of Stock";
    else if (drug.stock <= 20) status = "Low Stock";

    const matchesStatus =
      selectedStatus === "All" ||
      (selectedStatus === "In Stock" && drug.stock > 20) ||
      (selectedStatus === "Low Stock" && drug.stock > 0 && drug.stock <= 20) ||
      (selectedStatus === "Out of Stock" && drug.stock === 0);

    return matchesSearch && matchesCategory && matchesStatus;
  });

  // Pagination
  const totalEntries = filteredDrugs.length;
  const totalPages = Math.ceil(totalEntries / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedDrugs = filteredDrugs.slice(startIndex, startIndex + itemsPerPage);

  const formatETB = (val) => {
    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(parseFloat(val) || 0);
  };

  const getStatusBadge = (stock) => {
    if (stock === 0) {
      return (
        <span className="modern-status-badge badge-out">
          <span className="badge-pulsing-dot dot-out" />
          Out of Stock
        </span>
      );
    }
    if (stock <= 20) {
      return (
        <span className="modern-status-badge badge-low">
          <span className="badge-pulsing-dot dot-low" />
          Low Stock ({stock})
        </span>
      );
    }
    return (
      <span className="modern-status-badge badge-in">
        <span className="badge-pulsing-dot dot-in" />
        In Stock
      </span>
    );
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "N/A";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  };

  return (
    <div className="modern-inventory-page">
      {/* Page Header */}
      <div className="modern-page-header">
        <div className="header-title-flex">
          <div className="header-icon-badge-blue">
            <Pill size={24} className="text-white" />
          </div>
          <div>
            <h1 className="modern-header-title">Inventory / All Drugs</h1>
            <p className="modern-header-subtitle">
              Manage stock levels, pricing, category classifications, and expiration dates.
            </p>
          </div>
        </div>

        <div className="header-actions-group">
          <button
            className="btn-primary-gradient"
            onClick={() => {
              setEditingDrug(null);
              setIsModalOpen(true);
            }}
          >
            <Plus size={18} />
            <span>Add New Drug</span>
          </button>
        </div>
      </div>

      {/* Quick Summary Metric Pills */}
      <div className="inventory-summary-cards-row">
        <div
          className={`summary-pill-card ${selectedStatus === "All" ? "summary-pill-active" : ""}`}
          onClick={() => {
            setSelectedStatus("All");
            setCurrentPage(1);
          }}
        >
          <div className="summary-pill-icon bg-blue-100 text-blue-600">
            <Boxes size={18} />
          </div>
          <div className="summary-pill-text">
            <span className="summary-pill-num">{totalCount}</span>
            <span className="summary-pill-label">Total Medicines</span>
          </div>
        </div>

        <div
          className={`summary-pill-card ${selectedStatus === "In Stock" ? "summary-pill-active" : ""}`}
          onClick={() => {
            setSelectedStatus("In Stock");
            setCurrentPage(1);
          }}
        >
          <div className="summary-pill-icon bg-emerald-100 text-emerald-600">
            <CheckCircle2 size={18} />
          </div>
          <div className="summary-pill-text">
            <span className="summary-pill-num">{inStockCount}</span>
            <span className="summary-pill-label">In Stock (&gt;20)</span>
          </div>
        </div>

        <div
          className={`summary-pill-card ${selectedStatus === "Low Stock" ? "summary-pill-active" : ""}`}
          onClick={() => {
            setSelectedStatus("Low Stock");
            setCurrentPage(1);
          }}
        >
          <div className="summary-pill-icon bg-amber-100 text-amber-600">
            <AlertTriangle size={18} />
          </div>
          <div className="summary-pill-text">
            <span className="summary-pill-num">{lowStockCount}</span>
            <span className="summary-pill-label">Low Stock (1-20)</span>
          </div>
        </div>

        <div
          className={`summary-pill-card ${selectedStatus === "Out of Stock" ? "summary-pill-active" : ""}`}
          onClick={() => {
            setSelectedStatus("Out of Stock");
            setCurrentPage(1);
          }}
        >
          <div className="summary-pill-icon bg-rose-100 text-rose-600">
            <XCircle size={18} />
          </div>
          <div className="summary-pill-text">
            <span className="summary-pill-num">{outOfStockCount}</span>
            <span className="summary-pill-label">Out of Stock</span>
          </div>
        </div>
      </div>

      {/* Modern Filter & Search Toolbar */}
      <div className="modern-toolbar-card">
        {/* Search Bar */}
        <div className="toolbar-search-wrap">
          <Search size={18} className="toolbar-search-icon" />
          <input
            type="text"
            placeholder="Search by drug name, active ingredient or category..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
          {searchTerm && (
            <button
              className="toolbar-search-clear"
              onClick={() => {
                setSearchTerm("");
                setSearchParams({});
                setCurrentPage(1);
              }}
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Filter Dropdowns */}
        <div className="toolbar-filters-wrap">
          <div className="custom-select-box">
            <Filter size={15} className="select-left-icon" />
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="All">All Categories</option>
              {categories
                .filter((c) => c !== "All")
                .map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
            </select>
          </div>

          <div className="custom-select-box">
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="All">All Stock Statuses</option>
              <option value="In Stock">In Stock (&gt;20)</option>
              <option value="Low Stock">Low Stock (1-20)</option>
              <option value="Out of Stock">Out of Stock (0)</option>
            </select>
          </div>

          <button
            className="btn-refresh-icon"
            onClick={fetchDrugs}
            title="Refresh Inventory"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Modern Table Container */}
      <div className="modern-table-card">
        {loading ? (
          <div className="table-loading-container">
            <div className="loading-spinner-modern" />
            <p>Loading medications...</p>
          </div>
        ) : filteredDrugs.length === 0 ? (
          <div className="table-empty-state">
            <Pill size={40} className="empty-state-icon" />
            <h3>No medicines found</h3>
            <p>Try adjusting your search keywords or category filters.</p>
            {(searchTerm || selectedCategory !== "All" || selectedStatus !== "All") && (
              <button
                className="btn-clear-all-filters"
                onClick={() => {
                  setSearchTerm("");
                  setSelectedCategory("All");
                  setSelectedStatus("All");
                  setSearchParams({});
                }}
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="table-responsive-wrapper">
            <table className="modern-data-table">
              <thead>
                <tr>
                  <th style={{ width: "50px" }}>#</th>
                  <th>Medicine Name</th>
                  <th>Category</th>
                  <th>Stock Available</th>
                  <th>Unit Price</th>
                  <th>Expiry Date</th>
                  <th>Status</th>
                  <th style={{ textAlign: "center", width: "120px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedDrugs.map((drug, index) => {
                  const stockMax = Math.max(100, drug.stock);
                  const stockPct = Math.min(100, Math.round((drug.stock / stockMax) * 100));
                  let barColorClass = "bar-green";
                  if (drug.stock === 0) barColorClass = "bar-red";
                  else if (drug.stock <= 20) barColorClass = "bar-amber";

                  return (
                    <tr key={drug.id} className="modern-table-row">
                      <td className="row-index-cell">
                        {startIndex + index + 1}
                      </td>
                      <td className="row-drug-name-cell">
                        <div className="drug-name-avatar-wrap">
                          <div className="drug-mini-pill-icon">
                            <Pill size={15} />
                          </div>
                          <div>
                            <span className="drug-primary-name">{drug.name}</span>
                            {drug.generic_name && (
                              <span className="drug-generic-subtext">{drug.generic_name}</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="category-pill-tag">
                          {drug.category || "General"}
                        </span>
                      </td>
                      <td>
                        <div className="stock-level-cell-wrap">
                          <span className="stock-number-bold">{drug.stock}</span>
                          <div className="stock-mini-progress-track">
                            <div
                              className={`stock-mini-progress-fill ${barColorClass}`}
                              style={{ width: `${drug.stock === 0 ? 0 : Math.max(8, stockPct)}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="price-bold-cell">
                        {formatETB(drug.price)} <span className="currency-label">ETB</span>
                      </td>
                      <td className="date-cell">
                        <div className="expiry-date-flex">
                          <Calendar size={13} className="text-slate-400" />
                          <span>{formatDate(drug.expiry_date)}</span>
                        </div>
                      </td>
                      <td>{getStatusBadge(drug.stock)}</td>
                      <td className="actions-cell">
                        <div className="table-action-buttons-wrap">
                          <button
                            className="btn-action-round btn-edit-hover"
                            title="Edit Medication"
                            onClick={() => {
                              setEditingDrug(drug);
                              setIsModalOpen(true);
                            }}
                          >
                            <Edit3 size={15} />
                          </button>
                          <button
                            className="btn-action-round btn-delete-hover"
                            title="Delete Medication"
                            onClick={() => handleDelete(drug.id, drug.name)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Modern Pagination Footer */}
        {filteredDrugs.length > 0 && (
          <div className="table-pagination-footer">
            <span className="pagination-info-text">
              Showing <strong>{startIndex + 1}</strong> to{" "}
              <strong>{Math.min(startIndex + itemsPerPage, totalEntries)}</strong> of{" "}
              <strong>{totalEntries}</strong> medicines
            </span>

            <div className="pagination-controls-group">
              <button
                className="btn-pagination-nav"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={16} />
                <span>Prev</span>
              </button>

              <div className="pagination-pages-list">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    className={`btn-page-number ${currentPage === page ? "page-active" : ""}`}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                ))}
              </div>

              <button
                className="btn-pagination-nav"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              >
                <span>Next</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Drug Modal */}
      <AddDrugModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingDrug(null);
        }}
        editingDrug={editingDrug}
        onDrugAdded={() => {
          fetchDrugs();
        }}
      />
    </div>
  );
}

export default AllDrugs;
