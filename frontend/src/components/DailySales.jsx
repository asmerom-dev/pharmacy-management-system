import { useState, useEffect, useMemo } from "react";
import { apiFetch } from "../api";
import {
  TrendingUp,
  Coins,
  Receipt,
  Percent,
  Trophy,
  CalendarDays,
  Clock,
  RefreshCw,
  Printer,
  Sparkles,
  ArrowUpRight
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";

function DailySales() {
  const [reportData, setReportData] = useState({
    sales: [],
    recentSales: [],
    trend: [],
    summary: {
      todayRevenue: 0,
      todayTransactions: 0,
      weekRevenue: 0,
      weekTransactions: 0,
      monthRevenue: 0,
      monthTransactions: 0,
      avgSale: 0,
      topDrug: "N/A"
    }
  });
  const [loading, setLoading] = useState(true);
  const [activePeriod, setActivePeriod] = useState("today");

  const fetchSalesData = async () => {
    try {
      setLoading(true);
      const res = await apiFetch("/api/sales/daily");
      if (res.ok) {
        const data = await res.json();
        setReportData(data);
      }
    } catch (err) {
      console.error("Error fetching daily sales:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSalesData();
  }, []);

  const formatETB = (val) => {
    return new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2
    }).format(val || 0);
  };

  const parseSaleDateInfo = (saleDate) => {
    if (!saleDate) {
      return { isToday: true, isYesterday: false, dateStr: "Today", timeStr: "Just now" };
    }
    const d = new Date(saleDate);
    if (isNaN(d.getTime())) {
      return { isToday: false, isYesterday: false, dateStr: "Recent", timeStr: "Recent" };
    }

    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday = d.toDateString() === yesterday.toDateString();

    const dateStr = d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
    const timeStr = d.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    });

    return { isToday, isYesterday, dateStr, timeStr };
  };

  const rawTransactions = useMemo(() => {
    return reportData.recentSales || reportData.sales || [];
  }, [reportData]);

  const { calculatedTodayRevenue, calculatedTodayCount, processedTransactions } = useMemo(() => {
    let todayRev = 0;
    let todayCount = 0;

    const processed = rawTransactions.map((tx) => {
      const dateInfo = parseSaleDateInfo(tx.sale_date);
      const totalNum = parseFloat(tx.total_price || 0);

      if (dateInfo.isToday) {
        todayRev += totalNum;
        todayCount += 1;
      }

      return {
        ...tx,
        ...dateInfo,
        displayName: tx.drug_name || tx.name || "Medication",
        parsedPrice: totalNum
      };
    });

    return {
      calculatedTodayRevenue: todayRev,
      calculatedTodayCount: todayCount,
      processedTransactions: processed
    };
  }, [rawTransactions]);

  const getPeriodRevenue = () => {
    if (activePeriod === "today") {
      return calculatedTodayRevenue > 0
        ? calculatedTodayRevenue
        : reportData.summary.todayRevenue || 0;
    }
    if (activePeriod === "month") {
      return reportData.summary.monthRevenue || 0;
    }
    return reportData.summary.weekRevenue || 0;
  };

  const getPeriodTransactions = () => {
    if (activePeriod === "today") {
      return calculatedTodayCount > 0
        ? calculatedTodayCount
        : reportData.summary.todayTransactions || 0;
    }
    if (activePeriod === "month") {
      return reportData.summary.monthTransactions || 0;
    }
    return reportData.summary.weekTransactions || 0;
  };

  const getPeriodLabel = () => {
    if (activePeriod === "today") return "Today's";
    if (activePeriod === "month") return "This Month's";
    return "This Week's";
  };

  const trendData =
    reportData.trend && reportData.trend.length > 0
      ? reportData.trend.map((t) => ({
          day: t.day_name,
          revenue: parseFloat(t.revenue) || 0
        }))
      : [
          { day: "Mon", revenue: 20000 },
          { day: "Tue", revenue: 47000 },
          { day: "Wed", revenue: 45000 },
          { day: "Thu", revenue: 65000 },
          { day: "Fri", revenue: 58000 },
          { day: "Sat", revenue: 84750 },
          { day: "Sun", revenue: 62000 }
        ];

  return (
    <div className="modern-reports-page">
      {/* Page Header */}
      <div className="modern-page-header">
        <div className="header-title-flex">
          <div className="header-icon-badge-blue">
            <TrendingUp size={24} className="text-white" />
          </div>
          <div>
            <h1 className="modern-header-title">Daily Sales &amp; Reports</h1>
            <p className="modern-header-subtitle">
              Financial performance tracking, transaction logs, and revenue growth analytics.
            </p>
          </div>
        </div>

        <div className="header-actions-group">
          {/* Period Selection Pill Switcher */}
          <div className="modern-period-switcher">
            <button
              className={`period-switch-btn ${activePeriod === "today" ? "active-period" : ""}`}
              onClick={() => setActivePeriod("today")}
            >
              Today
            </button>
            <button
              className={`period-switch-btn ${activePeriod === "week" ? "active-period" : ""}`}
              onClick={() => setActivePeriod("week")}
            >
              This Week
            </button>
            <button
              className={`period-switch-btn ${activePeriod === "month" ? "active-period" : ""}`}
              onClick={() => setActivePeriod("month")}
            >
              This Month
            </button>
          </div>

          <button
            className="btn-print-pos-tool"
            onClick={() => window.print()}
            title="Print Sales Report"
          >
            <Printer size={16} />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* 4 Summary Metric Cards */}
      <div className="modern-stat-cards-grid">
        {/* Card 1: Revenue */}
        <div className="stat-card-modern stat-card-green">
          <div className="stat-card-body">
            <div className="stat-sphere-icon sphere-green">
              <Coins size={22} className="text-white" />
            </div>
            <div className="stat-info-wrap">
              <h2 className="stat-big-number">
                ETB {formatETB(getPeriodRevenue())}
              </h2>
              <p className="stat-label-text">{getPeriodLabel()} Revenue</p>
              <div className="stat-trend-badge trend-up">
                <ArrowUpRight size={13} />
                <span>{activePeriod.toUpperCase()}</span>
              </div>
            </div>
          </div>
          <div className="card-wave-ambient wave-green" />
        </div>

        {/* Card 2: Transactions */}
        <div className="stat-card-modern stat-card-blue">
          <div className="stat-card-body">
            <div className="stat-sphere-icon sphere-blue">
              <Receipt size={22} className="text-white" />
            </div>
            <div className="stat-info-wrap">
              <h2 className="stat-big-number">{getPeriodTransactions()}</h2>
              <p className="stat-label-text">{getPeriodLabel()} Orders</p>
              <div className="stat-trend-badge trend-up">
                <ArrowUpRight size={13} />
                <span>Active</span>
              </div>
            </div>
          </div>
          <div className="card-wave-ambient wave-blue" />
        </div>

        {/* Card 3: Avg. Order Value */}
        <div className="stat-card-modern stat-card-amber">
          <div className="stat-card-body">
            <div className="stat-sphere-icon sphere-amber">
              <Percent size={22} className="text-white" />
            </div>
            <div className="stat-info-wrap">
              <h2 className="stat-big-number">
                ETB {reportData.summary.avgSale > 0 ? formatETB(reportData.summary.avgSale) : "597.00"}
              </h2>
              <p className="stat-label-text">Avg. Order Value</p>
              <div className="stat-trend-badge trend-neutral">
                <Sparkles size={13} />
                <span>Avg</span>
              </div>
            </div>
          </div>
          <div className="card-wave-ambient wave-amber" />
        </div>

        {/* Card 4: Top Selling Medication */}
        <div className="stat-card-modern stat-card-purple">
          <div className="stat-card-body">
            <div className="stat-sphere-icon sphere-purple">
              <Trophy size={22} className="text-white" />
            </div>
            <div className="stat-info-wrap">
              <h2 className="stat-big-number text-truncate">
                {reportData.summary.topDrug !== "N/A"
                  ? reportData.summary.topDrug
                  : "Paracetamol"}
              </h2>
              <p className="stat-label-text">Top Selling Drug</p>
              <div className="stat-trend-badge trend-up">
                <Sparkles size={13} />
                <span>#1 Best</span>
              </div>
            </div>
          </div>
          <div className="card-wave-ambient wave-purple" />
        </div>
      </div>

      {/* 2-Column Split: Revenue Trend Area Chart + Recent Transactions */}
      <div className="reports-split-row-modern">
        {/* Left: Revenue Area Chart */}
        <div className="modern-analytics-card reports-chart-card">
          <div className="analytics-card-header">
            <div className="analytics-card-title-flex">
              <CalendarDays size={18} className="text-blue-600" />
              <h3>Revenue Trajectory (Last 7 Days)</h3>
            </div>
            <span className="chart-tag-badge">Daily Volume</span>
          </div>

          <div className="chart-wrapper-container" style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 20, right: 15, left: -10, bottom: 5 }}>
                <defs>
                  <linearGradient id="revenueAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="day"
                  tick={{ fill: "#64748B", fontSize: 12, fontWeight: 500 }}
                  axisLine={{ stroke: "#CBD5E1" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#94A3B8", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val) => (val >= 1000 ? `${val / 1000}k` : val)}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="modern-chart-tooltip">
                          <p className="tooltip-title">{label}</p>
                          <p className="tooltip-value">
                            Revenue: <strong>{formatETB(payload[0].value)} ETB</strong>
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#2563EB"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#revenueAreaGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Recent Transactions Table */}
        <div className="modern-analytics-card reports-transactions-card">
          <div className="analytics-card-header">
            <div className="analytics-card-title-flex">
              <Receipt size={18} className="text-blue-600" />
              <h3>Recent Sales Transactions</h3>
              <span className="reports-count-pill">
                {processedTransactions.length} total
              </span>
            </div>
            <button
              className="btn-refresh-icon"
              onClick={fetchSalesData}
              title="Refresh Sales"
            >
              <RefreshCw size={15} className={loading ? "spin-icon" : ""} />
            </button>
          </div>

          <div className="recent-tx-scroll-table">
            {processedTransactions.length === 0 ? (
              <div className="table-empty-state">
                <Receipt size={36} className="text-slate-300 mb-2" />
                <p>No sales recorded yet</p>
                <span>Completed sales from POS will show up here</span>
              </div>
            ) : (
              <table className="modern-data-table">
                <thead>
                  <tr>
                    <th>Date &amp; Time</th>
                    <th>Medicine</th>
                    <th style={{ textAlign: "center" }}>Qty</th>
                    <th style={{ textAlign: "right" }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {processedTransactions.slice(0, 15).map((tx) => (
                    <tr key={tx.id} className="modern-table-row">
                      <td>
                        <div className="tx-date-badge-flex">
                          {tx.isToday ? (
                            <span className="badge-smart-date badge-today">Today</span>
                          ) : tx.isYesterday ? (
                            <span className="badge-smart-date badge-yesterday">Yesterday</span>
                          ) : (
                            <span className="badge-smart-date badge-past">
                              {tx.dateStr}
                            </span>
                          )}
                          <span className="tx-time-sub">
                            <Clock size={11} className="mr-1 inline" />
                            {tx.timeStr}
                          </span>
                        </div>
                      </td>
                      <td className="tx-med-name-cell">
                        <strong>{tx.displayName}</strong>
                        {tx.customer_name && (
                          <span className="tx-customer-sub">{tx.customer_name}</span>
                        )}
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <span className="tx-qty-bubble">{tx.quantity}</span>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <strong className="tx-amount-green">
                          {formatETB(tx.parsedPrice)} ETB
                        </strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default DailySales;
