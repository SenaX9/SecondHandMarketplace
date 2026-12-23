import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { catalogApi } from "../api/catalogApi";
import { ordersApi } from "../api/ordersApi";
import { profileApi } from "../api/profileApi";
import BackLink from "../components/BackLink";
import LocationFields from "../components/LocationFields";

function formatPrice(value) {
  const amount = Number(value);

  if (Number.isNaN(amount)) return value ?? "—";

  return new Intl.NumberFormat("en-MM", {
    style: "currency",
    currency: "MMK",
    maximumFractionDigits: 0,
  }).format(amount);
}

function getFirstMedia(product) {
  if (product.imageUrls?.[0]) {
    return { type: "image", url: product.imageUrls[0] };
  }

  if (product.videoUrls?.[0]) {
    return { type: "video", url: product.videoUrls[0] };
  }

  return { type: "image", url: "" };
}

function getErrorMessage(error) {
  const data = error?.response?.data;

  return (
    data?.message ||
    data?.detail ||
    (typeof data === "string" ? data : "") ||
    error?.message ||
    "Request failed."
  );
}

export default function ProductDetail() {
  const { productId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [paymentMethodId, setPaymentMethodId] = useState("");
  const [loading, setLoading] = useState(true);
  const [ordering, setOrdering] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [shippingForm, setShippingForm] = useState({
    recipientName: "",
    recipientPhone: "",
    shippingCity: "",
    shippingTownship: "",
    shippingAddress: "",
    deliveryNote: "",
  });
  const [selectedMedia, setSelectedMedia] = useState({
    type: "image",
    url: "",
  });
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const videoPlayerRef = useRef(null);

  useEffect(() => {
    if (!sessionStorage.getItem("email")) return undefined;

    let active = true;
    profileApi
      .getProfile()
      .then(({ data }) => {
        if (!active) return;
        setShippingForm((current) => ({
          ...current,
          recipientName: current.recipientName || data.name || "",
          recipientPhone: current.recipientPhone || data.phone || "",
        }));
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  function updateShippingForm(event) {
  const { name, value } = event.target;
  setShippingForm((current) => ({ ...current, [name]: value }));
  }

  function updateShippingLocation(name, value) {
    setShippingForm((current) => ({ ...current, [name]: value }));
  }

  useEffect(() => {
    let active = true;

    async function loadProductPage() {
      setLoading(true);
      setError("");
      setOrder(null);

      const [productResult, paymentResult] = await Promise.allSettled([
        catalogApi.getProduct(productId),
        catalogApi.getPaymentMethods(),
      ]);

      if (!active) return;

      if (productResult.status === "fulfilled") {
        const loadedProduct = productResult.value.data;
        setProduct(loadedProduct);
        setSelectedMedia(getFirstMedia(loadedProduct));
        setIsVideoPlaying(false);
      } else {
        setProduct(null);
        setError(getErrorMessage(productResult.reason));
      }

      if (paymentResult.status === "fulfilled") {
        const methods = paymentResult.value.data;
        setPaymentMethods(methods);
        setPaymentMethodId(methods[0] ? String(methods[0].id) : "");
      } else {
        setPaymentMethods([]);
        setError((current) =>
          [
            current,
            `Could not load payment methods: ${getErrorMessage(
              paymentResult.reason
            )}`,
          ]
            .filter(Boolean)
            .join(" ")
        );
      }

      setLoading(false);
    }

    loadProductPage();

    return () => {
      active = false;
    };
  }, [productId]);

  async function handleBuyNow(event) {
  event.preventDefault();
  setError("");

  const email = sessionStorage.getItem("email");
  const password = sessionStorage.getItem("password");

  if (!email || !password) {
    navigate("/login", { state: { from: location.pathname } });
    return;
  }

  if (!paymentMethodId) {
    setError("No payment methods are available yet.");
    return;
  }

  if (Number(quantity) < 1 || Number(quantity) > Number(product.quantity)) {
    setError("Choose a quantity that is currently available.");
    return;
  }

  if (!showCheckout) {
    setShowCheckout(true);
    return;
  }

  setOrdering(true);

  try {
    const response = await ordersApi.createOrder({
      productId: Number(productId),
      quantity: Number(quantity),
      paymentMethodId: Number(paymentMethodId),
      ...shippingForm,
    });

    setOrder(response.data);
    setProduct((current) =>
      current ? { ...current, saleStatus: "RESERVED" } : current
    );
  } catch (requestError) {
    setError(getErrorMessage(requestError));

    if (requestError.response?.status === 409) {
      try {
        const productResponse = await catalogApi.getProduct(productId);
        setProduct(productResponse.data);
        setSelectedMedia((current) =>
          current.url ? current : getFirstMedia(productResponse.data)
        );
        setIsVideoPlaying(false);
      } catch {
        setError(
          "This product is no longer available. Return to the marketplace to browse other items."
        );
      }
    }
  } finally {
    setOrdering(false);
  }
}
  if (loading) {
    return (
      <main className="container py-5 text-center">
        <span className="spinner-border text-primary" />
        <p className="text-secondary mt-3">Loading product…</p>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="container py-5">
        {error && <div className="alert alert-danger">{error}</div>}
        <BackLink to="/" label="Back to products" className="btn btn-outline-primary" />
      </main>
    );
  }

  const isAvailable =
    product.saleStatus === "AVAILABLE" && Number(product.quantity) > 0;

  const mediaItems = [
  ...(product.imageUrls || []).map((url) => ({ type: "image", url })),
  ...(product.videoUrls || []).map((url) => ({ type: "video", url })),
];

function selectMedia(media) {
  setSelectedMedia(media);
  setIsVideoPlaying(false);
}

async function playSelectedVideo() {
  try {
    await videoPlayerRef.current?.play();
  } catch {
    setError("Could not play this video.");
  }
}
  
  return (
    <main className="container py-4">
      <BackLink to="/" label="Back to products" className="text-secondary" />

      {error && <div className="alert alert-danger mt-3">{error}</div>}

      <div className="row g-4 mt-2">
        <div className="col-lg-7">
  <div
    className="position-relative overflow-hidden rounded shadow-sm bg-dark"
    style={{ aspectRatio: "4 / 3", maxHeight: 560 }}
  >
    {selectedMedia.type === "video" ? (
      <>
        <video
          key={selectedMedia.url}
          ref={videoPlayerRef}
          src={selectedMedia.url}
          className="w-100 h-100"
          style={{ objectFit: "contain" }}
          controls
          playsInline
          preload="metadata"
          onPlay={() => setIsVideoPlaying(true)}
          onPause={() => setIsVideoPlaying(false)}
          onEnded={() => setIsVideoPlaying(false)}
        />

        {!isVideoPlaying && (
          <button
            type="button"
            className="position-absolute top-50 start-50 translate-middle border-0 rounded-circle d-flex align-items-center justify-content-center shadow"
            style={{
              width: 68,
              height: 68,
              background: "rgba(255,255,255,0.92)",
            }}
            onClick={playSelectedVideo}
            aria-label="Play product video"
          >
            <span className="fs-3 text-primary ms-1">▶</span>
          </button>
        )}
      </>
    ) : selectedMedia.url ? (
      <img
        src={selectedMedia.url}
        alt={product.title}
        className="w-100 h-100"
        style={{ objectFit: "contain" }}
      />
    ) : (
      <div className="product-detail-placeholder rounded h-100">
        No product image
      </div>
    )}
  </div>

  {mediaItems.length > 1 && (
    <div className="d-flex flex-wrap gap-2 mt-3">
      {mediaItems.map((media, index) => {
        const isSelected =
          selectedMedia.type === media.type &&
          selectedMedia.url === media.url;

        return (
          <button
            key={`${media.type}-${media.url}-${index}`}
            type="button"
            className={`product-image-thumb ${isSelected ? "active" : ""}`}
            onClick={() => selectMedia(media)}
            aria-label={
              media.type === "video"
                ? "Show product video"
                : `Show image ${index + 1}`
            }
            style={{
              width: 84,
              height: 68,
              position: "relative",
              overflow: "hidden",
            }}
          >
            {media.type === "image" ? (
              <img
                src={media.url}
                alt={`${product.title} ${index + 1}`}
                className="w-100 h-100"
                style={{ objectFit: "cover" }}
              />
            ) : (
              <>
                {product.imageUrls?.[0] ? (
                  <img
                    src={product.imageUrls[0]}
                    alt=""
                    className="w-100 h-100"
                    style={{ objectFit: "cover" }}
                  />
                ) : (
                        <span className="w-100 h-100 d-flex align-items-center justify-content-center bg-dark text-white">
                          Video
                        </span>
                      )}
                      <span
                        className="position-absolute top-50 start-50 translate-middle badge rounded-circle text-bg-dark"
                        aria-hidden="true"
                      >
                        ▶
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

        <div className="col-lg-5">
          <div className="text-secondary mb-2">{product.categoryName}</div>
          <h1 className="h2">{product.title}</h1>
          <div className="fs-3 fw-bold text-primary mb-3">
            {formatPrice(product.price)}
          </div>

          <div className="d-flex flex-wrap gap-2 mb-3">
            <span className="badge text-bg-light border">
              {product.condition}
            </span>
            <span
              className={`badge ${
                isAvailable ? "text-bg-success" : "text-bg-secondary"
              }`}
            >
              {product.saleStatus}
            </span>
            <span className="badge text-bg-light border">
              {product.quantity} available
            </span>
          </div>

          <p className="text-secondary">
            {product.description || "No description provided."}
          </p>
          <p className="small text-secondary">
            Seller: {product.sellerName || "—"}
          </p>

          {order ? (
            <div className="card border-success mt-4">
              <div className="card-body">
                <h2 className="h5 text-success">Order is Complete</h2>
                {/* <p className="mb-2">
                  Order #{order.orderId} is{" "}
                  {order.status?.replaceAll("_", " ").toLowerCase() ||
                    "awaiting payment"}
                  .
                </p> */}
                <p className="small text-secondary">
                  Payment is not complete yet. Open My Purchases to submit your
                  payment proof and follow the order.
                </p>
                <Link className="btn btn-primary" to="/my-purchases">
                  View My Purchases
                </Link>
              </div>
            </div>
          ) : isAvailable ? (
            <form
              className="card card-body bg-light mt-4"
              onSubmit={handleBuyNow}
            >
              <div className="mb-3">
                <label className="form-label" htmlFor="quantity">
                  Quantity
                </label>
                <input
                  id="quantity"
                  className="form-control"
                  type="number"
                  min="1"
                  max={product.quantity}
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label" htmlFor="payment-method">
                  Payment method
                </label>
                <select
                  id="payment-method"
                  className="form-select"
                  value={paymentMethodId}
                  onChange={(event) => setPaymentMethodId(event.target.value)}
                  required
                >
                  <option value="">Choose a payment method</option>
                  {paymentMethods.map((method) => (
                    <option key={method.id} value={method.id}>
                      {method.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="d-flex justify-content-between mb-3">
                <span>Estimated total</span>
                <strong>
                  {formatPrice(Number(product.price) * Number(quantity || 0))}
                </strong>
              </div>

              {showCheckout && (
                <div
                  className="modal d-block"
                  tabIndex="-1"
                  role="dialog"
                  aria-modal="true"
                  onClick={() => setShowCheckout(false)}
                  style={{ backgroundColor: "rgba(0, 0, 0, 0.55)" }}
                >
                  <div
                    className="modal-dialog modal-dialog-centered modal-dialog-scrollable"
                    role="document"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <div className="modal-content">
                      <div className="modal-header">
                        <div>
                          <h2 className="modal-title fs-5">Delivery address</h2>
                          <p className="small text-secondary mb-0">
                            Where should the seller send your order?
                          </p>
                        </div>
                        <button
                          type="button"
                          className="btn-close"
                          aria-label="Close"
                          onClick={() => setShowCheckout(false)}
                        />
                      </div>

                      <div className="modal-body">
                        <div className="mb-3">
                          <label className="form-label" htmlFor="recipientName">
                            Recipient name
                          </label>
                          <input
                            id="recipientName"
                            name="recipientName"
                            className="form-control"
                            autoComplete="name"
                            value={shippingForm.recipientName}
                            onChange={updateShippingForm}
                            maxLength="100"
                            required
                          />
                        </div>

                        <div className="mb-3">
                          <label className="form-label" htmlFor="recipientPhone">
                            Phone number
                          </label>
                          <input
                            id="recipientPhone"
                            name="recipientPhone"
                            className="form-control"
                            type="tel"
                            autoComplete="tel"
                            value={shippingForm.recipientPhone}
                            onChange={updateShippingForm}
                            maxLength="30"
                            required
                          />
                        </div>

                        <div className="mb-3">
                          <LocationFields
                            idPrefix="delivery"
                            city={shippingForm.shippingCity}
                            township={shippingForm.shippingTownship}
                            onCityChange={(value) =>
                              updateShippingLocation("shippingCity", value)
                            }
                            onTownshipChange={(value) =>
                              updateShippingLocation("shippingTownship", value)
                            }
                          />
                        </div>

                        <div className="mt-3">
                          <label className="form-label" htmlFor="shippingAddress">
                            Full address
                          </label>
                          <textarea
                            id="shippingAddress"
                            name="shippingAddress"
                            className="form-control"
                            rows="3"
                            autoComplete="street-address"
                            value={shippingForm.shippingAddress}
                            onChange={updateShippingForm}
                            maxLength="500"
                            required
                          />
                        </div>

                        <div className="mt-3">
                          <label className="form-label" htmlFor="deliveryNote">
                            Delivery note <span className="text-secondary">(optional)</span>
                          </label>
                          <textarea
                            id="deliveryNote"
                            name="deliveryNote"
                            className="form-control"
                            rows="2"
                            value={shippingForm.deliveryNote}
                            onChange={updateShippingForm}
                            maxLength="500"
                          />
                        </div>
                      </div>

                      <div className="modal-footer">
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          onClick={() => setShowCheckout(false)}
                        >
                          Back
                        </button>
                        <button
                          type="submit"
                          className="btn btn-primary"
                          disabled={ordering}
                        >
                          {ordering ? "Creating order…" : "Confirm order"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <button
                className="btn btn-primary btn-lg"
                type="submit"
                disabled={
                  ordering ||
                  paymentMethods.length === 0 ||
                  Number(quantity) < 1 ||
                  Number(quantity) > Number(product.quantity)
                }
              >
                {ordering ? "Creating order…" : showCheckout ? "Confirm order" : "Buy Now"}
              </button>

              {!sessionStorage.getItem("email") && (
                <p className="small text-secondary mt-3 mb-0">
                  Sign in or register to place an order.
                </p>
              )}
            </form>
          ) : (
            <div className="alert alert-secondary mt-4">
              This product is currently unavailable.
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
