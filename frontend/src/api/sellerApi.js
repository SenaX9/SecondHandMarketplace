import api from "./client";

export const sellerApi = {
  getApplicationStatus: () => api.get("/seller/application-status"),
  apply: (formData) =>
    api.post("/seller/apply", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  getMyListings: () => api.get("/products/seller/mine"),
  uploadProductImage: (formData) =>
    api.post("/uploads/product-image", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  uploadProductVideo: (formData) =>
    api.post("/uploads/product-video", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  createProduct: (payload) => api.post("/products", payload),
  updateProduct: (productId, payload) =>
    api.put(`/products/${productId}`, payload),
  deleteProduct: (productId) => api.delete(`/products/${productId}`),
};
