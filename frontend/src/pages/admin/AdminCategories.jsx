import { useEffect, useState } from "react";
import { adminApi } from "../../api/adminApi";
import { catalogApi } from "../../api/catalogApi";

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadCategories() {
    setLoading(true);
    setError("");

    try {
      const response = await catalogApi.getCategories();
      setCategories(response.data);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Could not load categories."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCategories();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const response = await adminApi.createCategory({
        name: name.trim(),
        imageUrl: imageUrl.trim(),
      });

      setCategories((current) => [...current, response.data]);
      setName("");
      setImageUrl("");
      setSuccess("Category created successfully.");
    } catch (requestError) {
      const status = requestError.response?.status;

      setError(
        status === 409
          ? "A category with this name already exists."
          : requestError.response?.data?.message ||
              "Could not create the category."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="mb-4">
        <h1 className="h3 mb-1">Categories</h1>
        <p className="text-secondary mb-0">
          Add categories for products in the marketplace.
        </p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-4">
          <h2 className="h5 mb-3">Create category</h2>

          <form onSubmit={handleSubmit}>
            <div className="row g-3">
              <div className="col-md-5">
                <label className="form-label" htmlFor="category-name">
                  Category name
                </label>
                <input
                  id="category-name"
                  className="form-control"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={100}
                  required
                  placeholder="For example: Electronics"
                />
              </div>

              <div className="col-md-5">
                <label className="form-label" htmlFor="category-image">
                  Category image URL
                </label>
                <input
                  id="category-image"
                  className="form-control"
                  type="url"
                  value={imageUrl}
                  onChange={(event) => setImageUrl(event.target.value)}
                  maxLength={1000}
                  placeholder="https://example.com/category.jpg"
                />
              </div>

              <div className="col-md-2 d-flex align-items-end">
                <button
                  className="btn btn-primary w-100"
                  type="submit"
                  disabled={saving}
                >
                  {saving ? "Saving…" : "Add category"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white d-flex justify-content-between align-items-center py-3">
          <h2 className="h5 mb-0">All categories</h2>
          <button
            className="btn btn-outline-primary btn-sm"
            type="button"
            onClick={loadCategories}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        <div className="card-body p-0">
          {loading ? (
            <div className="text-center py-5">
              <span className="spinner-border spinner-border-sm text-primary" />
              <p className="text-secondary mt-2 mb-0">Loading categories…</p>
            </div>
          ) : categories.length === 0 ? (
            <div className="text-center text-secondary py-5">
              No categories have been created yet.
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Image</th>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Image URL</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((category) => (
                    <tr key={category.id}>
                      <td>
                        {category.imageUrl ? (
                          <img
                            src={category.imageUrl}
                            alt={category.name}
                            className="rounded"
                            style={{
                              width: 56,
                              height: 56,
                              objectFit: "cover",
                            }}
                          />
                        ) : (
                          <div
                            className="bg-light rounded d-flex align-items-center justify-content-center text-secondary"
                            style={{ width: 56, height: 56 }}
                          >
                            —
                          </div>
                        )}
                      </td>
                      <td>{category.id}</td>
                      <td className="fw-semibold">{category.name}</td>
                      <td className="text-secondary text-break">
                        {category.imageUrl || "No image"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
