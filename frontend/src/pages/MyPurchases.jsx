import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ordersApi } from "../api/ordersApi";
import BackLink from "../components/BackLink";

const orderSteps = ["AWAITING_PAYMENT", "PAID", "SHIPPING", "COMPLETED"];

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
  if (status === "SHIPPING" || status === "PAID") return "primary";
  return "warning";
}

function OrderProgress({ status }) {
  if (status === "REFUNDED") {
    return (
      <div className="alert alert-danger py-2 mb-0">
        This order was refunded.
      </div>
    );
  }

  const activeIndex = orderSteps.indexOf(status);

  return (
    <div className="d-flex align-items-start mt-3">
      {orderSteps.map((step, index) => {
        const complete = activeIndex >= index;

        return (
          <div className="d-flex align-items-center flex-fill" key={step}>
            <div className="text-center">
              <div
                className={`rounded-circle d-grid place-items-center mx-auto ${
                  complete ? "bg-primary text-white" : "bg-light text-secondary border"
                }`}
                style={{ width: 28, height: 28, fontSize: 13 }}
              >
                {complete ? "✓" : index + 1}
              </div>
              <div className="small text-secondary mt-1">
                {step.replaceAll("_", " ")}
              </div>
            </div>

            {index < orderSteps.length - 1 && (
              <div
                className={`flex-grow-1 mx-2 mb-3 ${
                  activeIndex > index ? "bg-primary" : "bg-light border"
                }`}
                style={{ height: 3 }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function MyPurchases() {
  const isLoggedIn = Boolean(
    sessionStorage.getItem("email") && sessionStorage.getItem("password")
  );

  const [orders, setOrders] = useState([]);
  const [proofFiles, setProofFiles] = useState({});
  const [copiedOrderId, setCopiedOrderId] = useState(null);
  const [loading, setLoading] = useState(isLoggedIn);
  const [busyOrderId, setBusyOrderId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function copyPaymentNumber(orderId, accountNumber) {
  try {
    await navigator.clipboard.writeText(accountNumber);
    setCopiedOrderId(orderId);
    window.setTimeout(() => setCopiedOrderId(null), 1800);
  } catch {
    setError("Could not copy the account number. Please copy it manually.");
  }
}

  async function loadPurchases() {
    setLoading(true);
    setError("");

    try {
      const response = await ordersApi.getMyPurchases();
      setOrders(response.data);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isLoggedIn) {
      loadPurchases();
    }
  }, [isLoggedIn]);

    async function uploadPaymentProof(event, orderId) {
    event.preventDefault();

    const file = proofFiles[orderId];

    if (!file) {
      setError("Choose a JPG payment proof image first.");
      return;
    }

    if (file.type !== "image/jpeg" && !file.name.toLowerCase().endsWith(".jpg") &&
        !file.name.toLowerCase().endsWith(".jpeg")) {
      setError("Payment proof must be a JPG image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("The image must be 5 MB or smaller.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setError("");
    setLoading(true);

    try {
      await ordersApi.submitPaymentProof(orderId, formData);

      setProofFiles((current) => ({ ...current, [orderId]: null }));
      await loadPurchases();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Could not upload payment proof."
      );
    } finally {
      setLoading(false);
    }
  }

  async function confirmDelivery(orderId) {
    if (!window.confirm(`Confirm delivery for order #${orderId}?`)) {
      return;
    }

    setBusyOrderId(orderId);
    setError("");
    setSuccess("");

    try {
      await ordersApi.confirmDelivery(orderId);
      setSuccess(`Delivery confirmed for order #${orderId}.`);
      await loadPurchases();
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
            <h1 className="h2 fw-bold mb-1">My Purchases</h1>
            <p className="text-secondary mb-0">
              Follow your orders, submit payment proof, and confirm delivery.
            </p>
          </div>

          {isLoggedIn && (
            <button
              className="btn btn-outline-primary"
              onClick={loadPurchases}
              disabled={loading}
            >
              {loading ? "Refreshing…" : "Refresh orders"}
            </button>
          )}
        </div>

        {error && <div className="alert alert-danger">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {!isLoggedIn ? (
          <section className="card border-0 shadow-sm">
            <div className="card-body text-center p-5">
              <div className="display-6 mb-3">▤</div>
              <h2 className="h4">Sign in to see your purchases</h2>
              <p className="text-secondary">
                Your order history will appear here after you sign in.
              </p>
              <Link to="/login" className="btn btn-primary">
                Sign in
              </Link>
            </div>
          </section>
        ) : loading && orders.length === 0 ? (
          <div className="card border-0 shadow-sm">
            <div className="card-body text-center py-5">
              <span className="spinner-border text-primary" />
              <p className="text-secondary mt-3 mb-0">Loading your orders…</p>
            </div>
          </div>
        ) : orders.length === 0 ? (
          <section className="card border-0 shadow-sm">
            <div className="card-body text-center p-5">
              <div className="display-6 mb-3">🛍️</div>
              <h2 className="h4">No purchases yet</h2>
              <p className="text-secondary">
                Browse the marketplace and your orders will show up here.
              </p>
              <Link to="/" className="btn btn-primary">
                Browse products
              </Link>
            </div>
          </section>
        ) : (
          <div className="d-grid gap-4">
            {orders.map((order) => (
              <article
                className="card border-0 shadow-sm overflow-hidden"
                key={order.orderId}
              >
                <div className="card-body p-4">
                  <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                    <div>
                      <div className="small text-secondary mb-1">
                        ORDER #{order.orderId}
                      </div>
                      <h2 className="h4 fw-semibold mb-1">
                        {order.productTitle}
                      </h2>
                      <div className="text-secondary">
                        Seller: {order.sellerName || "—"}
                      </div>
                    </div>

                    <div className="text-start text-md-end">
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
                    Placed {formatDate(order.createdAt)}
                  </div>

                  <OrderProgress status={order.status} />

                  {order.status === "AWAITING_PAYMENT" && (
                  <>
                    <div className="card border-primary-subtle bg-white mt-4">
                      <div className="card-body">
                        <h3 className="h6 fw-bold">Transfer payment to this account</h3>
                        <p className="small text-secondary mb-3">
                          Transfer the order total to the account below, then upload your JPG
                          payment proof.
                        </p>

                        {order.paymentAccountNumber ? (
                          <>
                            <div className="row g-3">
                              <div className="col-sm-4">
                                <div className="small text-secondary">Payment method</div>
                                <div className="fw-semibold">
                                  {order.paymentMethodName || "Payment"}
                                </div>
                              </div>

                              <div className="col-sm-4">
                                <div className="small text-secondary">Account name</div>
                                <div className="fw-semibold">
                                  {order.paymentAccountName || "—"}
                                </div>
                              </div>

                              <div className="col-sm-4">
                                <div className="small text-secondary">Transfer number</div>
                                <div className="d-flex align-items-center gap-2">
                                  <span className="fw-bold fs-5">
                                    {order.paymentAccountNumber}
                                  </span>
                                  <button
                                    type="button"
                                    className="btn btn-outline-primary btn-sm"
                                    onClick={() =>
                                      copyPaymentNumber(order.orderId, order.paymentAccountNumber)
                                    }
                                  >
                                    {copiedOrderId === order.orderId ? "Copied" : "Copy"}
                                  </button>
                                </div>
                              </div>
                            </div>

                            <div className="border-top mt-3 pt-3 d-flex justify-content-between">
                              <span className="text-secondary">Amount to transfer</span>
                              <strong>{formatPrice(order.totalAmount)}</strong>
                            </div>
                          </>
                        ) : (
                          <div className="alert alert-warning mb-0">
                            Payment account details are not available for this order. Please
                            contact the marketplace admin before transferring money.
                          </div>
                        )}
                      </div>
                    </div>

                    {order.paymentProofSubmitted ? (
                      <div className="alert alert-info mt-3 mb-0">
                        <div className="fw-semibold">Payment proof submitted</div>
                        <div className="small">
                          Please wait while an admin reviews your payment.
                        </div>
                      </div>
                    ) : (
                      <div className="border rounded-3 bg-light p-3 p-md-4 mt-3">
                        <h3 className="h6 fw-semibold">Submit payment proof</h3>
                        <p className="small text-secondary">
                          Upload a JPG or JPEG image of your transfer receipt.
                        </p>

                        <form
                          className="row g-2 align-items-start"
                          onSubmit={(event) => uploadPaymentProof(event, order.orderId)}
                        >
                          <div className="col-md-9">
                            <input
                              className="form-control"
                              type="file"
                              accept=".jpg,.jpeg,image/jpeg"
                              required
                              onChange={(event) => {
                                const file = event.target.files?.[0] || null;
                                setProofFiles((current) => ({
                                  ...current,
                                  [order.orderId]: file,
                                }));
                              }}
                            />
                            <div className="form-text">JPG or JPEG only, up to 5 MB.</div>
                          </div>

                          <div className="col-md-3 d-grid">
                            <button
                              className="btn btn-primary"
                              type="submit"
                              disabled={busyOrderId === order.orderId}
                            >
                              {busyOrderId === order.orderId ? "Submitting…" : "Submit proof"}
                            </button>
                          </div>
                        </form>
                      </div>
                    )}
                  </>
                )}

                  {order.status === "SHIPPING" && (
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 border rounded-3 bg-light p-3 mt-4">
                      <div>
                        <div className="fw-semibold">Has your order arrived?</div>
                        <div className="small text-secondary">
                          Confirm delivery after you receive the item.
                        </div>
                      </div>
                      <button
                        className="btn btn-success"
                        onClick={() => confirmDelivery(order.orderId)}
                        disabled={busyOrderId === order.orderId}
                      >
                        {busyOrderId === order.orderId
                          ? "Updating…"
                          : "Confirm delivery"}
                      </button>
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
