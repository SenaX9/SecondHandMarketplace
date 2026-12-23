import { useEffect, useState } from "react";
import { Link } from "react-router";
import { adminApi } from "../../api/adminApi";

function getErrorMessage(error) {
  const data = error.response?.data;
  return (
    data?.message ||
    (typeof data === "string" ? data : error.message) ||
    "Request failed."
  );
}

function formatAmount(value) {
  const amount = Number(value);

  if (Number.isNaN(amount)) {
    return value ?? "—";
  }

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

export default function AdminEscrow() {
  const [reviewOrders, setReviewOrders] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [feeRevenue, setFeeRevenue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyOrderId, setBusyOrderId] = useState(null);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [selectedProof, setSelectedProof] = useState(null);
  const [proofImageFailed, setProofImageFailed] = useState(false);
  const [proofImageUrl, setProofImageUrl] = useState("");
  const [proofLoading, setProofLoading] = useState(false);
  const [pendingPayouts, setPendingPayouts] = useState([]);
  const [busyPayoutId, setBusyPayoutId] = useState(null);

  async function loadData() {
    setLoading(true);
    setError("");

    const results = await Promise.allSettled([
      adminApi.getPaymentReview(),
      adminApi.getFeeRevenue(),
      adminApi.getAdminTransactions(),
      adminApi.getPendingPayouts(),
    ]);

    const failures = [];

    if (results[0].status === "fulfilled") {
      setReviewOrders(results[0].value.data);
    } else {
      failures.push(`Payment review: ${getErrorMessage(results[0].reason)}`);
    }

    if (results[1].status === "fulfilled") {
      setFeeRevenue(results[1].value.data);
    } else {
      failures.push(`Fee revenue: ${getErrorMessage(results[1].reason)}`);
    }

    if (results[2].status === "fulfilled") {
      setTransactions(results[2].value.data);
    } else {
      failures.push(`Transaction history: ${getErrorMessage(results[2].reason)}`);
    }

    if (results[3].status === "fulfilled") {
       setPendingPayouts(results[3].value.data);
    } else {
      failures.push(`Seller payouts: ${getErrorMessage(results[3].reason)}`);
    }

    setError(failures.join(" "));
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function runOrderAction(orderId, action) {
    const actionLabels = {
      "verify-payment": "verify payment for",
      "confirm-delivery": "confirm delivery for",
      refund: "refund",
    };

    if (
      !window.confirm(
        `Are you sure you want to ${actionLabels[action]} order #${orderId}?`
      )
    ) {
      return;
    }

    setBusyOrderId(orderId);
    setError("");
    setActionMessage("");

    try {
      if (action === "verify-payment") {
        await adminApi.verifyPayment(orderId);
      } else if (action === "confirm-delivery") {
        await adminApi.confirmDelivery(orderId);
      } else {
        await adminApi.refundOrder(orderId);
      }

      setActionMessage(`Order #${orderId} was updated.`);
      await loadData();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusyOrderId(null);
    }
  }

    async function markPayoutAsPaid(payout) {
  const confirmed = window.confirm(
    `Have you already transferred ${formatAmount(payout.payoutAmount)} to ${payout.sellerName}?`
  );

  if (!confirmed) return;

  setBusyPayoutId(payout.transactionId);
  setError("");
  setActionMessage("");

  try {
    await adminApi.markPayoutPaid(payout.transactionId);
    setActionMessage(`Payout for order #${payout.orderId} was marked paid.`);
    await loadData();
  } catch (requestError) {
    setError(getErrorMessage(requestError));
  } finally {
    setBusyPayoutId(null);
  }
}


  function openPaymentProof(order) {
  setProofImageFailed(false);
  setSelectedProof(order);
}

useEffect(() => {
  if (!selectedProof) {
    setProofImageUrl("");
    return;
  }

  let active = true;
  let imageUrl = "";

  async function loadProofImage() {
    setProofLoading(true);
    setProofImageFailed(false);

    try {
      const response = await adminApi.getPaymentProof(selectedProof.orderId);
      imageUrl = URL.createObjectURL(response.data);

      if (active) {
        setProofImageUrl(imageUrl);
      }
    } catch {
      if (active) {
        setProofImageFailed(true);
      }
    } finally {
      if (active) {
        setProofLoading(false);
      }
    }
  }

  loadProofImage();

  return () => {
    active = false;
    if (imageUrl) URL.revokeObjectURL(imageUrl);
  };
}, [selectedProof]);

  function closePaymentProof() {
    setSelectedProof(null);
    setProofImageFailed(false);
  }

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1">Escrow &amp; Transactions</h1>
          <p className="text-secondary mb-0">
            Review payment proofs and track marketplace fees.
          </p>
        </div>

        <button
          className="btn btn-outline-primary"
          onClick={loadData}
          disabled={loading}
        >
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}
      {actionMessage && (
        <div className="alert alert-success" role="alert">
          {actionMessage}
        </div>
      )}

      <section className="card shadow-sm mb-4">
        <div className="card-body d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div>
            <h2 className="h6 text-secondary mb-1">Admin Fee Revenue</h2>
            <div className="fs-3 fw-semibold">
              {feeRevenue === null
                ? loading
                  ? "Loading…"
                  : "—"
                : formatAmount(feeRevenue)}
            </div>
          </div>
          <span className="badge text-bg-primary">All recorded fees</span>
        </div>
      </section>

      <section className="card shadow-sm mb-4">
        <div className="card-header bg-white d-flex justify-content-between align-items-center">
          <h2 className="h5 mb-0">Payment Review Queue</h2>
          <span className="badge text-bg-warning">
            {reviewOrders.length} awaiting review
          </span>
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
                <th>Platform fee</th>
                <th>Status</th>
                <th>Payment proof</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading && reviewOrders.length === 0 ? (
                <tr>
                  <td colSpan="9" className="text-center py-5">
                    <span className="spinner-border spinner-border-sm me-2" />
                    Loading payment reviews…
                  </td>
                </tr>
              ) : reviewOrders.length > 0 ? (
                reviewOrders.map((order) => (
                  <tr key={order.orderId}>
                    <td>#{order.orderId}</td>
                    <td>{order.productTitle || "—"}</td>
                    <td>{order.buyerName || "—"}</td>
                    <td>{order.sellerName || "—"}</td>
                    <td>{formatAmount(order.totalAmount)}</td>
                    <td>{formatAmount(order.platformFee)}</td>
                    <td>
                      <span className="badge text-bg-warning">
                        {order.status || "—"}
                      </span>
                    </td>
                    <td>
                      {order.paymentProofUrl ? (
                        <button
                          className="btn btn-sm btn-outline-primary"
                          type="button"
                          onClick={() => openPaymentProof(order)}
                        >
                          View proof
                        </button>
                      ) : (
                        <span className="text-secondary">Not submitted</span>
                      )}
                    </td>
                    <td>
                      <div className="d-flex flex-wrap gap-1">
                        <button
                          className="btn btn-sm btn-success"
                          disabled={busyOrderId === order.orderId}
                          onClick={() =>
                            runOrderAction(order.orderId, "verify-payment")
                          }
                        >
                          {busyOrderId === order.orderId
                            ? "Working…"
                            : "Verify payment"}
                        </button>
                        <button
                          className="btn btn-sm btn-primary"
                          disabled={busyOrderId === order.orderId}
                          onClick={() =>
                            runOrderAction(order.orderId, "confirm-delivery")
                          }
                        >
                          Confirm delivery
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          disabled={busyOrderId === order.orderId}
                          onClick={() =>
                            runOrderAction(order.orderId, "refund")
                          }
                        >
                          Refund
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="9" className="text-center text-secondary py-5">
                    No payments are waiting for review.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <section className="card shadow-sm mb-4">
        <div className="card-header bg-white d-flex justify-content-between align-items-center">
          <h2 className="h5 mb-0">Seller Payout Queue</h2>
          <span className="badge text-bg-warning">
            {pendingPayouts.length} pending
          </span>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Order</th>
                <th>Seller</th>
                <th>Send via</th>
                <th>Account name</th>
                <th>Account number</th>
                <th>Payout amount</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading && pendingPayouts.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-4">
                    Loading payouts…
                  </td>
                </tr>
              ) : pendingPayouts.length > 0 ? (
                pendingPayouts.map((payout) => (
                  <tr key={payout.transactionId}>
                    <td>
                      #{payout.orderId}
                      <div className="small text-secondary">
                        {payout.productTitle}
                      </div>
                    </td>
                    <td>{payout.sellerName}</td>
                    <td>{payout.payoutMethod || "—"}</td>
                    <td>{payout.payoutAccountName || "—"}</td>
                    <td>{payout.payoutAccountNumber || "—"}</td>
                    <td className="fw-semibold">
                      {formatAmount(payout.payoutAmount)}
                    </td>
                    <td>
                      <button
                        className="btn btn-sm btn-success"
                        disabled={busyPayoutId === payout.transactionId}
                        onClick={() => markPayoutAsPaid(payout)}
                      >
                        {busyPayoutId === payout.transactionId
                          ? "Saving…"
                          : "Mark paid"}
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="text-center text-secondary py-4">
                    No seller payouts are pending.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <section className="card shadow-sm">
        <div className="card-header bg-white">
          <h2 className="h5 mb-0">Transaction History</h2>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Transaction</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Date</th>
              </tr>
            </thead>

            <tbody>
              {loading && transactions.length === 0 ? (
                <tr>
                  <td colSpan="4" className="text-center py-4">
                    Loading transactions…
                  </td>
                </tr>
              ) : transactions.length > 0 ? (
                transactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td>#{transaction.id}</td>
                    <td>
                      <span className="badge text-bg-light border">
                        {transaction.type}
                      </span>
                    </td>
                    <td>{formatAmount(transaction.amount)}</td>
                    <td>{formatDate(transaction.createdAt)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="text-center text-secondary py-4">
                    No transactions found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-3">
        <Link to="/admin/orders" className="text-decoration-none">
          View all orders
        </Link>
      </div>

      {selectedProof && (
        <>
          <div className="modal-backdrop fade show" onClick={closePaymentProof} />
          <div
            className="modal fade show d-block"
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-proof-title"
          >
            <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
              <div className="modal-content">
                <div className="modal-header">
                  <div>
                    <h2 className="modal-title fs-5" id="payment-proof-title">
                      Payment proof · Order #{selectedProof.orderId}
                    </h2>
                    <div className="small text-secondary">
                      {selectedProof.productTitle}
                    </div>
                  </div>
                  <button
                    className="btn-close"
                    type="button"
                    aria-label="Close"
                    onClick={closePaymentProof}
                  />
                </div>

                <div className="modal-body text-center">
                  {proofLoading ? (
                    <div className="py-5">
                      <span className="spinner-border text-primary" />
                      <p className="text-secondary mt-3 mb-0">Loading payment proof…</p>
                    </div>
                  ) : proofImageUrl && !proofImageFailed ? (
                    <img
                      src={proofImageUrl}
                      alt={`Payment proof for order ${selectedProof.orderId}`}
                      className="img-fluid rounded border"
                      style={{ maxHeight: "70vh", objectFit: "contain" }}
                    />
                  ) : (
                    <div className="alert alert-danger mb-0">
                      Could not load this payment proof. It may be an older proof link rather
                      than an uploaded JPG image.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
