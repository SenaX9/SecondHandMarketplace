import api from "./client";

export const transactionsApi = {
  getMyTransactions: () => api.get("/transactions/mine"),
};
