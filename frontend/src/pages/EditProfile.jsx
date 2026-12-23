import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import BackLink from "../components/BackLink";
import { profileApi } from "../api/profileApi";

function getStoredUser() {
  try {
    return JSON.parse(sessionStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

export default function EditProfile() {
  const navigate = useNavigate();
  const user = getStoredUser();
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    oldPassword: "",
    newPassword: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [profileImageFile, setProfileImageFile] = useState(null);
const [profileImageUrl, setProfileImageUrl] = useState(user?.profileImageUrl || "");
const [imageMessage, setImageMessage] = useState("");
const [imageError, setImageError] = useState("");
const [imageLoading, setImageLoading] = useState(false);

const [sellerPayoutAvailable, setSellerPayoutAvailable] = useState(false);
const [payoutForm, setPayoutForm] = useState({
  payoutMethod: "",
  payoutAccountName: "",
  payoutAccountNumber: "",
});
const [payoutError, setPayoutError] = useState("");
const [payoutSuccess, setPayoutSuccess] = useState("");
const [payoutLoading, setPayoutLoading] = useState(false);

useEffect(() => {
  let active = true;
  profileApi.getProfile()
    .then(({ data }) => {
      if (!active) return;
      setForm((current) => ({
        ...current,
        name: data.name || "",
        phone: data.phone || "",
      }));
      sessionStorage.setItem(
        "user",
        JSON.stringify({ ...(getStoredUser() || {}), ...data })
      );
    })
    .catch(() => {});

  return () => {
    active = false;
  };
}, []);

useEffect(() => {
  profileApi.getSellerPayoutDetails()
    .then((response) => {
      setPayoutForm(response.data);
      setSellerPayoutAvailable(true);
    })
    .catch(() => {
      // Ordinary users and unapproved sellers don't see payout settings.
      setSellerPayoutAvailable(false);
    });
}, []);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function handleProfileImageChange(event) {
  const file = event.target.files?.[0];
  setImageError("");
  setImageMessage("");

  if (!file) return;

  if (!["image/jpeg", "image/png"].includes(file.type)) {
    setProfileImageFile(null);
    setImageError("Choose a JPG or PNG image.");
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    setProfileImageFile(null);
    setImageError("The image must be 5 MB or smaller.");
    return;
  }

  setProfileImageFile(file);
  setProfileImageUrl(URL.createObjectURL(file));
}

async function handleProfileImageSubmit(event) {
  event.preventDefault();
  if (!profileImageFile) {
    setImageError("Choose a JPG or PNG image first.");
    return;
  }

  setImageLoading(true);
  setImageError("");
  setImageMessage("");

  try {
    const data = new FormData();
    data.append("file", profileImageFile);

    const response = await profileApi.uploadProfileImage(data);

    setProfileImageUrl(response.data.profileImageUrl);
    const updatedUser = {
      ...user,
      profileImagePath: response.data.profileImagePath,
      profileImageUrl: response.data.profileImageUrl,
    };
    sessionStorage.setItem("user", JSON.stringify(updatedUser));
    setProfileImageFile(null);
    setImageMessage("Profile photo updated.");
  } catch (requestError) {
    setImageError(
      requestError.response?.data?.message || "Could not upload the profile photo."
    );
  } finally {
    setImageLoading(false);
  }
}

function updatePayoutField(event) {
  const { name, value } = event.target;
  setPayoutForm((current) => ({ ...current, [name]: value }));
}

async function handlePayoutSubmit(event) {
  event.preventDefault();
  setPayoutLoading(true);
  setPayoutError("");
  setPayoutSuccess("");

  try {
    const response = await profileApi.updateSellerPayoutDetails(payoutForm);
    setPayoutForm(response.data);
    setPayoutSuccess("Payout details updated.");
  } catch (requestError) {
    setPayoutError(
      requestError.response?.data?.message || "Could not update payout details."
    );
  } finally {
    setPayoutLoading(false);
  }
}

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const changingPassword = Boolean(form.oldPassword || form.newPassword);
    if (changingPassword && (!form.oldPassword || !form.newPassword)) {
      setError("Enter both your current password and a new password to change it.");
      return;
    }

    setLoading(true);

    try {
      const response = await profileApi.updateProfile({
        name: form.name.trim(),
        phone: form.phone.trim() || null,
        ...(changingPassword && {
          oldPassword: form.oldPassword,
          newPassword: form.newPassword,
        }),
      });

      const updatedUser = {
        ...user,
        name: response.data.name,
        phone: response.data.phone || "",
      };
      sessionStorage.setItem("user", JSON.stringify(updatedUser));
      if (updatedUser.role === "ADMIN") {
        sessionStorage.setItem("adminUser", JSON.stringify(updatedUser));
      }
      if (changingPassword) {
        sessionStorage.setItem("password", form.newPassword);
      }

      setSuccess("Your profile has been updated.");
      setForm((current) => ({
        ...current,
        name: response.data.name,
        phone: response.data.phone || "",
        oldPassword: "",
        newPassword: "",
      }));
      window.setTimeout(() => navigate("/", { replace: true }), 900);
    } catch (requestError) {
      const data = requestError.response?.data;
      const message =
        data?.message ||
        data?.detail ||
        data?.error_description ||
        (typeof data === "string" ? data : null) ||
        requestError.message;
      setError(
        typeof message === "string" && message.toLowerCase().includes("current password")
          ? "Your old password is wrong. Please check it and try again."
          : typeof message === "string" && message.trim()
            ? message
            : "Could not update your profile. Check that the backend is running and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  if (!sessionStorage.getItem("email") || !user) {
    return <Navigate to="/login" replace state={{ from: "/profile/edit" }} />;
  }

  return (
    <main className="container py-5">
      <div className="mb-4">
        <BackLink to="/" label="Back to marketplace" className="text-secondary" />
      </div>

      <div className="card border-0 shadow-sm mx-auto" style={{ maxWidth: 620 }}>
        <div className="card-body p-4 p-md-5">
          <h1 className="h3 mb-2">Edit your profile</h1>
          <p className="text-secondary mb-4">
            Update your name and phone number, or choose a new password.
          </p>

          {error && <div className="alert alert-danger">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <form onSubmit={handleProfileImageSubmit} className="mb-4">
            <h2 className="h5 mb-3">Profile photo</h2>

            {profileImageUrl && (
              <img
                src={profileImageUrl}
                alt="Your profile"
                className="rounded-circle mb-3"
                style={{ width: 96, height: 96, objectFit: "cover" }}
              />
            )}

            {imageError && <div className="alert alert-danger">{imageError}</div>}
            {imageMessage && <div className="alert alert-success">{imageMessage}</div>}

            <input
              className="form-control mb-2"
              type="file"
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              onChange={handleProfileImageChange}
            />
            <div className="form-text mb-3">JPG or PNG, up to 5 MB.</div>

            <button className="btn btn-outline-primary" type="submit" disabled={imageLoading}>
              {imageLoading ? "Uploading…" : "Save photo"}
            </button>
          </form>

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label" htmlFor="profile-name">
                Name
              </label>
              <input
                id="profile-name"
                name="name"
                className="form-control"
                autoComplete="name"
                maxLength={150}
                required
                value={form.name}
                onChange={updateField}
              />
            </div>

            <div className="mb-4">
              <label className="form-label" htmlFor="profile-phone">
                Phone number
              </label>
              <input
                id="profile-phone"
                name="phone"
                className="form-control"
                type="tel"
                autoComplete="tel"
                maxLength={30}
                value={form.phone}
                onChange={updateField}
              />
            </div>

            <h2 className="h5 mb-1">Change password</h2>
            <p className="small text-secondary mb-3">
              To change your password, enter your old password first, then your new password.
            </p>

            <div className="mb-3">
              <label className="form-label" htmlFor="profile-old-password">
                Current password
              </label>
              <div className="input-group">
                <input
                  id="profile-old-password"
                  name="oldPassword"
                  className="form-control profile-password-input"
                  type={showOldPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={form.oldPassword}
                  onChange={updateField}
                />
                <button
                  className="btn btn-outline-secondary"
                  type="button"
                  aria-label={showOldPassword ? "Hide old password" : "Show old password"}
                  aria-pressed={showOldPassword}
                  onClick={() => setShowOldPassword((visible) => !visible)}
                >
                  <PasswordVisibilityIcon visible={showOldPassword} />
                </button>
              </div>
            </div>

            <div className="mb-4">
              <label className="form-label" htmlFor="profile-new-password">
                New password
              </label>
              <div className="input-group">
                <input
                  id="profile-new-password"
                  name="newPassword"
                  className="form-control profile-password-input"
                  type={showNewPassword ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={100}
                  value={form.newPassword}
                  onChange={updateField}
                />
                <button
                  className="btn btn-outline-secondary"
                  type="button"
                  aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                  aria-pressed={showNewPassword}
                  onClick={() => setShowNewPassword((visible) => !visible)}
                >
                  <PasswordVisibilityIcon visible={showNewPassword} />
                </button>
              </div>
              <div className="form-text">Use at least 8 characters.</div>
            </div>

            <button className="btn btn-primary w-100" type="submit" disabled={loading}>
              {loading ? "Saving…" : "Save changes"}
            </button>
          </form>
          {sellerPayoutAvailable && (
            <form onSubmit={handlePayoutSubmit} className="border-top pt-4 mt-4">
              <h2 className="h5 mb-3">Seller payout details</h2>

              {payoutError && <div className="alert alert-danger">{payoutError}</div>}
              {payoutSuccess && <div className="alert alert-success">{payoutSuccess}</div>}

              <div className="mb-3">
                <label className="form-label" htmlFor="payout-method">Payout method</label>
                <select
                  id="payout-method"
                  name="payoutMethod"
                  className="form-select"
                  value={payoutForm.payoutMethod}
                  onChange={updatePayoutField}
                  required
                >
                  <option value="">Choose a payout method</option>
                  <option value="KBZPay">KBZPay</option>
                  <option value="WavePay">WavePay</option>
                  <option value="Bank Transfer">Bank transfer</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="mb-3">
                <label className="form-label" htmlFor="payout-account-name">Account name</label>
                <input
                  id="payout-account-name"
                  name="payoutAccountName"
                  className="form-control"
                  value={payoutForm.payoutAccountName}
                  onChange={updatePayoutField}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label" htmlFor="payout-account-number">Account number</label>
                <input
                  id="payout-account-number"
                  name="payoutAccountNumber"
                  className="form-control"
                  value={payoutForm.payoutAccountNumber}
                  onChange={updatePayoutField}
                  required
                />
              </div>

              <button className="btn btn-primary" type="submit" disabled={payoutLoading}>
                {payoutLoading ? "Saving…" : "Save payout details"}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}

function PasswordVisibilityIcon({ visible }) {
  return visible ? (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3l18 18" />
      <path d="M10.6 10.6a2 2 0 002.8 2.8" />
      <path d="M9.9 5.2A10.8 10.8 0 0112 5c5 0 8.5 4.2 9.5 7-.4 1.1-1.2 2.4-2.4 3.6" />
      <path d="M6.2 6.2C4.3 7.4 3 9.5 2.5 12c1 2.8 4.5 7 9.5 7 1 0 2-.2 2.9-.5" />
    </svg>
  ) : (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
