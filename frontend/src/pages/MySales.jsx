import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ordersApi } from "../api/ordersApi";
import BackLink from "../components/BackLink";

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

function formatPrice(value) {
  const amount = Number(value);

  if (Number.isNaN(amount)) return value ?? "—";

  return new Intl.NumberFormat("en-MM", {
    style: "currency",
    currency: "MMK",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function getStatusClass(status) {
  if (status === "COMPLETED") return "success";
  if (status === "REFUNDED") return "danger";
  if (status === "PAID" || status === "SHIPPING") return "primary";
  return "warning";
}

export default function MySales() {
  const isLoggedIn = Boolean(
    sessionStorage.getItem("email") && sessionStorage.getItem("password")
  );

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(isLoggedIn);
  const [busyOrderId, setBusyOrderId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadSales() {
    setLoading(true);
    setError("");

    try {
      const response = await ordersApi.getMySales();
      setOrders(response.data);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isLoggedIn) {
      loadSales();
    }
  }, [isLoggedIn]);

  async function shipOrder(orderId) {
    if (!window.confirm(`Mark order #${orderId} as shipped?`)) {
      return;
    }

    setBusyOrderId(orderId);
    setError("");
    setSuccess("");

    try {
      await ordersApi.shipOrder(orderId);
      setSuccess(`Order #${orderId} has been marked as shipped.`);
      await loadSales();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusyOrderId(null);
    }
  }

  return (
    <main className="min-vh-100 py-4 py-lg-5">
      <div className="container" style={{ maxWidth: 1080 }}>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
          <div>
            <BackLink to="/" label="Back to Home" className="btn btn-sm btn-outline-secondary mb-3" />
            <h1 className="h2 fw-bold mb-1">My Sales</h1>
            <p className="text-secondary mb-0">
              Track your orders and ship paid purchases.
            </p>
          </div>

          {isLoggedIn && (
            <button
              className="btn btn-outline-primary"
              onClick={loadSales}
              disabled={loading}
            >
              {loading ? "Refreshing…" : "Refresh sales"}
            </button>
          )}
        </div>

        {error && (
          <div className="alert alert-danger">
            {error}
            {error.toLowerCase().includes("approved seller") && (
              <div className="mt-2">
                Your seller account must be approved before you can view sales
                and ship orders.
              </div>
            )}
          </div>
        )}

        {success && <div className="alert alert-success">{success}</div>}

        {!isLoggedIn ? (
          <section className="card border-0 shadow-sm">
            <div className="card-body text-center p-5">
              <h2 className="h4">Sign in to view your sales</h2>
              <p className="text-secondary">
                Sign in with your approved seller account to manage orders.
              </p>
              <Link to="/login" className="btn btn-primary">Sign in</Link>
            </div>
          </section>
        ) : loading && orders.length === 0 ? (
          <div className="card border-0 shadow-sm">
            <div className="card-body text-center py-5">
              <span className="spinner-border text-primary" />
              <p className="text-secondary mt-3 mb-0">Loading your sales…</p>
            </div>
          </div>
        ) : orders.length === 0 ? (
          <section className="card border-0 shadow-sm">
            <div className="card-body text-center p-5">
              <h2 className="h4">No sales yet</h2>
              <p className="text-secondary mb-0">
                Orders for your products will appear here.
              </p>
            </div>
          </section>
        ) : (
          <div className="d-grid gap-3">
            {orders.map((order) => (
              <article className="card border-0 shadow-sm" key={order.orderId}>
                <div className="card-body p-4">
                  <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                    <div>
                      <div className="small text-secondary mb-1">
                        ORDER #{order.orderId}
                      </div>
                      <h2 className="h5 fw-semibold mb-1">
                        {order.productTitle}
                      </h2>
                      <div className="text-secondary">
                        Buyer: {order.buyerName || "—"}
                      </div>
                    </div>

                    <div className="text-md-end">
                      <div className="small text-secondary">Order total</div>
                      <div className="fs-5 fw-bold">
                        {formatPrice(order.totalAmount)}
                      </div>
                      <span
                        className={`badge text-bg-${getStatusClass(order.status)} mt-2`}
                      >
                        {order.status?.replaceAll("_", " ")}
                      </span>
                    </div>
                  </div>

                  <div className="small text-secondary mt-3">
                    Ordered: {formatDate(order.createdAt)}
                  </div>

                  {["PAID", "SHIPPING", "COMPLETED"].includes(order.status) &&
                    order.shippingAddress && (
                      <section className="border rounded-3 bg-light p-3 mt-4">
                        <h3 className="h6 mb-3">Delivery details</h3>

                        <dl className="row small mb-0">
                          <dt className="col-sm-3">Recipient</dt>
                          <dd className="col-sm-9">{order.recipientName}</dd>

                          <dt className="col-sm-3">Phone</dt>
                          <dd className="col-sm-9">
                            <a href={`tel:${order.recipientPhone}`}>
                              {order.recipientPhone}
                            </a>
                          </dd>

                          <dt className="col-sm-3">Address</dt>
                          <dd className="col-sm-9">
                            {order.shippingAddress}, {order.shippingTownship},{" "}
                            {order.shippingCity}
                          </dd>

                          {order.deliveryNote && (
                            <>
                              <dt className="col-sm-3">Delivery note</dt>
                              <dd className="col-sm-9">{order.deliveryNote}</dd>
                            </>
                          )}
                        </dl>
                      </section>
                    )}

                  {order.status === "PAID" && (
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 border rounded-3 bg-light p-3 mt-4">
                      <div>
                        <div className="fw-semibold">Ready to ship</div>
                        <div className="small text-secondary">
                          Mark this order as shipped after dispatching the item.
                        </div>
                      </div>
                      <button
                        className="btn btn-primary"
                        disabled={busyOrderId === order.orderId}
                        onClick={() => shipOrder(order.orderId)}
                      >
                        {busyOrderId === order.orderId
                          ? "Updating…"
                          : "Ship order"}
                      </button>
                    </div>
                  )}

                  {order.status === "SHIPPING" && (
                    <div className="alert alert-info mt-4 mb-0">
                      This order is marked as shipping. The buyer can confirm
                      delivery from My Purchases.
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
