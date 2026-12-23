import api from "./client";

export const adminApi = {
  getAllUsers: () => api.get("/admin/users"),
  getPendingProducts: () => api.get("/products/admin/pending"),
  getCatalogProducts: () => api.get("/products"),
  moderateProduct: (productId, status) =>
    api.put(`/products/admin/${productId}/approval`, null, {
      params: { status },
    }),
  getOrders: () => api.get("/orders/admin"),
  getAdminPaymentReview: () => api.get("/orders/admin/payment-review"),
  getAdminFeeRevenue: () => api.get("/transactions/admin/fee-revenue"),
  applyOrderAction: (orderId, action) =>
    api.post(`/orders/admin/${orderId}/${action}`),
  createCategory: (payload) => api.post("/categories", payload),
  getPaymentReview: () => api.get("/orders/admin/payment-review"),
  verifyPayment: (orderId) =>
    api.post(`/orders/admin/${orderId}/verify-payment`),
  confirmDelivery: (orderId) =>
    api.post(`/orders/admin/${orderId}/confirm-delivery`),
  refundOrder: (orderId) => api.post(`/orders/admin/${orderId}/refund`),
  getPendingSellerApplications: () => api.get("/admin/sellers/pending"),
  approveSeller: (sellerId) => api.post(`/admin/sellers/${sellerId}/approve`),
  getAdminProducts: () => api.get("/products/admin/all"),
  getFeeRevenue: () => api.get("/transactions/admin/fee-revenue"),
  getAdminTransactions: () => api.get("/transactions/admin"),
  getSellerNrcImage: (sellerId, side) =>
    api.get(`/admin/sellers/${sellerId}/nrc-image/${side}`, {
      responseType: "blob",
    }),
  rejectSeller: (sellerId) =>
    api.post(`/admin/sellers/${sellerId}/reject`),
  getDashboardSummary: () => api.get("/admin/dashboard"),
  getPaymentProof: (orderId) =>
    api.get(`/orders/admin/${orderId}/payment-proof`, {
      responseType: "blob",
    }),
  getPendingPayouts: () =>
    api.get("/transactions/admin/payouts/pending"),
  markPayoutPaid: (transactionId) =>
    api.post(`/transactions/admin/payouts/${transactionId}/mark-paid`),
};
