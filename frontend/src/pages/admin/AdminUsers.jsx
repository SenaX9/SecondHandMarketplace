import { useEffect, useMemo, useState } from "react";
import { adminApi } from "../../api/adminApi";

const emptyImages = { front: "", back: "" };

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [nrcImages, setNrcImages] = useState(emptyImages);
  const [imageLoading, setImageLoading] = useState(false);

  async function loadUsers() {
    setLoading(true);
    setError("");

    try {
      const response = await adminApi.getPendingSellerApplications();
      setUsers(Array.isArray(response.data) ? response.data : []);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.response?.data?.detail ||
          requestError.message ||
          "Could not load seller applications."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    return () => {
      Object.values(nrcImages).forEach((imageUrl) => {
        if (imageUrl) URL.revokeObjectURL(imageUrl);
      });
    };
  }, [nrcImages]);

  const filteredUsers = useMemo(() => {
    const searchText = search.toLowerCase();

    return users.filter((user) =>
      [
        user.name,
        user.email,
        user.phone,
        user.nrcNumber,
        user.city,
        user.township,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(searchText)
    );
  }, [users, search]);

  async function viewApplication(user) {
    setError("");
    setSelectedUser(user);
    setNrcImages(emptyImages);
    setImageLoading(true);

    try {
      const [frontResult, backResult] = await Promise.all([
        adminApi.getSellerNrcImage(user.id, "front"),
        adminApi.getSellerNrcImage(user.id, "back"),
      ]);

      setNrcImages({
        front: URL.createObjectURL(frontResult.data),
        back: URL.createObjectURL(backResult.data),
      });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.response?.data?.detail ||
          "Could not load both NRIC images."
      );
      setSelectedUser(null);
    } finally {
      setImageLoading(false);
    }
  }

  function closeApplication() {
    setSelectedUser(null);
    setNrcImages(emptyImages);
  }

  async function approveSeller(userId) {
    setError("");
    setSuccess("");

    try {
      await adminApi.approveSeller(userId);
      setSuccess("Seller application approved.");

      if (selectedUser?.id === userId) {
        closeApplication();
      }

      await loadUsers();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.response?.data?.detail ||
          requestError.message ||
          "Could not approve this seller."
      );
    }
  }

  async function rejectSeller(userId) {
  const confirmed = window.confirm(
    "Reject this application and permanently clear its NRIC images and seller details?"
  );

  if (!confirmed) return;

  setError("");
  setSuccess("");

  try {
    await adminApi.rejectSeller(userId);
    setSuccess("Application rejected and seller application details cleared.");

    if (selectedUser?.id === userId) {
      closeApplication();
    }

    await loadUsers();
  } catch (requestError) {
    setError(
      requestError.response?.data?.message ||
        requestError.response?.data?.detail ||
        requestError.message ||
        "Could not reject this application."
    );
  }
}

  return (
    <>
      <div className="mb-4">
        <h1 className="h3 mb-1">Seller Applications</h1>
        <p className="text-secondary mb-0">
          Review applicant details and both NRIC images before approval.
        </p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card shadow-sm">
        <div className="card-header bg-white fw-semibold">
          Pending seller applications
        </div>

        <div className="card-body">
          <div className="row g-2 mb-3">
            <div className="col-md-9">
              <input
                className="form-control"
                placeholder="Search name, email, NRIC, city, or township"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <div className="col-md-3">
              <button
                className="btn btn-outline-primary w-100"
                type="button"
                onClick={loadUsers}
                disabled={loading}
              >
                Refresh
              </button>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Contact</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Review</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5" className="text-center py-4">
                      Loading applications…
                    </td>
                  </tr>
                ) : filteredUsers.length > 0 ? (
                  filteredUsers.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <div className="fw-semibold">{user.name}</div>
                        <div className="small text-secondary">
                          User #{user.id}
                        </div>
                      </td>
                      <td>
                        <div>{user.email}</div>
                        <div className="small text-secondary">
                          {user.phone || "No phone provided"}
                        </div>
                      </td>
                      <td>
                        {[user.township, user.city].filter(Boolean).join(", ") ||
                          "—"}
                      </td>
                      <td>
                        <span className="badge text-bg-warning">PENDING</span>
                      </td>
                      <td>
                        <div className="d-flex flex-wrap gap-2">
                          <button
                            className="btn btn-sm btn-outline-primary"
                            type="button"
                            onClick={() => viewApplication(user)}
                          >
                            Review details
                          </button>
                          <button
                            className="btn btn-sm btn-success"
                            type="button"
                            onClick={() => approveSeller(user.id)}
                          >
                            Approve
                          </button>
                          <button
                          className="btn btn-sm btn-outline-danger"
                          type="button"
                          onClick={() => rejectSeller(user.id)}
                        >
                          Reject & clear
                        </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="text-center text-secondary py-4">
                      No pending applications found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {selectedUser && (
        <>
          <div className="modal-backdrop fade show" onClick={closeApplication} />
          <div
            className="modal fade show d-block"
            role="dialog"
            aria-modal="true"
            aria-labelledby="seller-application-title"
          >
            <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
              <div className="modal-content">
                <div className="modal-header">
                  <div>
                    <h2
                      className="modal-title fs-5"
                      id="seller-application-title"
                    >
                      Seller application
                    </h2>
                    <div className="small text-secondary">
                      {selectedUser.name} · {selectedUser.email}
                    </div>
                  </div>
                  <button
                    className="btn-close"
                    type="button"
                    aria-label="Close"
                    onClick={closeApplication}
                  />
                </div>

                <div className="modal-body">
                  <h3 className="h6">Applicant details</h3>
                  <dl className="row">
                    <dt className="col-sm-4">Phone</dt>
                    <dd className="col-sm-8">{selectedUser.phone || "—"}</dd>

                    <dt className="col-sm-4">NRIC number</dt>
                    <dd className="col-sm-8">{selectedUser.nrcNumber || "—"}</dd>

                    <dt className="col-sm-4">City and township</dt>
                    <dd className="col-sm-8">
                      {[selectedUser.township, selectedUser.city]
                        .filter(Boolean)
                        .join(", ") || "—"}
                    </dd>
                  </dl>

                  <hr />

                  <h3 className="h6">Payout details</h3>
                  <dl className="row">
                    <dt className="col-sm-4">Payout method</dt>
                    <dd className="col-sm-8">
                      {selectedUser.payoutMethod || "—"}
                    </dd>

                    <dt className="col-sm-4">Account name</dt>
                    <dd className="col-sm-8">
                      {selectedUser.payoutAccountName || "—"}
                    </dd>

                    <dt className="col-sm-4">Account number</dt>
                    <dd className="col-sm-8">
                      {selectedUser.payoutAccountNumber || "—"}
                    </dd>
                  </dl>

                  <hr />

                  <h3 className="h6">Seller terms</h3>
                  <p className="small">
                    {selectedUser.sellerTermsAcceptedAt
                      ? `Accepted on ${new Date(
                          selectedUser.sellerTermsAcceptedAt
                        ).toLocaleString()}`
                      : "Acceptance record not available."}
                  </p>

                  <hr />

                  <h3 className="h6 mb-3">NRIC images</h3>

                  {imageLoading ? (
                    <div className="text-center py-5">
                      <span className="spinner-border text-primary" />
                      <p className="text-secondary mt-2 mb-0">
                        Loading documents…
                      </p>
                    </div>
                  ) : (
                    <div className="row g-3">
                      <div className="col-md-6">
                        <div className="fw-semibold mb-2">Front</div>
                        {nrcImages.front ? (
                          <img
                            src={nrcImages.front}
                            alt={`Front of ${selectedUser.name}'s NRIC`}
                            className="img-fluid rounded border"
                          />
                        ) : (
                          <div className="alert alert-warning">
                            Front image unavailable.
                          </div>
                        )}
                      </div>

                      <div className="col-md-6">
                        <div className="fw-semibold mb-2">Back</div>
                        {nrcImages.back ? (
                          <img
                            src={nrcImages.back}
                            alt={`Back of ${selectedUser.name}'s NRIC`}
                            className="img-fluid rounded border"
                          />
                        ) : (
                          <div className="alert alert-warning">
                            Back image unavailable.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="modal-footer">
                  <button
                    className="btn btn-secondary"
                    type="button"
                    onClick={closeApplication}
                  >
                    Close
                  </button>
                  <button
                    className="btn btn-success"
                    type="button"
                    onClick={() => approveSeller(selectedUser.id)}
                  >
                    Approve seller
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
