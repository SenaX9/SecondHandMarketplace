import { useEffect, useState } from "react";
import { Link } from "react-router";
import { catalogApi } from "../api/catalogApi";
import { sellerApi } from "../api/sellerApi";
import BackLink from "../components/BackLink";

function createEmptyForm() {
  return {
    title: "",
    description: "",
    categoryId: "",
    price: "",
    condition: "GOOD",
    quantity: 1,
    imageUrls: [],
    videoUrls:[],
  };
}

const conditions = ["NEW", "LIKE_NEW", "GOOD", "FAIR", "POOR"];
const maxImages = 8;
const maxImageSize = 10 * 1024 * 1024;
const maxVideoSize = 25 * 1024 * 1024;
const maxVideoDuration = 30;
const allowedImageTypes = ["image/jpeg", "image/png", "image/webp"];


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


function readVideoDuration(file) {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    const objectUrl = URL.createObjectURL(file);

    video.preload = "metadata";

    video.onloadedmetadata = () => {
      const duration = video.duration;
      URL.revokeObjectURL(objectUrl);
      resolve(duration);
    };

    video.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read this video file."));
    };

    video.src = objectUrl;
  });
}


export default function MyListings() {
  const isLoggedIn = Boolean(
    sessionStorage.getItem("email") && sessionStorage.getItem("password")
  );

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(createEmptyForm);
  const [hasSellerAccess, setHasSellerAccess] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(isLoggedIn);
  const [saving, setSaving] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [busyProductId, setBusyProductId] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const platformFeeRate = 0.03;
  const productPrice = Number(form.price) || 0;
  const estimatedPlatformFee = productPrice * platformFeeRate;
  const estimatedPayout = productPrice - estimatedPlatformFee;

  useEffect(() => {
    if (!isLoggedIn) {
      setLoading(false);
      return;
    }

    async function loadPage() {
      setLoading(true);
      setError("");

      const [categoriesResult, productsResult] = await Promise.allSettled([
        catalogApi.getCategories(),
        sellerApi.getMyListings(),
      ]);

      if (categoriesResult.status === "fulfilled") {
        setCategories(categoriesResult.value.data);
      } else {
        setError(getErrorMessage(categoriesResult.reason));
      }

      if (productsResult.status === "fulfilled") {
        setProducts(productsResult.value.data);
        setHasSellerAccess(true);
      } else {
        setProducts([]);
        setHasSellerAccess(false);
        setError(getErrorMessage(productsResult.reason));
      }

      setLoading(false);
    }

    loadPage();
  }, [isLoggedIn]);

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function resetForm() {
    setForm(createEmptyForm());
    setEditingProduct(null);
    setShowForm(false);
  }

  function startEditing(product) {
    setEditingProduct(product);
    setForm({
      title: product.title || "",
      description: product.description || "",
      categoryId: String(product.categoryId || ""),
      price: String(product.price || ""),
      condition: product.condition || "GOOD",
      quantity: product.quantity || 1,
      imageUrls: product.imageUrls || [],
      videoUrls: product.videoUrls || [],
    });
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  async function handleImageSelection(event) {
    const files = Array.from(event.target.files || []);
    const remainingSlots = maxImages - form.imageUrls.length;

    if (files.length > remainingSlots) {
      setError(`You can add up to ${maxImages} images.`);
      event.target.value = "";
      return;
    }

    const invalidFile = files.find(
      (file) =>
        !allowedImageTypes.includes(file.type) || file.size > maxImageSize
    );

    if (invalidFile) {
      setError("Choose JPEG, PNG, or WebP images that are 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    if (files.length === 0) return;

    setUploadingImages(true);
    setError("");
    setSuccess("");

    try {
      const uploadedUrls = [];

      for (const file of files) {
        const data = new FormData();
        data.append("file", file);

        const response = await sellerApi.uploadProductImage(data);

        uploadedUrls.push(response.data.url);
      }

      setForm((current) => ({
        ...current,
        imageUrls: [...current.imageUrls, ...uploadedUrls],
      }));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setUploadingImages(false);
      event.target.value = "";
    }
  }

  async function handleVideoSelection(event) {
  const file = event.target.files?.[0];

  if (!file) return;

  setError("");
  setSuccess("");

  if (file.type !== "video/mp4") {
    setError("Choose an MP4 video.");
    event.target.value = "";
    return;
  }

  if (file.size > maxVideoSize) {
    setError("The video must be 25 MB or smaller.");
    event.target.value = "";
    return;
  }

  setUploadingVideo(true);

  try {
    const duration = await readVideoDuration(file);

    if (!Number.isFinite(duration) || duration > maxVideoDuration) {
      setError("The video must be 30 seconds or shorter.");
      return;
    }

    const data = new FormData();
    data.append("file", file);

    const response = await sellerApi.uploadProductVideo(data);

    setForm((current) => ({
      ...current,
      videoUrls: [response.data.url],
    }));
  } catch (requestError) {
    setError(getErrorMessage(requestError));
  } finally {
    setUploadingVideo(false);
    event.target.value = "";
  }
}

function removeVideo() {
  setForm((current) => ({ ...current, videoUrls: [] }));
}

  function removeImage(indexToRemove) {
    setForm((current) => ({
      ...current,
      imageUrls: current.imageUrls.filter(
        (_, index) => index !== indexToRemove
      ),
    }));
  }

  async function handleSubmitProduct(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      categoryId: Number(form.categoryId),
      price: Number(form.price),
      condition: form.condition,
      quantity: Number(form.quantity),
      imageUrls: form.imageUrls,
      videoUrls: form.videoUrls,
    };

    try {
      if (editingProduct) {
        await sellerApi.updateProduct(editingProduct.id, payload);
      } else {
        await sellerApi.createProduct(payload);
      }

      const response = await sellerApi.getMyListings();
      setProducts(response.data);
      setSuccess(
        editingProduct
          ? "Congratulations🎉, မင်းတင်လိုက်တဲ့ Product ကျွန်တော်တို့ Website ပေါ် ရောက်သွားပါပီ !."
          : "Congratulations🎉, မင်းတင်လိုက်တဲ့ Product ကျွန်တော်တို့ Website ပေါ် ရောက်သွားပါပီ !."
      );
      resetForm();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Delete "${product.title}"?`)) {
      return;
    }

    setBusyProductId(product.id);
    setError("");
    setSuccess("");

    try {
      await sellerApi.deleteProduct(product.id);
      setProducts((current) =>
        current.filter((item) => item.id !== product.id)
      );

      if (editingProduct?.id === product.id) {
        resetForm();
      }

      setSuccess("Product deleted.");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusyProductId(null);
    }
  }

  function openAddForm() {
    if (showForm) {
      resetForm();
      return;
    }

    setEditingProduct(null);
    setForm(createEmptyForm());
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  return (
    <main className="min-vh-100 py-4 py-lg-5">
      <div className="container" style={{ maxWidth: 1100 }}>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div>
            <div className="d-flex flex-wrap gap-2 mb-3">
              <BackLink
                to="/"
                label="Back to Home"
                className="btn btn-sm btn-outline-secondary"
              />
              <Link to="/my-sales" className="btn btn-sm btn-outline-primary">
                My Sales
              </Link>
            </div>
            <h1 className="h2 fw-bold mb-1">My Listings</h1>
            <p className="text-secondary mb-0">
              Manage the products you’re selling.
            </p>
          </div>

          {hasSellerAccess && (
            <button className="btn btn-primary" onClick={openAddForm}>
              {showForm ? "Close form" : "+ Add product"}
            </button>
          )}
        </div>

        {!isLoggedIn ? (
          <div className="alert alert-info">
            Sign in with an approved seller account to manage listings.{" "}
            <Link to="/login">Sign in</Link>
          </div>
        ) : loading ? (
          <div className="text-center py-5">
            <span className="spinner-border text-primary" />
            <p className="text-secondary mt-3">Checking seller access…</p>
          </div>
        ) : !hasSellerAccess ? (
          <div className="card border-0 shadow-sm">
            <div className="card-body p-4 p-lg-5">
              <h2 className="h4">Seller access is required</h2>
              <p className="text-secondary mb-0">
                My Listings is available after your seller account is approved
                by an admin.
              </p>
            </div>
          </div>
        ) : (
          <>
            {error && <div className="alert alert-danger">{error}</div>}
            {success && <div className="alert alert-success">{success}</div>}

            {showForm && (
              <section className="card border-0 shadow-sm mb-4">
                <div className="card-body p-4">
                  <h2 className="h4 mb-1">
                    {editingProduct ? "Edit product" : "Add a product"}
                  </h2>
                  <p className="text-secondary mb-4">
                    Pls, fill the correct information to launch your Products!
                  </p>

                  <form onSubmit={handleSubmitProduct}>
                    <div className="row g-3">
                      <div className="col-md-8">
                        <label className="form-label" htmlFor="title">
                          Product title
                        </label>
                        <input
                          id="title"
                          name="title"
                          className="form-control"
                          maxLength="200"
                          value={form.title}
                          onChange={updateForm}
                          required
                        />
                      </div>

                      <div className="col-md-4">
                        <label className="form-label" htmlFor="categoryId">
                          Category
                        </label>
                        <select
                          id="categoryId"
                          name="categoryId"
                          className="form-select"
                          value={form.categoryId}
                          onChange={updateForm}
                          required
                        >
                          <option value="">Choose a category</option>
                          {categories.map((category) => (
                            <option key={category.id} value={category.id}>
                              {category.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="col-12">
                        <label className="form-label" htmlFor="description">
                          Description
                        </label>
                        <textarea
                          id="description"
                          name="description"
                          className="form-control"
                          rows="4"
                          maxLength="3000"
                          value={form.description}
                          onChange={updateForm}
                        />
                      </div>

                      <div className="col-md-4">
                        <label className="form-label" htmlFor="price">
                          Price (MMK)
                        </label>
                        <input
                          id="price"
                          name="price"
                          className="form-control"
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={form.price}
                          onChange={updateForm}
                          required
                        />
                      </div>

                      {productPrice > 0 && (
                          <div className="col-md-4">
                            <div className="rounded border bg-light p-3">
                              <div className="small text-secondary">Platform fee ကျသင့်ငွေ (3%)</div>
                              <div className="fw-semibold">
                                {formatPrice(estimatedPlatformFee)}
                              </div>

                              <div className="small text-secondary mt-2">ပြန်ရမဲ့ လက်ကျန်ငွေ </div>
                              <div className="fw-bold text-success">
                                {formatPrice(estimatedPayout)}
                              </div>

                            </div>
                          </div>
                        )}

                      <div className="col-md-4">
                        <label className="form-label" htmlFor="condition">
                          Condition
                        </label>
                        <select
                          id="condition"
                          name="condition"
                          className="form-select"
                          value={form.condition}
                          onChange={updateForm}
                          required
                        >
                          {conditions.map((condition) => (
                            <option key={condition} value={condition}>
                              {condition.replaceAll("_", " ")}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="col-md-4">
                        <label className="form-label" htmlFor="quantity">
                          Quantity
                        </label>
                        <input
                          id="quantity"
                          name="quantity"
                          className="form-control"
                          type="number"
                          min="1"
                          step="1"
                          value={form.quantity}
                          onChange={updateForm}
                          required
                        />
                      </div>

                      <div className="col-12">
                        <label className="form-label" htmlFor="productImages">
                          Product images
                        </label>
                        <input
                          id="productImages"
                          className="form-control"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          disabled={
                            uploadingImages ||
                            form.imageUrls.length >= maxImages
                          }
                          onChange={handleImageSelection}
                        />
                        <div className="form-text">
                          JPEG, PNG, or WebP. Up to 5 MB each and 8 images total.
                        </div>

                        {uploadingImages && (
                          <div className="small text-primary mt-2">
                            Uploading images…
                          </div>
                        )}

                        {form.imageUrls.length > 0 && (
                          <div className="row g-2 mt-2">
                            {form.imageUrls.map((url, index) => (
                              <div
                                className="col-6 col-sm-4 col-md-3"
                                key={`${url}-${index}`}
                              >
                                <div className="position-relative">
                                  <img
                                    src={url}
                                    alt={`Product preview ${index + 1}`}
                                    className="img-fluid rounded border w-100"
                                    style={{
                                      height: 120,
                                      objectFit: "cover",
                                    }}
                                  />
                                  <button
                                    className="btn btn-sm btn-danger position-absolute top-0 end-0 m-1"
                                    type="button"
                                    aria-label={`Remove image ${index + 1}`}
                                    onClick={() => removeImage(index)}
                                  >
                                    ×
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="col-12">
                        <label className="form-label" htmlFor="productVideo">
                          Product video <span className="text-secondary">(optional)</span>
                        </label>

                        <input
                          id="productVideo"
                          className="form-control"
                          type="file"
                          accept="video/mp4"
                          disabled={saving || uploadingImages || uploadingVideo}
                          onChange={handleVideoSelection}
                        />

                        <div className="form-text">
                          One MP4 video, up to 30 seconds and 25 MB.
                        </div>

                        {uploadingVideo && (
                          <div className="small text-primary mt-2">Uploading video…</div>
                        )}

                        {form.videoUrls.length > 0 && (
                          <div className="mt-3" style={{ maxWidth: 480 }}>
                            <video
                              className="w-100 rounded border"
                              src={form.videoUrls[0]}
                              controls
                              preload="metadata"
                            />
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger mt-2"
                              onClick={removeVideo}
                            >
                              Remove video
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="d-flex justify-content-end gap-2 mt-4">
                      <button
                        className="btn btn-outline-secondary"
                        type="button"
                        onClick={resetForm}
                      >
                        Cancel
                      </button>
                      <button
                        className="btn btn-primary"
                        type="submit"
                        disabled={saving || uploadingImages}
                      >
                        {saving
                          ? "Posting…"
                          : editingProduct
                            ? "Post"
                            : "Post"}
                      </button>
                    </div>
                  </form>
                </div>
              </section>
            )}

            <section>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h2 className="h4 mb-0">Your products</h2>
                <span className="badge text-bg-light border">
                  {products.length} listings
                </span>
              </div>

              {products.length === 0 ? (
                <div className="card border-0 shadow-sm">
                  <div className="card-body text-center p-5">
                    <h3 className="h5">No listings yet</h3>
                    <p className="text-secondary">
                      Add your first product to start selling.
                    </p>
                    <button
                      className="btn btn-primary"
                      onClick={openAddForm}
                    >
                      + Add your first product
                    </button>
                  </div>
                </div>
              ) : (
                <div className="row g-3">
                  {products.map((product) => (
                    <div className="col-sm-6 col-lg-4" key={product.id}>
                      <article className="card h-100 border-0 shadow-sm overflow-hidden">
                        {product.imageUrls?.[0] ? (
                          <img
                            src={product.imageUrls[0]}
                            alt={product.title}
                            className="card-img-top home-product-image"
                          />
                        ) : (
                          <div className="home-product-placeholder">
                            No image
                          </div>
                        )}

                        <div className="card-body">
                          <div className="d-flex justify-content-between gap-2 mb-2">
                            <span className="badge text-bg-light border">
                              {product.approvalStatus}
                            </span>
                            <span className="badge text-bg-secondary">
                              {product.saleStatus}
                            </span>
                          </div>
                          <h3 className="h5">{product.title}</h3>
                          <div className="text-secondary mb-2">
                            {product.categoryName} · {product.condition}
                          </div>
                          <div className="fw-bold text-primary">
                            {formatPrice(product.price)}
                          </div>
                          <div className="small text-secondary mt-2">
                            Quantity: {product.quantity}
                          </div>
                          
                            {product.saleStatus === "RESERVED" && (
                              <div className="alert alert-info mt-3 mb-0">
                                <p className="small mb-2">
                                  This item is reserved while its order is being processed.
                                </p>
                                <Link to="/my-sales" className="btn btn-sm btn-primary">
                                  View sale and shipping status
                                </Link>
                              </div>
                            )}

                          {product.saleStatus === "AVAILABLE" && (
                            <div className="d-flex gap-2 mt-3">
                              <button
                                className="btn btn-sm btn-outline-primary"
                                onClick={() => startEditing(product)}
                              >
                                Edit
                              </button>
                              <button
                                className="btn btn-sm btn-outline-danger"
                                disabled={busyProductId === product.id}
                                onClick={() => deleteProduct(product)}
                              >
                                {busyProductId === product.id
                                  ? "Deleting…"
                                  : "Delete"}
                              </button>
                            </div>
                          )}
                        </div>
                      </article>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
