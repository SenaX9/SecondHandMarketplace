import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { clearCredentials } from "../api/client";
import { catalogApi } from "../api/catalogApi";
import { profileApi } from "../api/profileApi";
import { sellerApi } from "../api/sellerApi";
import userCircle from "../assets/user-circle.avif";
import marketplaceLogo from "../assets/logo.png";

const slides = [
  {
    image:
      "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1800&q=85",
    title: "Give good things a second home",
    subtitle: "Discover pre-loved finds from sellers in your community.",
  },
  {
    image:
      "https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=1800&q=85",
    title: "Find your next favorite",
    subtitle: "Browse electronics, home goods, fashion, and more.",
  },
  {
    image:
      "https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?auto=format&fit=crop&w=1800&q=85",
    title: "Shop thoughtfully",
    subtitle: "Great items deserve another chance to be loved.",
  },
];

function formatPrice(value) {
  const amount = Number(value);

  if (Number.isNaN(amount)) return value ?? "—";

  return new Intl.NumberFormat("en-MM", {
    style: "currency",
    currency: "MMK",
    maximumFractionDigits: 0,
  }).format(amount);
}

function getStoredUser() {
  try {
    return (
      JSON.parse(sessionStorage.getItem("user") || "null") ||
      JSON.parse(sessionStorage.getItem("adminUser") || "null")
    );
  } catch {
    return null;
  }
}

function ProductCard({ product }) {
  return (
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
          {product.categoryName || "Marketplace"}
        </div>
        <h3 className="h6 card-title">{product.title}</h3>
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
  );
}

export default function Home() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);
  const [productError, setProductError] = useState("");
  const [categoryError, setCategoryError] = useState("");
  const [currentUser, setCurrentUser] = useState(getStoredUser);
  const [sellerAccess, setSellerAccess] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
  if (!currentUser) return;

  let active = true;

  profileApi.getProfileImage()
    .then((response) => {
      if (!active) return;

      setCurrentUser((existingUser) => {
        if (!existingUser) return existingUser;

        const updatedUser = {
          ...existingUser,
          profileImageUrl: response.data.profileImageUrl,
        };

        sessionStorage.setItem("user", JSON.stringify(updatedUser));
        return updatedUser;
      });
    })
    .catch(() => {
      // Keep showing the default avatar if no photo has been uploaded.
    });

  return () => {
    active = false;
  };
}, [currentUser?.email]);

  useEffect(() => {
    setCurrentUser(getStoredUser());
  }, []);

  function handleLogout() {
    clearCredentials();
    setCurrentUser(null);
    setSidebarOpen(false);
    navigate("/", { replace: true });
  }

  function closeSidebar() {
    setSidebarOpen(false);
  }

  function handleSearch(event) {
    event.preventDefault();
    setKeyword(searchInput.trim());
    document.getElementById("product-sections")?.scrollIntoView({
      behavior: "smooth",
    });
  }

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlideIndex((current) => (current + 1) % slides.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;

    if (!currentUser) {
      setSellerAccess(false);
      return () => {
        active = false;
      };
    }

    sellerApi
      .getMyListings()
      .then(() => {
        if (active) setSellerAccess(true);
      })
      .catch(() => {
        if (active) setSellerAccess(false);
      });

    return () => {
      active = false;
    };
  }, [currentUser]);

  useEffect(() => {
    async function loadCategories() {
      try {
        const response = await catalogApi.getCategories();
        setCategories(response.data);
      } catch {
        setCategoryError("Could not load categories.");
      }
    }

    loadCategories();
  }, []);

  useEffect(() => {
    async function loadProducts() {
      setLoading(true);
      setProductError("");

      try {
        const response = await catalogApi.getProducts({
          keyword: keyword || undefined,
        });

        setProducts(response.data);
      } catch (requestError) {
        setProductError(
          requestError.response?.data?.message ||
            requestError.message ||
            "Could not load products."
        );
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, [keyword]);

  const visibleCategories = categories.filter((category) =>
    products.some(
      (product) =>
        String(product.categoryId) === String(category.id) ||
        product.categoryName === category.name
    )
  );

  function getProductsForCategory(category) {
    return products.filter(
      (product) =>
        String(product.categoryId) === String(category.id) ||
        product.categoryName === category.name
    );
  }

  function clearSearch() {
    setSearchInput("");
    setKeyword("");
  }

  return (
    <>
      <nav className="navbar navbar-expand-lg bg-white border-bottom sticky-top">
        <div className="container gap-3">
          <button
            className="btn btn-outline-secondary home-sidebar-toggle"
            type="button"
            aria-label={sidebarOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={sidebarOpen}
            aria-controls="account-sidebar"
            onClick={() => setSidebarOpen((open) => !open)}
          >
            <span className="home-sidebar-toggle-icon" aria-hidden="true">
              ☰
            </span>
          </button>
          <Link className="navbar-brand marketplace-brand" to="/" aria-label="Secondhand Marketplace home">
            <img src={marketplaceLogo} alt="Secondhand Marketplace" className="marketplace-logo" />
          </Link>

          <form
            className="home-navbar-search flex-grow-1"
            onSubmit={handleSearch}
          >
            <div className="input-group">
              <input
                className="form-control"
                placeholder="Search products"
                aria-label="Search products"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
              />
              <button className="btn btn-primary" type="submit">
                Search
              </button>
            </div>
          </form>

          <div className="d-flex align-items-center gap-2">
            {currentUser ? (
              <span className="small text-secondary d-none d-md-inline">
                Hi, {currentUser.name || currentUser.email}
              </span>
            ) : (
              <>
                <Link className="btn btn-outline-primary btn-sm" to="/login">
                  Login
                </Link>
                <Link className="btn btn-primary btn-sm" to="/register">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      <>
          <button
            type="button"
            className={`home-sidebar-backdrop${sidebarOpen ? " is-open" : ""}`}
            aria-label="Close account menu"
            tabIndex={sidebarOpen ? 0 : -1}
            onClick={closeSidebar}
          />
          <aside
            id="account-sidebar"
            className={`home-account-sidebar${sidebarOpen ? " is-open" : ""}`}
            aria-label={currentUser ? "Account menu" : "Navigation menu"}
            aria-hidden={!sidebarOpen}
          >
            {currentUser ? (
              <div className="home-account-profile">
                  <img
                    src={currentUser.profileImageUrl || userCircle}
                    alt={`${currentUser.name || "User"} profile`}
                    onError={(event) => {
                      event.currentTarget.src = userCircle;
                    }}
                  />                
                <div className="fw-semibold text-truncate">
                  {currentUser.name || currentUser.email}
                </div>
                <Link
                  className="home-account-edit"
                  to="/profile/edit"
                  onClick={closeSidebar}
                >
                  Edit profile
                </Link>
              </div>
            ) : (
              <div className="home-account-profile">
                <img src={userCircle} alt="" />
                <div className="fw-semibold">Welcome</div>
                <div className="small text-secondary">Explore the marketplace</div>
              </div>
            )}
            <nav className="home-account-links" aria-label="Account actions">
              <Link to="/" onClick={closeSidebar}>
                Browse products
              </Link>
              {currentUser && (
                <Link to="/my-purchases" onClick={closeSidebar}>
                  Purchases
                </Link>
              )}
              {sellerAccess && (
                <Link to="/my-listings" onClick={closeSidebar}>
                  Seller Studio
                </Link>
              )}
              {currentUser && currentUser.role !== "ADMIN" && !sellerAccess && (
                <Link to="/seller/apply" onClick={closeSidebar}>
                  Apply to sell
                </Link>
              )}
              {currentUser ? (
                <button type="button" onClick={handleLogout}>
                  Log out
                </button>
              ) : (
                <>
                  <Link to="/login" onClick={closeSidebar}>Login</Link>
                  <Link to="/register" onClick={closeSidebar}>Register</Link>
                </>
              )}
            </nav>
          </aside>
      </>

      <main>
        <section
          className="home-slideshow"
          style={{ backgroundImage: `url("${slides[slideIndex].image}")` }}
        >
          <div className="home-slideshow-overlay">
            <div className="container">
              <div className="home-slide-copy">
                <span className="badge text-bg-primary mb-3">
                  Secondhand Marketplace
                </span>
                <h1 className="display-4 fw-bold">
                  {slides[slideIndex].title}
                </h1>
                <p className="lead mb-4">{slides[slideIndex].subtitle}</p>
                <button
                  className="btn btn-primary btn-lg"
                  onClick={() =>
                    document
                      .getElementById("product-sections")
                      ?.scrollIntoView({ behavior: "smooth" })
                  }
                >
                  Explore products
                </button>
              </div>
            </div>

            <button
              className="home-slide-control home-slide-previous"
              type="button"
              aria-label="Previous slide"
              onClick={() =>
                setSlideIndex(
                  (current) => (current - 1 + slides.length) % slides.length
                )
              }
            >
              ‹
            </button>
            <button
              className="home-slide-control home-slide-next"
              type="button"
              aria-label="Next slide"
              onClick={() =>
                setSlideIndex((current) => (current + 1) % slides.length)
              }
            >
              ›
            </button>

            <div className="home-slide-indicators">
              {slides.map((slide, index) => (
                <button
                  key={slide.title}
                  type="button"
                  className={index === slideIndex ? "active" : ""}
                  aria-label={`Go to slide ${index + 1}`}
                  onClick={() => setSlideIndex(index)}
                />
              ))}
            </div>
          </div>
        </section>

        <section className="container py-5" id="categories">
          <div className="d-flex justify-content-between align-items-end mb-4">
            <div>
              <h2 className="h3 mb-1">Browse categories</h2>
              <p className="text-secondary mb-0">
                Find something you’re looking for
              </p>
            </div>
          </div>

          {categoryError && (
            <div className="alert alert-warning">{categoryError}</div>
          )}

          <div className="home-category-list">
            {categories.map((category) => (
              <Link
                className="home-category-item"
                key={category.id}
                to={`/categories/${category.id}`}
              >
                <span className="home-category-image">
                  {category.imageUrl ? (
                    <img src={category.imageUrl} alt={category.name} />
                  ) : (
                    <span>{category.name?.charAt(0) || "?"}</span>
                  )}
                </span>
                <span className="home-category-name">{category.name}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="container py-4" id="product-sections">
          <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-4">
            <div>
              <h2 className="h3 mb-1">
                {keyword ? `Results for “${keyword}”` : "Shop by category"}
              </h2>
              <p className="text-secondary mb-0">
                Browse available items from marketplace sellers
              </p>
            </div>
            {keyword && (
              <button
                className="btn btn-outline-secondary btn-sm"
                onClick={clearSearch}
              >
                Clear search
              </button>
            )}
          </div>

          {productError && (
            <div className="alert alert-danger">{productError}</div>
          )}

          {loading ? (
            <div className="text-center py-5">
              <span className="spinner-border text-primary" />
              <p className="text-secondary mt-3 mb-0">Loading products…</p>
            </div>
          ) : products.length === 0 ? (
            <div className="alert alert-light border text-center py-5">
              No products match your search.
            </div>
          ) : (
            <>
              {visibleCategories.map((category) => {
                const categoryProducts = getProductsForCategory(category);

                return (
                  <section className="mb-5" key={category.id}>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <h3 className="h4 mb-0">{category.name}</h3>
                      <Link
                        className="text-decoration-none"
                        to={`/categories/${category.id}`}
                      >
                        View all
                      </Link>
                    </div>
                    <div className="row g-4">
                      {categoryProducts.slice(0, 4).map((product) => (
                        <div
                          className="col-6 col-md-4 col-xl-3"
                          key={product.id}
                        >
                          <ProductCard product={product} />
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}

              {visibleCategories.length === 0 && (
                <div className="row g-4">
                  {products.map((product) => (
                    <div
                      className="col-6 col-md-4 col-xl-3"
                      key={product.id}
                    >
                      <ProductCard product={product} />
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </main>

      <footer className="marketplace-footer">
        <div className="container py-5">
          <div className="row g-4">
            <div className="col-md-4">
              <Link
                className="marketplace-footer-brand"
                to="/"
                aria-label="Secondhand Marketplace home"
              >
                <img src={marketplaceLogo} alt="" />
                <span>Secondhand Marketplace</span>
              </Link>
              <p className="marketplace-footer-description mb-0">
                Find pre-loved items and give them a second home.
              </p>
            </div>

            <div className="col-6 col-md-2">
              <h2 className="h6 marketplace-footer-heading">Explore</h2>
              <nav className="marketplace-footer-links" aria-label="Explore links">
                <Link to="/#product-sections">Browse products</Link>
                <Link to="/#categories">Browse categories</Link>
              </nav>
            </div>

            <div className="col-6 col-md-3">
              <h2 className="h6 marketplace-footer-heading">Your account</h2>
              <nav className="marketplace-footer-links" aria-label="Account links">
                {currentUser ? (
                  <>
                    <Link to="/profile/edit">Edit profile</Link>
                    <Link to="/my-purchases">My purchases</Link>
                    {sellerAccess && <Link to="/my-listings">Seller Studio</Link>}
                  </>
                ) : (
                  <>
                    <Link to="/login">Log in</Link>
                    <Link to="/register">Create an account</Link>
                  </>
                )}
              </nav>
            </div>

            <div className="col-12 col-md-3">
              <h2 className="h6 marketplace-footer-heading">Contact us</h2>
              <a className="marketplace-footer-contact" href="tel:+959940560986">
                +95 9 940 560 986
              </a>
              <h3 className="small marketplace-footer-subheading mt-3 mb-2">
                Follow us
              </h3>
              <div className="marketplace-social-icons" aria-label="Social media">
                <a className="marketplace-social-icon" href="https://www.facebook.com/" target="_blank" rel="noreferrer" aria-label="Facebook" title="Facebook">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V4a23 23 0 0 0-2.5-.1c-2.5 0-4.1 1.5-4.1 4.2V10H7.5v3h2.7v8h3.3z" />
                  </svg>
                </a>
                <a className="marketplace-social-icon" href="https://www.instagram.com/" target="_blank" rel="noreferrer" aria-label="Instagram" title="Instagram">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle className="marketplace-social-dot" cx="17.5" cy="6.7" r="1" />
                  </svg>
                </a>
                <a className="marketplace-social-icon" href="https://www.tiktok.com/" target="_blank" rel="noreferrer" aria-label="TikTok" title="TikTok">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M15 3v11.2a4.4 4.4 0 1 1-3.4-4.3v3.1a1.5 1.5 0 1 0 .4 1V3h3c.3 2 1.5 3.4 3.7 3.8v3.1A8 8 0 0 1 15 8.2" />
                  </svg>
                </a>
                <a className="marketplace-social-icon" href="https://github.com/" target="_blank" rel="noreferrer" aria-label="GitHub" title="GitHub">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.69c-2.78.6-3.37-1.18-3.37-1.18-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.64-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.58 9.58 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.33 4.68-4.56 4.93.36.31.68.92.68 1.86v2.76c0 .26.18.57.69.47A10 10 0 0 0 12 2z" />
                  </svg>
                </a>
              </div>
            </div>
          </div>

          <div className="marketplace-footer-bottom mt-4 pt-3">
            <span>© {new Date().getFullYear()} Secondhand Marketplace</span>
            <span>Buy thoughtfully. Sell confidently.</span>
          </div>
        </div>
      </footer>
    </>
  );
}
