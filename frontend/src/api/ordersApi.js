import api from "./client";

export const ordersApi = {
  createOrder: (payload) => api.post("/orders", payload),
  getMyPurchases: () => api.get("/orders/my-purchases"),
  submitPaymentProof: (orderId, formData) =>
    api.post(`/orders/${orderId}/payment-proof`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  confirmDelivery: (orderId) =>
    api.post(`/orders/${orderId}/confirm-delivery`),
  getMySales: () => api.get("/orders/my-sales"),
  shipOrder: (orderId) => api.post(`/orders/${orderId}/ship`),
};
