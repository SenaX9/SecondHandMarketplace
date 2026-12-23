import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router";
import { sellerApi } from "../api/sellerApi";
import BackLink from "../components/BackLink";
import LocationFields from "../components/LocationFields";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

export default function ApplySeller() {
  const [form, setForm] = useState({
    nrcNumber: "",
    city: "",
    township: "",
    payoutMethod: "",
    payoutAccountName: "",
    payoutAccountNumber: "",
    acceptedTerms: false,
  });
  const [nrcImageFront, setNrcImageFront] = useState(null);
  const [nrcImageBack, setNrcImageBack] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [applicationStatus, setApplicationStatus] = useState(null);
  const [checkingStatus, setCheckingStatus] = useState(true);

  const isLoggedIn = Boolean(sessionStorage.getItem("email"));

  let user = {};

  try {
    user = JSON.parse(sessionStorage.getItem("user") || "{}");
  } catch {
    user = {};
  }

  const isAdmin = user.role === "ADMIN";

  useEffect(() => {
    let active = true;

    async function loadApplicationStatus() {
      if (!isLoggedIn || isAdmin) {
        setCheckingStatus(false);
        return;
      }

      try {
        const response = await sellerApi.getApplicationStatus();

        if (active) {
          setApplicationStatus(response.data);
        }
      } catch (requestError) {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              requestError.response?.data?.detail ||
              "Could not check your seller application status."
          );
        }
      } finally {
        if (active) {
          setCheckingStatus(false);
        }
      }
    }

    loadApplicationStatus();

    return () => {
      active = false;
    };
  }, [isLoggedIn, isAdmin]);

  function updateField(event) {
    const { name, value, checked, type } = event.target;

    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function updateLocationField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  function validateImage(file, side) {
    if (!file) {
      return `Please choose the ${side.toLowerCase()} NRIC image.`;
    }

    if (!allowedTypes.includes(file.type)) {
      return `${side} image must be a JPEG, PNG, or WebP file.`;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      return `${side} image must be 5 MB or smaller.`;
    }

    return "";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const frontError = validateImage(nrcImageFront, "Front");
    const backError = validateImage(nrcImageBack, "Back");

    if (frontError || backError) {
      setError(frontError || backError);
      return;
    }

    const formData = new FormData();
    formData.append("nrcNumber", form.nrcNumber.trim());
    formData.append("city", form.city.trim());
    formData.append("township", form.township.trim());
    formData.append("payoutMethod", form.payoutMethod);
    formData.append("payoutAccountName", form.payoutAccountName.trim());
    formData.append("payoutAccountNumber", form.payoutAccountNumber.trim());
    formData.append("acceptedTerms", String(form.acceptedTerms));
    formData.append("nrcImageFront", nrcImageFront);
    formData.append("nrcImageBack", nrcImageBack);

    setLoading(true);

    try {
      await sellerApi.apply(formData);

      setApplicationStatus({ applied: true, approved: false });
    } catch (requestError) {
      const status = requestError.response?.status;
      const data = requestError.response?.data;

      if (status === 409) {
        setApplicationStatus({ applied: true, approved: false });
        setError("");
      } else {
        setError(
          data?.message ||
            data?.detail ||
            (typeof data === "string"
              ? data
              : "Could not submit your application.")
        );
      }
    } finally {
      setLoading(false);
    }
  }

  if (!isLoggedIn) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: "/seller/apply" }}
      />
    );
  }

  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  if (checkingStatus) {
    return (
      <main className="container py-5 text-center">
        <span className="spinner-border text-primary" />
        <p className="text-secondary mt-3">Checking seller application…</p>
      </main>
    );
  }

  if (applicationStatus?.applied) {
    return (
      <main className="container py-5">
        <div className="card border-0 shadow-sm mx-auto" style={{ maxWidth: 620 }}>
          <div className="card-body p-4 p-md-5 text-center">
            <div className="display-5 text-success mb-3">
              {applicationStatus.approved ? "✓" : "…"}
            </div>
            <h1 className="h3">
              {applicationStatus.approved
                ? "Seller application approved"
                : "Application complete"}
            </h1>
            <p className="text-secondary">
              {applicationStatus.approved
                ? "Your seller account is approved. You can manage your listings now."
                : "Your application is pending. Please wait for admin approval."}
            </p>
            {applicationStatus.approved ? (
              <Link className="btn btn-primary" to="/my-listings">
                Open My Listings
              </Link>
            ) : (
              <BackLink to="/" label="Back to marketplace" className="btn btn-outline-primary" />
            )}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="container py-5">
      <div className="mb-4">
        <BackLink to="/" label="Back to marketplace" className="text-secondary" />
      </div>

      <div className="card border-0 shadow-sm mx-auto" style={{ maxWidth: 760 }}>
        <div className="card-body p-4 p-md-5">
          <h1 className="h3 mb-2">Apply to become a seller</h1>
          <p className="text-secondary mb-4">
            Submit your details for admin review. You can create listings after
            your application is approved.
          </p>

          {error && <div className="alert alert-danger">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label" htmlFor="nrcNumber">
                NRIC number
              </label>
              <input
                id="nrcNumber"
                name="nrcNumber"
                className="form-control"
                value={form.nrcNumber}
                onChange={updateField}
                maxLength={50}
                required
              />
            </div>

            <div className="mb-3">
              <LocationFields
                idPrefix="seller-application"
                city={form.city}
                township={form.township}
                onCityChange={(value) => updateLocationField("city", value)}
                onTownshipChange={(value) =>
                  updateLocationField("township", value)
                }
              />
            </div>

            <div className="row g-3 mb-3">
              <div className="col-md-6">
                <label className="form-label" htmlFor="nrcImageFront">
                  NRIC image — front
                </label>
                <input
                  id="nrcImageFront"
                  className="form-control"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) =>
                    setNrcImageFront(event.target.files?.[0] || null)
                  }
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label" htmlFor="nrcImageBack">
                  NRIC image — back
                </label>
                <input
                  id="nrcImageBack"
                  className="form-control"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) =>
                    setNrcImageBack(event.target.files?.[0] || null)
                  }
                  required
                />
              </div>
            </div>

            <div className="form-text mb-4">
              Choose clear images. JPEG, PNG, and WebP are supported; each
              image must be 5 MB or smaller. These documents are for admin
              review.
            </div>

            <h2 className="h5 mb-3">Payout details</h2>

            <div className="mb-3">
              <label className="form-label" htmlFor="payoutMethod">
                Payout method
              </label>
              <select
                id="payoutMethod"
                name="payoutMethod"
                className="form-select"
                value={form.payoutMethod}
                onChange={updateField}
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
              <label className="form-label" htmlFor="payoutAccountName">
                Account name
              </label>
              <input
                id="payoutAccountName"
                name="payoutAccountName"
                className="form-control"
                value={form.payoutAccountName}
                onChange={updateField}
                maxLength={150}
                required
              />
            </div>

            <div className="mb-4">
              <label className="form-label" htmlFor="payoutAccountNumber">
                Account number
              </label>
              <input
                id="payoutAccountNumber"
                name="payoutAccountNumber"
                className="form-control"
                value={form.payoutAccountNumber}
                onChange={updateField}
                maxLength={100}
                required
              />
            </div>

            <div className="form-check mb-4">
              <input
                id="acceptedTerms"
                name="acceptedTerms"
                className="form-check-input"
                type="checkbox"
                checked={form.acceptedTerms}
                onChange={updateField}
                required
              />
              <label className="form-check-label" htmlFor="acceptedTerms">
                စည်းကမ်းချက်များကို လက်ခံပါသည်။ Escrow စည်းမျဉ်းများကို
                လိုက်နာမည်၊ ပစ္စည်းအခြေအနေကို မှန်ကန်စွာ ဖော်ပြမည်၊ scam သို့မဟုတ်
                fake listing တင်ပါက အကောင့်ပိတ်ခြင်းနှင့် ငွေထိန်းသိမ်းခြင်း
                ပြုလုပ်နိုင်ကြောင်း သဘောတူပါသည်။
              </label>
            </div>

            <button
              className="btn btn-primary w-100"
              type="submit"
              disabled={loading}
            >
              {loading ? "Submitting…" : "Submit seller application"}
            </button>
          </form>

          <p className="small text-secondary mt-3 mb-0">
            Your NRIC and payout details are submitted for application review
            and should not appear on public listings.
          </p>
        </div>
      </div>
    </main>
  );
}
