import { useEffect, useMemo, useState } from "react";
import { adminApi } from "../../api/adminApi";

const statuses = [
  "ALL",
  "AWAITING_PAYMENT",
  "PAID",
  "SHIPPING",
  "COMPLETED",
  "REFUNDED",
];

function statusColor(status) {
  if (status === "COMPLETED") return "success";
  if (status === "REFUNDED") return "danger";
  if (status === "PAID" || status === "SHIPPING") return "primary";
  return "warning";
}

function getErrorMessage(error) {
  const data = error.response?.data;

  return (
    data?.message ||
    data?.detail ||
    (typeof data === "string" ? data : "") ||
    error.message ||
    "Request failed."
  );
}

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadOrders() {
    setLoading(true);
    setError("");

    try {
      const response = await adminApi.getOrders();
      setOrders(response.data);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  const visibleOrders = useMemo(
    () => filter === "ALL"
      ? orders
      : orders.filter((order) => order.status === filter),
    [orders, filter]
  );

  async function runAction(orderId, action) {
    setBusyId(orderId);
    setError("");
    setSuccess("");

    try {
      if (action === "confirm-delivery") {
        await adminApi.confirmDelivery(orderId);
      } else if (action === "refund") {
        await adminApi.refundOrder(orderId);
      }

      setSuccess(`Order #${orderId} was updated.`);
      await loadOrders();
    } catch (requestError) {
      if (requestError.response?.status === 409) {
        await loadOrders();
        setError("This order was already updated. The latest status has been loaded.");
      } else {
        setError(getErrorMessage(requestError));
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1">Orders</h1>
          <p className="text-secondary mb-0">
            Review order status and escrow actions.
          </p>
        </div>

        <button
          className="btn btn-outline-primary"
          onClick={loadOrders}
          disabled={loading}
        >
          {loading ? "Refreshing…" : "Refresh orders"}
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card shadow-sm">
        <div className="card-body">
          <div className="d-flex flex-wrap gap-2 mb-3">
            {statuses.map((status) => (
              <button
                key={status}
                className={`btn btn-sm ${
                  filter === status ? "btn-primary" : "btn-outline-primary"
                }`}
                onClick={() => setFilter(status)}
              >
                {status.replaceAll("_", " ")}
              </button>
            ))}
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Product</th>
                  <th>Buyer</th>
                  <th>Seller</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading && orders.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="text-center py-5">
                      <span className="spinner-border spinner-border-sm me-2" />
                      Loading orders…
                    </td>
                  </tr>
                ) : visibleOrders.length ? (
                  visibleOrders.map((order) => (
                    <tr key={order.orderId}>
                      <td>#{order.orderId}</td>
                      <td>{order.productTitle}</td>
                      <td>{order.buyerName}</td>
                      <td>{order.sellerName}</td>
                      <td>{order.totalAmount}</td>
                      <td>
                        <span className={`badge text-bg-${statusColor(order.status)}`}>
                          {order.status}
                        </span>
                      </td>
                      <td>
                        {order.createdAt
                          ? new Date(order.createdAt).toLocaleDateString()
                          : "—"}
                      </td>
                      <td>
                        <div className="d-flex flex-wrap gap-1">
                          <button
                            className="btn btn-sm btn-outline-secondary"
                            onClick={() => setSelected(order)}
                          >
                            Details
                          </button>

                          

                          {["AWAITING_PAYMENT", "PAID", "SHIPPING"].includes(
                            order.status
                          ) && (
                            <button
                              className="btn btn-sm btn-outline-danger"
                              disabled={busyId === order.orderId}
                              onClick={() => runAction(order.orderId, "refund")}
                            >
                              Refund
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="8" className="text-center text-secondary py-5">
                      No orders found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {selected && (
        <div className="modal d-block modal-backdrop-custom" role="dialog" aria-modal="true">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h2 className="modal-title fs-5">Order #{selected.orderId}</h2>
                <button
                  className="btn-close"
                  onClick={() => setSelected(null)}
                  aria-label="Close"
                />
              </div>
              <div className="modal-body">
                <p><strong>Product:</strong> {selected.productTitle}</p>
                <p><strong>Buyer:</strong> {selected.buyerName}</p>
                <p><strong>Seller:</strong> {selected.sellerName}</p>
                <p><strong>Total:</strong> {selected.totalAmount}</p>
                <p><strong>Platform fee:</strong> {selected.platformFee}</p>
                <p className="mb-0"><strong>Status:</strong> {selected.status}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
