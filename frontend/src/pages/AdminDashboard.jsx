import { useEffect, useState } from "react";
import { adminApi } from "../api/adminApi";

function getErrorMessage(error) {
  return (
    error.response?.data?.message ||
    error.response?.data ||
    error.message ||
    "Something went wrong."
  );
}

function formatAmount(amount) {
  const value = Number(amount);

  if (Number.isNaN(value)) {
    return amount ?? "—";
  }

  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
  }).format(value);
}

function formatDate(date) {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return date;
  }

  return parsedDate.toLocaleString();
}

function OrderTable({ orders, onAction, busyOrderId }) {
  if (orders.length === 0) {
    return <p className="text-secondary mb-0">No orders to display.</p>;
  }

  return (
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
            <th>Created</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.orderId}>
              <td>#{order.orderId}</td>
              <td>{order.productTitle || "—"}</td>
              <td>{order.buyerName || "—"}</td>
              <td>{order.sellerName || "—"}</td>
              <td>{formatAmount(order.totalAmount)}</td>
              <td>
                <span className="badge text-bg-light border">
                  {order.status || "Unknown"}
                </span>
              </td>
              <td>{formatDate(order.createdAt)}</td>
              <td>
                <div className="d-flex flex-wrap gap-2">
                  {onAction && (
                    <>
                      <button
                        className="btn btn-sm btn-success"
                        onClick={() => onAction(order.orderId, "verify-payment")}
                        disabled={busyOrderId === order.orderId}
                      >
                        Verify payment
                      </button>
                      <button
                        className="btn btn-sm btn-primary"
                        onClick={() => onAction(order.orderId, "confirm-delivery")}
                        disabled={busyOrderId === order.orderId}
                      >
                        Confirm delivery
                      </button>
                      <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => onAction(order.orderId, "refund")}
                        disabled={busyOrderId === order.orderId}
                      >
                        Refund
                      </button>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminDashboard({ onSignOut }) {
  const [reviewQueue, setReviewQueue] = useState([]);
  const [orders, setOrders] = useState([]);
  const [feeRevenue, setFeeRevenue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyOrderId, setBusyOrderId] = useState(null);

  async function loadDashboard() {
    setLoading(true);
    setError("");

    const results = await Promise.allSettled([
      adminApi.getAdminPaymentReview(),
      adminApi.getOrders(),
      adminApi.getAdminFeeRevenue(),
    ]);

    const failures = [];

    if (results[0].status === "fulfilled") {
      setReviewQueue(results[0].value.data);
    } else {
      failures.push(`Payment review: ${getErrorMessage(results[0].reason)}`);
    }

    if (results[1].status === "fulfilled") {
      setOrders(results[1].value.data);
    } else {
      failures.push(`All orders: ${getErrorMessage(results[1].reason)}`);
    }

    if (results[2].status === "fulfilled") {
      setFeeRevenue(results[2].value.data);
    } else {
      failures.push(`Fee revenue: ${getErrorMessage(results[2].reason)}`);
    }

    if (failures.length > 0) {
      setError(failures.join(" "));
    }

    setLoading(false);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDashboard();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function handleOrderAction(orderId, action) {
    setBusyOrderId(orderId);
    setActionError("");

    try {
      await adminApi.applyOrderAction(orderId, action);
      await loadDashboard();
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
    } finally {
      setBusyOrderId(null);
    }
  }

  return (
    <main className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1">Admin Dashboard</h1>
          <p className="text-secondary mb-0">
            Review payments and manage marketplace orders.
          </p>
        </div>
        <button
          className="btn btn-outline-primary"
          onClick={loadDashboard}
          disabled={loading}
        >
          {loading ? "Refreshing…" : "Refresh"}
        </button>
        <button className="btn btn-outline-secondary" onClick={onSignOut}>Sign out</button>
      </div>

      {error && (
        <div className="alert alert-warning" role="alert">
          {error}
        </div>
      )}

      {actionError && (
        <div className="alert alert-danger" role="alert">
          {actionError}
        </div>
      )}

      <section className="card shadow-sm mb-4">
        <div className="card-body">
          <h2 className="h5 mb-2">Admin Fee Revenue</h2>
          {loading && feeRevenue === null ? (
            <div className="text-secondary">Loading revenue…</div>
          ) : (
            <div className="fs-3 fw-semibold">
              {feeRevenue === null ? "—" : formatAmount(feeRevenue)}
            </div>
          )}
        </div>
      </section>

      <section className="card shadow-sm mb-4">
        <div className="card-header bg-white py-3">
          <h2 className="h5 mb-0">Payment Review Queue</h2>
        </div>
        <div className="card-body">
          {loading && reviewQueue.length === 0 ? (
            <p className="text-secondary mb-0">Loading payment reviews…</p>
          ) : (
            <OrderTable
              orders={reviewQueue}
              onAction={handleOrderAction}
              busyOrderId={busyOrderId}
            />
          )}
        </div>
      </section>

      <section className="card shadow-sm">
        <div className="card-header bg-white py-3">
          <h2 className="h5 mb-0">All Orders</h2>
        </div>
        <div className="card-body">
          {loading && orders.length === 0 ? (
            <p className="text-secondary mb-0">Loading orders…</p>
          ) : (
            <OrderTable orders={orders} />
          )}
        </div>
      </section>
    </main>
  );
}
