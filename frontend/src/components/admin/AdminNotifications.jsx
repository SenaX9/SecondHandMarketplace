import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { adminApi } from "../../api/adminApi";

function getErrorMessage(error) {
  if (error.response?.status === 401) {
    return "Please sign in again as an admin.";
  }
  if (error.response?.status === 403) {
    return "Your account cannot view admin products.";
  }

  return (
    error.response?.data?.message ||
    error.response?.data?.detail ||
    error.message ||
    "Could not check for new product posts."
  );
}

export default function AdminNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const newestProductId = useRef(0);
  const initialized = useRef(false);

  const loadNewProducts = useCallback(async () => {
    try {
      const response = await adminApi.getAdminProducts();
      const products = Array.isArray(response.data) ? response.data : [];
      const sortedProducts = [...products].sort(
        (a, b) => Number(b.id) - Number(a.id)
      );
      const newestId = Number(sortedProducts[0]?.id || 0);
      const email = sessionStorage.getItem("email") || "admin";
      const storageKey = `adminLastSeenProductId:${email}`;

      if (!initialized.current) {
        const storedValue = sessionStorage.getItem(storageKey);

        if (storedValue !== null) {
          const lastSeenId = Number(storedValue);
          const unseen = sortedProducts.filter(
            (product) => Number(product.id) > lastSeenId
          );

          setNotifications(unseen.slice(0, 10));
          setUnreadCount(unseen.length);
          newestProductId.current = Math.max(lastSeenId, newestId);
        } else {
          newestProductId.current = newestId;
          sessionStorage.setItem(storageKey, String(newestId));
        }

        initialized.current = true;
      } else if (newestId > newestProductId.current) {
        const newProducts = sortedProducts.filter(
          (product) => Number(product.id) > newestProductId.current
        );

        setNotifications((current) => {
          const knownIds = new Set(current.map((product) => product.id));
          return [
            ...newProducts.filter((product) => !knownIds.has(product.id)),
            ...current,
          ].slice(0, 10);
        });

        setUnreadCount((current) => current + newProducts.length);
        newestProductId.current = newestId;
      }

      setError("");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }, []);

  useEffect(() => {
    loadNewProducts();

    const intervalId = window.setInterval(loadNewProducts, 30000);
    return () => window.clearInterval(intervalId);
  }, [loadNewProducts]);

  function toggleNotifications() {
    const willOpen = !open;
    setOpen(willOpen);

    if (willOpen) {
      const email = sessionStorage.getItem("email") || "admin";
      sessionStorage.setItem(
        `adminLastSeenProductId:${email}`,
        String(newestProductId.current)
      );
      setUnreadCount(0);
    }
  }

  return (
    <div className="position-relative">
      <button
        type="button"
        className="btn btn-light border rounded-circle position-relative d-inline-flex align-items-center justify-content-center"
        style={{ width: 40, height: 40 }}
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} new` : ""}`}
        aria-expanded={open}
        onClick={toggleNotifications}
      >
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>

        {unreadCount > 0 && (
          <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill text-bg-danger">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <section
          className="position-absolute end-0 mt-2 bg-white border rounded-3 shadow"
          aria-label="New product notifications"
          style={{
            zIndex: 1080,
            width: "min(310px, calc(100vw - 24px))",
            maxHeight: 350,
            overflowY: "auto",
          }}
        >
          <div className="d-flex justify-content-between align-items-center border-bottom px-3 py-2">
            <h2 className="h6 mb-0">New product posts</h2>
            <button
              type="button"
              className="btn-close"
              aria-label="Close notifications"
              onClick={() => setOpen(false)}
            />
          </div>

          {error && (
            <div className="alert alert-danger m-2 py-2 small">{error}</div>
          )}

          {!error && notifications.length === 0 && (
            <p className="small text-secondary text-center px-3 py-4 mb-0">
              No new product posts.
            </p>
          )}

          <div className="p-2">
            {notifications.map((product) => (
              <article className="border rounded-2 p-2 mb-2" key={product.id}>
                <div className="small fw-semibold">{product.title}</div>
                <div className="small text-secondary">
                  Posted by {product.sellerName || "Marketplace seller"}
                </div>
                <Link
                  className="small text-decoration-none"
                  to={`/products/${product.id}`}
                  onClick={() => setOpen(false)}
                >
                  View listing
                </Link>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
