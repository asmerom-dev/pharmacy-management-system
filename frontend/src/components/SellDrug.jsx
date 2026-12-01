import { useState, useEffect, useMemo } from "react";
import { apiFetch } from "../api";
import { useSettings } from "../context/SettingsContext";
import {
  ShoppingCart,
  Search,
  Plus,
  Minus,
  Trash2,
  Printer,
  CheckCircle2,
  Pill,
  User,
  Phone,
  X,
  AlertCircle,
  Receipt,
  Sparkles,
  Zap,
  ArrowRight,
  ChevronLeft
} from "lucide-react";

const DEFAULT_POS_DRUGS = [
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

function SellDrug() {
  const { settings } = useSettings();
  const [drugs, setDrugs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [receiptData, setReceiptData] = useState(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [digitalReceiptOption, setDigitalReceiptOption] = useState("skip"); // "skip" | "whatsapp" | "telegram"
  const [mobileTab, setMobileTab] = useState("catalog"); // "catalog" | "bill" for screens <= 992px

  const fetchDrugs = async () => {
    try {
      setLoading(true);
      const res = await apiFetch("/api/drugs");
      if (res.ok) {
        const data = await res.json();
        setDrugs(Array.isArray(data) && data.length > 0 ? data : DEFAULT_POS_DRUGS);
      } else {
        setDrugs(DEFAULT_POS_DRUGS);
      }
    } catch (err) {
      console.error("Error fetching POS drugs, using demo stock:", err);
      setDrugs(DEFAULT_POS_DRUGS);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrugs();
  }, []);

  const addToCart = (drug) => {
    setSuccessMessage("");
    setErrorMessage("");

    if (drug.stock <= 0) {
      setErrorMessage(`${drug.name} is out of stock!`);
      return;
    }

    setCart((prevCart) => {
      const existing = prevCart.find((item) => item.id === drug.id);
      if (existing) {
        if (existing.quantity >= drug.stock) {
          setErrorMessage(`Cannot exceed available stock (${drug.stock}) for ${drug.name}`);
          return prevCart;
        }
        return prevCart.map((item) =>
          item.id === drug.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      } else {
        return [
          ...prevCart,
          {
            id: drug.id,
            name: drug.name,
            category: drug.category,
            price: parseFloat(drug.price),
            stock: drug.stock,
            quantity: 1,
          },
        ];
      }
    });
  };

  const updateQuantity = (id, delta) => {
    setCart((prevCart) =>
      prevCart
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            if (newQty <= 0) return null;
            if (newQty > item.stock) {
              setErrorMessage(`Only ${item.stock} in stock for ${item.name}`);
              return item;
            }
            return { ...item, quantity: newQty };
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const clearCart = () => {
    setCart([]);
    setErrorMessage("");
    setSuccessMessage("");
  };

  // Calculations
  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const taxRatePercent = settings.taxRate !== undefined ? settings.taxRate : 15;
  const tax = subtotal * (taxRatePercent / 100);
  const total = subtotal + tax;

  const handleCheckoutAndPrint = async () => {
    if (cart.length === 0) {
      setErrorMessage("Please add at least one medication to the bill.");
      return;
    }

    try {
      setIsProcessing(true);
      setErrorMessage("");

      const payload = {
        customer_name: customerName
          ? `${customerName.trim()}${customerPhone ? ` (${customerPhone.trim()})` : ""}`
          : "Walk-in Customer",
        items: cart.map((item) => ({
          drug_id: item.id,
          quantity: item.quantity,
        })),
      };

      const res = await apiFetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to process sale");
      }

      setSuccessMessage(
        `Sale completed successfully for ETB ${total.toFixed(2)}!`
      );

      const completedReceipt = {
        receiptNumber: `EP-${Date.now().toString().slice(-6)}`,
        date: new Date().toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric"
        }),
        time: new Date().toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true
        }),
        customerName: customerName.trim() || "Walk-in Customer",
        customerPhone: customerPhone.trim(),
        items: cart.map((i) => ({
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          total: i.price * i.quantity
        })),
        subtotal,
        tax,
        total,
        pharmacyName: settings.pharmacyName || "Eyerus Pharmacy",
        tagline: settings.tagline || "Health Today, Better Tomorrow"
      };

      setReceiptData(completedReceipt);
      setShowReceiptModal(true);

      if (digitalReceiptOption === "whatsapp") {
        handleSendWhatsApp(completedReceipt);
      } else if (digitalReceiptOption === "telegram") {
        handleSendTelegram(completedReceipt);
      }

      clearCart();
      setCustomerName("");
      setCustomerPhone("");
      setMobileTab("catalog");
      fetchDrugs();
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePrintSlip = () => {
    window.print();
  };

  const generateReceiptText = (customData = null) => {
    const data = customData || receiptData;
    if (!data) return "";
    return [
      `🧾 ${data.pharmacyName.toUpperCase()}`,
      `${data.tagline}`,
      `--------------------------------`,
      `Receipt: #${data.receiptNumber}`,
      `Date: ${data.date}  ${data.time}`,
      `Customer: ${data.customerName}`,
      data.customerPhone ? `Phone: ${data.customerPhone}` : null,
      `--------------------------------`,
      ...data.items.map(
        (it) => `• ${it.name} (x${it.quantity}): ETB ${it.total.toFixed(2)}`
      ),
      `--------------------------------`,
      `Subtotal: ETB ${data.subtotal.toFixed(2)}`,
      `Tax (${taxRatePercent}%): ETB ${data.tax.toFixed(2)}`,
      `GRAND TOTAL: ETB ${data.total.toFixed(2)}`,
      `--------------------------------`,
      `Thank you for choosing ${data.pharmacyName}!`,
      `Get well soon 🌿`
    ].filter(Boolean).join("\n");
  };

  const formatPhoneForWhatsApp = (rawPhone) => {
    if (!rawPhone) return "";
    let clean = rawPhone.replace(/[^0-9]/g, "");
    if (clean.startsWith("0")) {
      clean = "251" + clean.slice(1);
    }
    return clean;
  };

  const handleSendWhatsApp = (customData = null) => {
    const data = customData || receiptData;
    if (!data) return;
    const text = generateReceiptText(data);
    const phone = formatPhoneForWhatsApp(data.customerPhone);
    const waUrl = phone
      ? `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(text)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(waUrl, "_blank");
  };

  const handleSendTelegram = (customData = null) => {
    const data = customData || receiptData;
    if (!data) return;
    const text = generateReceiptText(data);
    const tgUrl = `https://t.me/share/url?url=${encodeURIComponent(text)}`;
    window.open(tgUrl, "_blank");
  };

  const categories = ["All", ...new Set(drugs.map((d) => d.category).filter(Boolean))];

  // Filtering & Sorting
  const filteredAndSortedDrugs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    return drugs
      .filter((drug) => {
        const matchesCategory =
          selectedCategory === "All" || drug.category === selectedCategory;
        if (!matchesCategory) return false;
        if (!q) return true;
        return (
          drug.name.toLowerCase().includes(q) ||
          (drug.category && drug.category.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (q) {
          const aStarts = a.name.toLowerCase().startsWith(q);
          const bStarts = b.name.toLowerCase().startsWith(q);
          if (aStarts && !bStarts) return -1;
          if (!aStarts && bStarts) return 1;
        }
        return a.name.localeCompare(b.name);
      });
  }, [drugs, searchTerm, selectedCategory]);

  const formatETB = (val) => {
    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(parseFloat(val) || 0);
  };

  const totalItemsCount = cart.reduce((a, b) => a + b.quantity, 0);

  return (
    <div className="modern-pos-page">
      {/* Page Header */}
      <div className="modern-page-header">
        <div className="header-title-flex">
          <div className="header-icon-badge-blue">
            <ShoppingCart size={24} className="text-white" />
          </div>
          <div>
            <h1 className="modern-header-title">Sell Medicine (POS)</h1>
            <p className="modern-header-subtitle">
              Fast point-of-sale billing, live stock validation, and digital invoice dispatch.
            </p>
          </div>
        </div>

        <div className="header-actions-group">
          <button
            className="btn-print-pos-tool"
            onClick={() => window.print()}
            title="Print POS View"
          >
            <Printer size={16} />
            <span>Print View</span>
          </button>
        </div>
      </div>

      {/* Alert Messages */}
      {successMessage && (
        <div className="modern-banner-alert alert-success">
          <CheckCircle2 size={18} />
          <span>{successMessage}</span>
          <button className="btn-close-alert" onClick={() => setSuccessMessage("")}>
            &times;
          </button>
        </div>
      )}
      {errorMessage && (
        <div className="modern-banner-alert alert-danger">
          <AlertCircle size={18} />
          <span>{errorMessage}</span>
          <button className="btn-close-alert" onClick={() => setErrorMessage("")}>
            &times;
          </button>
        </div>
      )}

      {/* Responsive Mobile / Tablet Tab Switcher (Only visible <= 992px) */}
      <div className="pos-mobile-nav-tabs">
        <button
          type="button"
          className={`pos-mobile-nav-tab ${mobileTab === "catalog" ? "active" : ""}`}
          onClick={() => setMobileTab("catalog")}
        >
          <Pill size={16} />
          <span>Catalog ({filteredAndSortedDrugs.length})</span>
        </button>
        <button
          type="button"
          className={`pos-mobile-nav-tab ${mobileTab === "bill" ? "active" : ""}`}
          onClick={() => setMobileTab("bill")}
        >
          <Receipt size={16} />
          <span>Current Bill ({totalItemsCount})</span>
          {total > 0 && <span className="pos-tab-total-pill">{formatETB(total)} ETB</span>}
        </button>
      </div>

      {/* Main 2-Column Split POS Workspace */}
      <div className={`pos-split-grid-modern ${mobileTab === "catalog" ? "mobile-show-catalog" : "mobile-show-bill"}`}>
        {/* Left Side: Medicines Catalog */}
        <div className="pos-catalog-section">
          {/* Search & Quick Category Filters */}
          <div className="pos-catalog-toolbar">
            <div className="pos-search-input-wrap">
              <Search size={18} className="pos-search-icon" />
              <input
                type="text"
                placeholder="Search medicine (e.g. Paracetamol, Amoxicillin)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button
                  type="button"
                  className="btn-clear-pos-search"
                  onClick={() => setSearchTerm("")}
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {/* Category Filter Pills */}
            <div className="pos-category-pills-scroll">
              {categories.map((cat) => (
                <button
                  key={cat}
                  className={`pos-category-pill-btn ${selectedCategory === cat ? "active-cat-pill" : ""}`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Medicines Grid / Cards */}
          <div className="pos-medicines-cards-grid">
            {loading ? (
              <div className="pos-catalog-empty">
                <div className="loading-spinner-modern" />
                <p>Loading drug catalogue...</p>
              </div>
            ) : filteredAndSortedDrugs.length === 0 ? (
              <div className="pos-catalog-empty">
                <Pill size={38} className="text-slate-300 mb-2" />
                <p>No medicines found matching "{searchTerm}"</p>
                <span>Try clearing the search or category filter</span>
              </div>
            ) : (
              filteredAndSortedDrugs.map((drug) => {
                const isOutOfStock = drug.stock <= 0;
                const isLowStock = drug.stock > 0 && drug.stock <= 20;

                return (
                  <div
                    key={drug.id}
                    className={`pos-drug-card-modern ${isOutOfStock ? "card-out-of-stock" : ""}`}
                    onClick={() => !isOutOfStock && addToCart(drug)}
                  >
                    <div className="drug-card-top-row">
                      <div className="drug-card-icon-sphere">
                        <Pill size={16} />
                      </div>
                      <span
                        className={`pos-stock-pill-badge ${
                          isOutOfStock
                            ? "pill-out"
                            : isLowStock
                            ? "pill-low"
                            : "pill-in"
                        }`}
                      >
                        {isOutOfStock ? "Out of Stock" : `Stock: ${drug.stock}`}
                      </span>
                    </div>

                    <div className="drug-card-middle-content">
                      <h4 className="pos-card-drug-name">{drug.name}</h4>
                      <span className="pos-card-category">{drug.category || "General"}</span>
                    </div>

                    <div className="drug-card-bottom-row">
                      <div className="drug-card-price-block">
                        <span className="pos-price-num">{formatETB(drug.price)}</span>
                        <span className="pos-price-unit">ETB</span>
                      </div>

                      <button
                        className="btn-pos-add-pill"
                        disabled={isOutOfStock}
                        onClick={(e) => {
                          e.stopPropagation();
                          addToCart(drug);
                        }}
                        title={isOutOfStock ? "Out of Stock" : "Add to bill"}
                      >
                        <Plus size={16} />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Side: Current Bill & Checkout Pad */}
        <div className="pos-checkout-section">
          <div className="pos-bill-glass-card">
            <div className="pos-bill-card-header">
              <div className="bill-title-wrap">
                <Receipt size={19} className="text-blue-600" />
                <h3>Current Bill</h3>
                {cart.length > 0 && (
                  <span className="cart-items-count-badge">
                    {totalItemsCount} items
                  </span>
                )}
              </div>

              <div className="pos-bill-header-actions">
                {/* On mobile, allow quick back to catalog */}
                <button
                  type="button"
                  className="btn-back-to-catalog-mobile"
                  onClick={() => setMobileTab("catalog")}
                >
                  <ChevronLeft size={14} />
                  <span>Catalog</span>
                </button>

                {cart.length > 0 && (
                  <button className="btn-clear-bill-modern" onClick={clearCart}>
                    <Trash2 size={14} />
                    <span>Clear</span>
                  </button>
                )}
              </div>
            </div>

            {/* Cart Items Table */}
            <div className="pos-cart-items-scroll-area">
              {cart.length === 0 ? (
                <div className="pos-cart-empty-state">
                  <div className="empty-cart-sphere">
                    <ShoppingCart size={32} className="text-slate-400" />
                  </div>
                  <h4>Your bill is empty</h4>
                  <p>Click on any medicine from the catalog to add it to this sale</p>
                </div>
              ) : (
                <div className="pos-cart-items-list">
                  {cart.map((item) => (
                    <div key={item.id} className="pos-cart-item-row">
                      <div className="cart-item-info">
                        <span className="cart-item-name-bold">{item.name}</span>
                        <span className="cart-item-unit-price">
                          {formatETB(item.price)} ETB each
                        </span>
                      </div>

                      <div className="cart-item-controls-and-total">
                        <div className="modern-qty-counter">
                          <button
                            className="qty-btn"
                            onClick={() => updateQuantity(item.id, -1)}
                            title="Decrease"
                          >
                            <Minus size={13} />
                          </button>
                          <span className="qty-value-label">{item.quantity}</span>
                          <button
                            className="qty-btn"
                            onClick={() => updateQuantity(item.id, 1)}
                            title="Increase"
                          >
                            <Plus size={13} />
                          </button>
                        </div>

                        <span className="cart-item-subtotal-bold">
                          {formatETB(item.price * item.quantity)} ETB
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Customer Inputs */}
            <div className="pos-customer-details-card">
              <div className="customer-field-group">
                <label className="customer-field-label">Customer Name</label>
                <div className="customer-input-box">
                  <User size={15} className="customer-input-icon" />
                  <input
                    type="text"
                    placeholder="Walk-in Customer (optional)"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                  />
                </div>
              </div>

              <div className="customer-field-group">
                <label className="customer-field-label">Phone Number (Digital Receipt)</label>
                <div className="customer-input-box">
                  <Phone size={15} className="customer-input-icon" />
                  <input
                    type="tel"
                    placeholder="e.g. 0911234567"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                  />
                </div>
              </div>

              {/* Digital Receipt Options Pills */}
              <div className="digital-receipt-options-wrapper">
                <label className="customer-field-label">Receipt Dispatch</label>
                <div className="receipt-dispatch-pills-row">
                  <button
                    type="button"
                    className={`dispatch-pill-btn ${digitalReceiptOption === "skip" ? "pill-active-skip" : ""}`}
                    onClick={() => setDigitalReceiptOption("skip")}
                  >
                    Skip
                  </button>
                  <button
                    type="button"
                    className={`dispatch-pill-btn ${digitalReceiptOption === "whatsapp" ? "pill-active-wa" : ""}`}
                    onClick={() => setDigitalReceiptOption("whatsapp")}
                  >
                    WhatsApp
                  </button>
                  <button
                    type="button"
                    className={`dispatch-pill-btn ${digitalReceiptOption === "telegram" ? "pill-active-tg" : ""}`}
                    onClick={() => setDigitalReceiptOption("telegram")}
                  >
                    Telegram
                  </button>
                </div>
              </div>
            </div>

            {/* Financial Summary & Grand Total */}
            <div className="pos-financial-totals-box">
              <div className="totals-row">
                <span className="totals-label">Subtotal</span>
                <span className="totals-val">{formatETB(subtotal)} ETB</span>
              </div>
              <div className="totals-row">
                <span className="totals-label">VAT / Tax ({taxRatePercent}%)</span>
                <span className="totals-val">{formatETB(tax)} ETB</span>
              </div>
              <div className="totals-grand-banner">
                <div>
                  <span className="grand-label-sub">Grand Total</span>
                  <h2 className="grand-amount-display">{formatETB(total)} ETB</h2>
                </div>
                <div className="grand-badge-verified">
                  <Sparkles size={16} />
                  <span>Ready</span>
                </div>
              </div>
            </div>

            {/* Complete Sale Button */}
            <button
              className="btn-complete-pos-sale"
              disabled={cart.length === 0 || isProcessing}
              onClick={handleCheckoutAndPrint}
            >
              {isProcessing ? (
                <span>Processing Sale...</span>
              ) : (
                <>
                  <Zap size={18} />
                  <span>
                    {digitalReceiptOption === "whatsapp"
                      ? "Complete Sale & Send WhatsApp"
                      : digitalReceiptOption === "telegram"
                      ? "Complete Sale & Send Telegram"
                      : "Complete Sale & Print Receipt"}
                  </span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Floating Bottom Quick Checkout Bar for Mobile Screens (Visible when in catalog tab with items in cart) */}
      {mobileTab === "catalog" && cart.length > 0 && (
        <div className="pos-floating-mobile-bar">
          <div className="pos-floating-bar-info">
            <span className="pos-floating-bar-count">{totalItemsCount} items</span>
            <span className="pos-floating-bar-total">{formatETB(total)} ETB</span>
          </div>
          <button
            type="button"
            className="btn-pos-floating-checkout"
            onClick={() => setMobileTab("bill")}
          >
            <span>Review Bill</span>
            <ArrowRight size={16} />
          </button>
        </div>
      )}

      {/* Printable Small Receipt Card Modal */}
      {showReceiptModal && receiptData && (
        <div className="receipt-modal-backdrop">
          <div className="receipt-modal-dialog-modern">
            <div className="receipt-modal-header no-print">
              <div className="receipt-modal-title">
                <CheckCircle2 size={20} className="text-emerald-500" />
                <span>Sale Successfully Recorded</span>
              </div>
              <button
                className="btn-close-receipt-modal"
                onClick={() => setShowReceiptModal(false)}
                title="Close"
              >
                <X size={20} />
              </button>
            </div>

            <div id="printable-receipt-card" className="receipt-thermal-card-modern">
              <div className="receipt-card-header">
                <div className="receipt-cross-symbol">🌿</div>
                <h2 className="receipt-pharmacy-name">{receiptData.pharmacyName}</h2>
                <p className="receipt-pharmacy-tagline">{receiptData.tagline}</p>
                <div className="receipt-divider-dash" />

                <div className="receipt-details-list">
                  <div className="receipt-detail-row">
                    <span>Receipt #:</span>
                    <strong>{receiptData.receiptNumber}</strong>
                  </div>
                  <div className="receipt-detail-row">
                    <span>Date &amp; Time:</span>
                    <span>{receiptData.date} {receiptData.time}</span>
                  </div>
                  <div className="receipt-detail-row">
                    <span>Customer:</span>
                    <strong>{receiptData.customerName}</strong>
                  </div>
                  {receiptData.customerPhone && (
                    <div className="receipt-detail-row">
                      <span>Phone:</span>
                      <strong>{receiptData.customerPhone}</strong>
                    </div>
                  )}
                </div>
                <div className="receipt-divider-dash" />
              </div>

              <table className="receipt-items-table">
                <thead>
                  <tr>
                    <th align="left">Medication</th>
                    <th align="center">Qty</th>
                    <th align="right">Price</th>
                    <th align="right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {receiptData.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="receipt-item-name">{item.name}</td>
                      <td align="center">x{item.quantity}</td>
                      <td align="right">{item.price.toFixed(2)}</td>
                      <td align="right"><strong>{item.total.toFixed(2)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="receipt-divider-dash" />

              <div className="receipt-financial-totals">
                <div className="receipt-detail-row">
                  <span>Subtotal:</span>
                  <span>ETB {receiptData.subtotal.toFixed(2)}</span>
                </div>
                <div className="receipt-detail-row">
                  <span>Tax ({taxRatePercent}%):</span>
                  <span>ETB {receiptData.tax.toFixed(2)}</span>
                </div>
                <div className="receipt-grand-total-row">
                  <span>GRAND TOTAL:</span>
                  <span>ETB {receiptData.total.toFixed(2)}</span>
                </div>
              </div>

              <div className="receipt-divider-dash" />

              <div className="receipt-card-footer">
                <p className="footer-thanks">Thank you for visiting {receiptData.pharmacyName}!</p>
                <p className="footer-wish">Get well soon! 💊✨</p>
                <div className="receipt-barcode-visual">
                  ||| | ||||| || |||||| | ||| |||| | |||||
                </div>
              </div>
            </div>

            <div className="receipt-modal-actions-panel no-print">
              <button
                type="button"
                className="btn-receipt-action btn-print-card"
                onClick={handlePrintSlip}
              >
                <Printer size={17} />
                <span>Print Thermal Receipt</span>
              </button>

              <button
                type="button"
                className="btn-receipt-action btn-send-whatsapp"
                onClick={handleSendWhatsApp}
              >
                <span>Share WhatsApp</span>
              </button>

              <button
                type="button"
                className="btn-receipt-action btn-send-telegram"
                onClick={() => handleSendTelegram()}
              >
                <span>Share Telegram</span>
              </button>

              <button
                type="button"
                className="btn-receipt-action btn-close-flow"
                onClick={() => setShowReceiptModal(false)}
              >
                <span>New Sale / Done</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SellDrug;
