import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { adminApi } from "../../api/adminApi";

const orderStatuses = [
  "AWAITING_PAYMENT",
  "PAID",
  "SHIPPING",
  "COMPLETED",
  "REFUNDED",
];

function getErrorMessage(error) {
  return (
    error.response?.data?.message ||
    error.response?.data?.detail ||
    error.message ||
    "Could not load dashboard data."
  );
}

function formatNumber(value) {
  return Number(value ?? 0).toLocaleString();
}

function formatMoney(value) {
  return `MMK ${Number(value ?? 0).toLocaleString("en-MM", {
    maximumFractionDigits: 0,
  })}`;
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString();
}

function statusBadge(status) {
  const classes = {
    AWAITING_PAYMENT: "warning",
    PAID: "primary",
    SHIPPING: "info",
    COMPLETED: "success",
    REFUNDED: "danger",
  };

  return `text-bg-${classes[status] || "secondary"}`;
}

export default function AdminOverview() {
  const [summary, setSummary] = useState(null);
  const [orders, setOrders] = useState([]);
  const [paymentReviews, setPaymentReviews] = useState([]);
  const [sellerApplications, setSellerApplications] = useState([]);
  const [feeRevenue, setFeeRevenue] = useState(0);
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setErrors([]);

    const results = await Promise.allSettled([
      adminApi.getDashboardSummary(),
      adminApi.getOrders(),
      adminApi.getPaymentReview(),
      adminApi.getPendingSellerApplications(),
      adminApi.getFeeRevenue(),
    ]);

    const nextErrors = [];

    if (results[0].status === "fulfilled") {
      setSummary(results[0].value.data);
    } else {
      nextErrors.push(`Summary: ${getErrorMessage(results[0].reason)}`);
    }

    if (results[1].status === "fulfilled") {
      setOrders(Array.isArray(results[1].value.data) ? results[1].value.data : []);
    } else {
      nextErrors.push(`Orders: ${getErrorMessage(results[1].reason)}`);
    }

    if (results[2].status === "fulfilled") {
      setPaymentReviews(
        Array.isArray(results[2].value.data) ? results[2].value.data : []
      );
    } else {
      nextErrors.push(`Payment reviews: ${getErrorMessage(results[2].reason)}`);
    }

    if (results[3].status === "fulfilled") {
      setSellerApplications(
        Array.isArray(results[3].value.data) ? results[3].value.data : []
      );
    } else {
      nextErrors.push(
        `Seller applications: ${getErrorMessage(results[3].reason)}`
      );
    }

    if (results[4].status === "fulfilled") {
      setFeeRevenue(results[4].value.data ?? 0);
    } else {
      nextErrors.push(`Fee revenue: ${getErrorMessage(results[4].reason)}`);
    }

    setErrors(nextErrors);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const ordersByStatus = useMemo(() => {
    return orderStatuses.reduce((counts, status) => {
      counts[status] = orders.filter((order) => order.status === status).length;
      return counts;
    }, {});
  }, [orders]);

  const recentOrders = useMemo(() => {
    return [...orders]
      .sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
      )
      .slice(0, 6);
  }, [orders]);

  const stats = [
    {
      title: "Total users",
      value: summary ? formatNumber(summary.totalUsers) : "—",
      note: "Registered accounts",
      color: "primary",
    },
    {
      title: "Total products",
      value: summary ? formatNumber(summary.totalProducts) : "—",
      note: "Marketplace listings",
      color: "success",
    },
    {
      title: "Total orders",
      value: summary ? formatNumber(summary.totalOrders) : "—",
      note: "All marketplace orders",
      color: "info",
    },
    {
      title: "Platform fee revenue",
      value: formatMoney(feeRevenue),
      note: "Recorded marketplace fees",
      color: "warning",
    },
  ];

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1">Overview</h1>
          <p className="text-secondary mb-0">
            Marketplace operations at a glance
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline-primary"
          onClick={loadOverview}
          disabled={loading}
        >
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      {errors.length > 0 && (
        <div className="alert alert-warning">
          {errors.map((message) => (
            <div key={message}>{message}</div>
          ))}
        </div>
      )}

      <div className="row g-3 mb-4">
        {stats.map((stat) => (
          <div className="col-sm-6 col-xl-3" key={stat.title}>
            <div
              className={`card border-0 border-start border-4 border-${stat.color} shadow-sm h-100`}
            >
              <div className="card-body">
                <div className="small text-secondary">{stat.title}</div>
                <div className="fs-3 fw-semibold">
                  {loading && stat.value === "—" ? "…" : stat.value}
                </div>
                <div className="small text-secondary">{stat.note}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-3 mb-4">
        <div className="col-md-6 col-xl-4">
          <Link
            to="/admin/escrow"
            className="card h-100 shadow-sm text-decoration-none text-reset"
          >
            <div className="card-body d-flex justify-content-between align-items-center">
              <div>
                <div className="fw-semibold">Payment reviews</div>
                <div className="small text-secondary">
                  Payments waiting for admin review
                </div>
              </div>
              <span className="badge text-bg-warning fs-6">
                {formatNumber(paymentReviews.length)}
              </span>
            </div>
          </Link>
        </div>

        <div className="col-md-6 col-xl-4">
          <Link
            to="/admin/users"
            className="card h-100 shadow-sm text-decoration-none text-reset"
          >
            <div className="card-body d-flex justify-content-between align-items-center">
              <div>
                <div className="fw-semibold">Seller applications</div>
                <div className="small text-secondary">
                  Applications waiting for review
                </div>
              </div>
              <span className="badge text-bg-primary fs-6">
                {formatNumber(sellerApplications.length)}
              </span>
            </div>
          </Link>
        </div>

        <div className="col-md-6 col-xl-4">
          <Link
            to="/admin/orders"
            className="card h-100 shadow-sm text-decoration-none text-reset"
          >
            <div className="card-body d-flex justify-content-between align-items-center">
              <div>
                <div className="fw-semibold">Orders in progress</div>
                <div className="small text-secondary">
                  Awaiting payment, paid, or shipping
                </div>
              </div>
              <span className="badge text-bg-info fs-6">
                {formatNumber(
                  (ordersByStatus.AWAITING_PAYMENT || 0) +
                    (ordersByStatus.PAID || 0) +
                    (ordersByStatus.SHIPPING || 0)
                )}
              </span>
            </div>
          </Link>
        </div>
      </div>

      <div className="card shadow-sm mb-4">
        <div className="card-header bg-white d-flex justify-content-between align-items-center">
          <h2 className="h5 mb-0">Order status</h2>
          <Link to="/admin/orders" className="small text-decoration-none">
            Manage orders
          </Link>
        </div>

        <div className="card-body">
          <div className="row g-3">
            {orderStatuses.map((status) => (
              <div className="col-6 col-md" key={status}>
                <div className="border rounded p-3 h-100">
                  <span className={`badge ${statusBadge(status)}`}>
                    {status.replaceAll("_", " ")}
                  </span>
                  <div className="fs-4 fw-semibold mt-2">
                    {formatNumber(ordersByStatus[status] || 0)}
                  </div>
                  <div className="small text-secondary">orders</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card shadow-sm">
        <div className="card-header bg-white d-flex justify-content-between align-items-center">
          <h2 className="h5 mb-0">Recent orders</h2>
          <Link to="/admin/orders" className="small text-decoration-none">
            View all
          </Link>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Order</th>
                <th>Product</th>
                <th>Buyer</th>
                <th>Seller</th>
                <th>Total</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {loading && recentOrders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center text-secondary py-4">
                    Loading dashboard…
                  </td>
                </tr>
              ) : recentOrders.length > 0 ? (
                recentOrders.map((order) => (
                  <tr key={order.orderId}>
                    <td>#{order.orderId}</td>
                    <td>{order.productTitle || "—"}</td>
                    <td>{order.buyerName || "—"}</td>
                    <td>{order.sellerName || "—"}</td>
                    <td>{formatMoney(order.totalAmount)}</td>
                    <td>
                      <span className={`badge ${statusBadge(order.status)}`}>
                        {order.status?.replaceAll("_", " ") || "UNKNOWN"}
                      </span>
                    </td>
                    <td>{formatDate(order.createdAt)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="text-center text-secondary py-4">
                    No orders found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
