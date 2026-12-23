import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { catalogApi } from "../api/catalogApi";
import BackLink from "../components/BackLink";

function formatPrice(value) {
  const amount = Number(value);

  if (Number.isNaN(amount)) return value ?? "—";

  return new Intl.NumberFormat("en-MM", {
    style: "currency",
    currency: "MMK",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function CategoryProducts() {
  const { categoryId } = useParams();
  const [category, setCategory] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadCategoryProducts() {
      setLoading(true);
      setError("");

      try {
        const [categoriesResult, productsResult] = await Promise.all([
          catalogApi.getCategories(),
          catalogApi.getProducts({ categoryId }),
        ]);

        if (!active) return;

        const selectedCategory = categoriesResult.data.find(
          (item) => String(item.id) === String(categoryId)
        );

        setCategory(selectedCategory || null);
        setProducts(productsResult.data);
      } catch (requestError) {
        if (!active) return;

        setError(
          requestError.response?.data?.message ||
            requestError.message ||
            "Could not load this category."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCategoryProducts();

    return () => {
      active = false;
    };
  }, [categoryId]);

  return (
    <main className="container py-5">
      <BackLink to="/" label="Back to home" className="text-secondary" />

      <div className="mt-4 mb-4">
        <h1 className="h2 mb-1">{category?.name || "Category products"}</h1>
        <p className="text-secondary mb-0">
          Browse available products in this category.
        </p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {loading ? (
        <div className="text-center py-5">
          <span className="spinner-border text-primary" />
          <p className="text-secondary mt-3 mb-0">Loading products…</p>
        </div>
      ) : products.length === 0 ? (
        <div className="alert alert-light border text-center py-5">
          No products are currently available in this category.
        </div>
      ) : (
        <div className="row g-4">
          {products.map((product) => (
            <div className="col-6 col-md-4 col-xl-3" key={product.id}>
              <Link
                to={`/products/${product.id}`}
                className="card h-100 border-0 shadow-sm text-reset text-decoration-none"
              >
                {product.imageUrls?.[0] ? (
                  <img
                    src={product.imageUrls[0]}
                    className="card-img-top home-product-image"
                    alt={product.title}
                  />
                ) : (
                  <div className="home-product-placeholder">No image</div>
                )}

                <div className="card-body d-flex flex-column">
                  <div className="small text-secondary mb-1">
                    {product.categoryName || category?.name}
                  </div>
                  <h2 className="h6 card-title">{product.title}</h2>
                  <div className="fw-bold text-primary mb-2">
                    {formatPrice(product.price)}
                  </div>
                  <div className="mt-auto d-flex justify-content-between gap-2">
                    <span className="badge text-bg-light border">
                      {product.condition}
                    </span>
                    <span className="small text-secondary text-truncate">
                      {product.sellerName}
                    </span>
                  </div>
                </div>
              </Link>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
