import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { transactionsApi } from "../api/transactionsApi";
import BackLink from "../components/BackLink";
import marketplaceLogo from "../assets/logo.png";

function formatAmount(value) {
  const amount = Number(value);

  if (Number.isNaN(amount)) return value ?? "—";

  return new Intl.NumberFormat("en-MM", {
    style: "currency",
    currency: "MMK",
    maximumFractionDigits: 0,
  }).format(amount);
}

function typeBadgeClass(type) {
  const normalized = String(type || "").toUpperCase();
  if (normalized === "PURCHASE") return "text-bg-primary";
  if (normalized === "PAYOUT") return "text-bg-success";
  if (normalized === "REFUND") return "text-bg-danger";
  return "text-bg-secondary";
}

export default function MyTransactions() {
  const [transactions, setTransactions] = useState([]);
  const [filterType, setFilterType] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadTransactions() {
      try {
        const response = await transactionsApi.getMyTransactions();
        setTransactions(Array.isArray(response.data) ? response.data : []);
      } catch (requestError) {
        setError(
          requestError.response?.data?.message ||
            requestError.message ||
            "Could not load transactions."
        );
      } finally {
        setLoading(false);
      }
    }

    loadTransactions();
  }, []);

  const filteredTransactions = useMemo(() => {
    if (filterType === "ALL") return transactions;
    return transactions.filter(
      (item) => String(item.type || "").toUpperCase() === filterType
    );
  }, [transactions, filterType]);

  const totalVolume = useMemo(
    () =>
      filteredTransactions.reduce((sum, item) => {
        const num = Number(item.amount);
        return Number.isNaN(num) ? sum : sum + num;
      }, 0),
    [filteredTransactions]
  );

  const filterTypes = ["ALL", "PURCHASE", "PAYOUT", "REFUND"];

  return (
    <div className="min-vh-100 bg-light">
      <nav className="navbar bg-white border-bottom sticky-top">
        <div className="container d-flex justify-content-between align-items-center">
          <div className="d-flex align-items-center gap-3">
            <BackLink to="/" label="Back to Home" className="btn btn-outline-secondary btn-sm" />
            <Link className="navbar-brand mb-0 marketplace-brand" to="/" aria-label="Secondhand Marketplace home">
              <img src={marketplaceLogo} alt="Secondhand Marketplace" className="marketplace-logo" />
            </Link>
          </div>

          <Link className="btn btn-outline-primary btn-sm" to="/my-purchases">
            My purchases
          </Link>
        </div>
      </nav>

      <main className="container py-4 py-lg-5">
        <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-4">
          <div>
            <h1 className="h3 fw-bold mb-1">My Transactions</h1>
            <p className="text-secondary mb-0">
              Track your purchases, escrow payouts, and refunds.
            </p>
          </div>

          <div className="d-flex flex-wrap gap-2">
            {filterTypes.map((type) => (
              <button
                key={type}
                type="button"
                className={`btn btn-sm ${
                  filterType === type ? "btn-primary" : "btn-outline-primary"
                }`}
                onClick={() => setFilterType(type)}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        <div className="row g-3 mb-4">
          <div className="col-sm-6 col-md-4">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body">
                <div className="small text-secondary mb-1">
                  {filterType === "ALL" ? "Total Transactions" : `${filterType} Count`}
                </div>
                <div className="h4 fw-bold mb-0">{filteredTransactions.length}</div>
              </div>
            </div>
          </div>

          <div className="col-sm-6 col-md-8">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body">
                <div className="small text-secondary mb-1">
                  {filterType === "ALL" ? "Total Amount" : `${filterType} Total`}
                </div>
                <div className="h4 fw-bold text-primary mb-0">
                  {formatAmount(totalVolume)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger shadow-sm" role="alert">
            {error}
          </div>
        )}

        <div className="card border-0 shadow-sm">
          <div className="card-body p-0">
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="ps-4">Transaction</th>
                    <th>Type</th>
                    <th>Amount</th>
                    <th className="pe-4 text-end">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="4" className="text-center py-5">
                        <span className="spinner-border spinner-border-sm me-2" />
                        Loading transactions…
                      </td>
                    </tr>
                  ) : filteredTransactions.length ? (
                    filteredTransactions.map((transaction) => (
                      <tr key={transaction.id}>
                        <td className="ps-4 fw-semibold">#{transaction.id}</td>
                        <td>
                          <span className={`badge ${typeBadgeClass(transaction.type)}`}>
                            {transaction.type}
                          </span>
                        </td>
                        <td className="fw-semibold">
                          {formatAmount(transaction.amount)}
                        </td>
                        <td className="pe-4 text-end text-secondary">
                          {transaction.createdAt
                            ? new Date(transaction.createdAt).toLocaleString()
                            : "—"}
                        </td>
                      </tr>
                    ))
                  ) : !error ? (
                    <tr>
                      <td colSpan="4" className="text-center text-secondary py-5">
                        No transactions found.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
