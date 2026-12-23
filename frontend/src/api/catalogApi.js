import api from "./client";

export const catalogApi = {
  getCategories: () => api.get("/categories"),
  getProducts: (params) => api.get("/products", { params }),
  getProduct: (productId) => api.get(`/products/${productId}`),
  getPaymentMethods: () => api.get("/payments"),
};
