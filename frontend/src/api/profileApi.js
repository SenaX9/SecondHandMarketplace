import api from "./client";

export const profileApi = {
  getProfile: () => api.get("/users/me"),
  getProfileImage: () => api.get("/users/me/profile-image"),
  uploadProfileImage: (formData) =>
    api.post("/users/me/profile-image", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  updateProfile: (payload) => api.put("/users/me", payload),
  getSellerPayoutDetails: () => api.get("/seller/payout-details"),
  updateSellerPayoutDetails: (payload) =>
    api.put("/seller/payout-details", payload),
};
