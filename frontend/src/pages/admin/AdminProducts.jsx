import { useEffect, useMemo, useState } from "react";
import { adminApi } from "../../api/adminApi";

const filters = ["ALL", "PENDING", "APPROVED", "REJECTED"];

function badgeClass(value) {
  if (value === "APPROVED" || value === "AVAILABLE") return "success";
  if (value === "REJECTED" || value === "SOLD") return "danger";
  if (value === "PENDING" || value === "RESERVED") return "warning";
  return "secondary";
}

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [filter, setFilter] = useState("PENDING");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadProducts() {
    setLoading(true);
    setError("");

    try {
      const response = filter === "PENDING"
        ? await adminApi.getPendingProducts()
        : await adminApi.getAdminProducts();
      setProducts(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;

    async function fetchProducts() {
      try {
        const response = filter === "PENDING"
          ? await adminApi.getPendingProducts()
          : await adminApi.getAdminProducts();
        if (active) setProducts(response.data);
      } catch (requestError) {
        if (active) {
          setError(requestError.response?.data?.message || requestError.message);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchProducts();
    return () => {
      active = false;
    };
  }, [filter]);

  const visibleProducts = useMemo(() => products.filter((product) => {
    const matchesStatus = filter === "ALL" || product.approvalStatus === filter;
    const text = `${product.title || ""} ${product.sellerName || ""}`.toLowerCase();
    return matchesStatus && text.includes(search.toLowerCase());
  }), [products, filter, search]);

  async function moderate(productId, status) {
    setBusyId(productId);
    setError("");
    setSuccess("");

    try {
      await adminApi.moderateProduct(productId, status);
      setSuccess(`Product ${status.toLowerCase()}.`);
      await loadProducts();
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <div className="mb-4">
        <h1 className="h3 mb-1">Products</h1>
        <p className="text-secondary mb-0">Review and manage product listings</p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card shadow-sm">
        <div className="card-body">
          <div className="d-flex flex-wrap justify-content-between gap-3 mb-3">
            <div className="btn-group" role="group" aria-label="Product status filter">
              {filters.map((item) => (
                <button
                  key={item}
                  className={`btn ${filter === item ? "btn-primary" : "btn-outline-primary"}`}
                  onClick={() => setFilter(item)}
                >
                  {item}
                </button>
              ))}
            </div>
            <input
              className="form-control"
              style={{ maxWidth: 300 }}
              placeholder="Search product or seller"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead>
                <tr>
                  <th>Product</th><th>Title / Seller</th><th>Price</th>
                  <th>Condition</th><th>Approval</th><th>Sale</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="7" className="text-center py-5">
                    <span className="spinner-border spinner-border-sm me-2" />Loading products…
                  </td></tr>
                ) : visibleProducts.length ? visibleProducts.map((product) => (
                  <tr key={product.id}>
                    <td>
                      {product.imageUrls?.[0] ? (
                        <img src={product.imageUrls[0]} alt="" className="product-thumb" />
                      ) : <div className="product-thumb-placeholder">No image</div>}
                    </td>
                    <td>
                      <div className="fw-semibold">{product.title}</div>
                      <div className="small text-secondary">{product.sellerName || "Seller"}</div>
                    </td>
                    <td>{product.price}</td>
                    <td>{product.condition}</td>
                    <td><span className={`badge text-bg-${badgeClass(product.approvalStatus)}`}>{product.approvalStatus}</span></td>
                    <td><span className={`badge text-bg-${badgeClass(product.saleStatus)}`}>{product.saleStatus}</span></td>
                    <td>
                      <div className="d-flex flex-wrap gap-1">
                        <button className="btn btn-sm btn-outline-secondary" onClick={() => setSelected(product)}>
                          Details
                        </button>
                        {product.approvalStatus === "PENDING" && (
                          <>
                            <button className="btn btn-sm btn-success" disabled={busyId === product.id} onClick={() => moderate(product.id, "APPROVED")}>
                              Approve
                            </button>
                            <button className="btn btn-sm btn-outline-danger" disabled={busyId === product.id} onClick={() => moderate(product.id, "REJECTED")}>
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan="7" className="text-center text-secondary py-5">No products found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {selected && (
        <div className="modal d-block modal-backdrop-custom" role="dialog" aria-modal="true">
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h2 className="modal-title fs-5">{selected.title}</h2>
                <button className="btn-close" aria-label="Close" onClick={() => setSelected(null)} />
              </div>
              <div className="modal-body">
                <p>{selected.description || "No description provided."}</p>
                <dl className="row mb-0">
                  <dt className="col-sm-3">Seller</dt><dd className="col-sm-9">{selected.sellerName}</dd>
                  <dt className="col-sm-3">Seller email</dt><dd className="col-sm-9">{selected.sellerEmail}</dd>
                  <dt className="col-sm-3">Category</dt><dd className="col-sm-9">{selected.categoryName}</dd>
                  <dt className="col-sm-3">Quantity</dt><dd className="col-sm-9">{selected.quantity}</dd>
                </dl>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setSelected(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
