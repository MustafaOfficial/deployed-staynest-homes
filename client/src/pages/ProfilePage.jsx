import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { clearAuth, setAuth, updateUser } from "../store/authSlice.js";
import styles from "./ProfilePage.module.css";

/**
 * ProfilePage — `/profile` page (protected by ProtectedRoute).
 *
 * Displays the logged-in user's details from Redux auth state (avatar initials,
 * full name, email, phone, and role), shows an activity summary using Redux
 * favourites and existing bookings/host-homes API endpoints, houses the Logout
 * button, and lets guest accounts upgrade to a Host account.
 */
function ProfilePage() {
  // dispatch updates Redux auth state; navigate redirects after logout or host upgrade
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Read the logged-in user, active UI mode, and favourites count from Redux
  const user = useSelector((state) => state.auth.user);
  const viewMode = useSelector((state) => state.auth.viewMode);
  const favouritesCount = useSelector((state) => state.favourites.items.length);
  const favouritesLoaded = useSelector((state) => state.favourites.loaded);

  // Role flags control which badges, activity stats, and actions are displayed
  const isGuest = user?.role === "guest";
  const isHost = user?.role === "host";

  // Build friendly display values from the user object (with safe fallbacks)
  const fullName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    "StayNest User";
  const initials =
    ((user?.firstName?.[0] || "") + (user?.lastName?.[0] || "")).toUpperCase() ||
    "U";
  const roleLabel = isHost ? "Host" : "Guest";

  // Activity summary counts fetched from existing backend endpoints.
  // null = still loading, number = loaded count, "—" = fetch failed.
  const [bookingsCount, setBookingsCount] = useState(null);
  const [hostedHomesCount, setHostedHomesCount] = useState(null);

  // Tracks when the logout request is in flight to prevent duplicate clicks
  const [loggingOut, setLoggingOut] = useState(false);

  // Controls the "Become a Host" confirmation modal, request loading state, and inline errors
  const [showBecomeHostModal, setShowBecomeHostModal] = useState(false);
  const [upgrading, setUpgrading] = useState(false);
  const [upgradeError, setUpgradeError] = useState("");

  // Controls the toggleable "Edit Profile" form, inputs, loading flag, and feedback banners
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");

  // Controls the toggleable "Change Password" form, inputs, loading flag, and feedback banners
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmNewPassword: "",
  });
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  // Fetch booking count (and hosted homes count for hosts) from existing API endpoints.
  // Uses an ignore flag so late responses after unmount or an account/role change
  // cannot overwrite fresh state.
  useEffect(() => {
    if (!user?._id) {
      return;
    }

    let ignore = false;

    // Reusable helper using plain async/await + try/catch to fetch an array from
    // an endpoint and return its length (or "—" if the request fails).
    async function fetchCount(url, key) {
      try {
        const res = await fetch(url);
        if (!res.ok) {
          return "—";
        }
        const data = await res.json().catch(() => ({}));
        return Array.isArray(data[key]) ? data[key].length : 0;
      } catch {
        return "—";
      }
    }

    async function loadActivityCounts() {
      // Reset to loading state ("...") whenever the user or host role changes
      setBookingsCount(null);
      if (isHost) {
        setHostedHomesCount(null);
      }

      // Fetch the logged-in user's bookings count
      const nextBookingsCount = await fetchCount("/api/bookings", "bookings");
      if (!ignore) {
        setBookingsCount(nextBookingsCount);
      }

      // Only hosts have listings, so skip /api/host/homes for guest accounts
      if (isHost) {
        const nextHostedHomesCount = await fetchCount("/api/host/homes", "homes");
        if (!ignore) {
          setHostedHomesCount(nextHostedHomesCount);
        }
      }
    }

    loadActivityCounts();

    // Cleanup ignores any late response if the component unmounts or user/role changes
    return () => {
      ignore = true;
    };
  }, [user?._id, isHost]);

  // Opens the Edit Profile form pre-filled with the current Redux user values
  function openEditProfile() {
    setProfileForm({
      firstName: user?.firstName || "",
      lastName: user?.lastName || "",
      phone: user?.phone || "",
    });
    setProfileError("");
    setProfileSuccess("");
    setIsEditingProfile(true);
  }

  // Closes the Edit Profile form unless a save request is currently in flight
  function cancelEditProfile() {
    if (savingProfile) {
      return;
    }

    setProfileError("");
    setIsEditingProfile(false);
  }

  // Updates the controlled Edit Profile form field that changed
  function handleProfileFieldChange(e) {
    const { name, value } = e.target;
    setProfileForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  // Sends PATCH /api/auth/profile with the updated fields, refreshes Redux with
  // updateUser (preserving a host's active viewMode), and shows inline feedback.
  async function handleSaveProfile(e) {
    e.preventDefault();
    if (savingProfile) {
      return;
    }

    setSavingProfile(true);
    setProfileError("");
    setProfileSuccess("");

    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileForm),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.user) {
        setProfileError(
          data?.errors?.[0]?.msg ||
            data?.message ||
            "Could not update profile. Please try again.",
        );
        setSavingProfile(false);
        return;
      }

      // Update Redux with the saved user object without resetting a host's viewMode
      dispatch(updateUser(data.user));
      setProfileSuccess(data.message || "Profile updated successfully.");
      setIsEditingProfile(false);
      setSavingProfile(false);
    } catch {
      setProfileError("Network error. Please try again.");
      setSavingProfile(false);
    }
  }

  // Opens the Change Password form with empty fields and clears stale messages
  function openChangePassword() {
    setPasswordForm({
      currentPassword: "",
      newPassword: "",
      confirmNewPassword: "",
    });
    setPasswordError("");
    setPasswordSuccess("");
    setIsChangingPassword(true);
  }

  // Closes and resets the Change Password form unless an update is currently in flight
  function cancelChangePassword() {
    if (savingPassword) {
      return;
    }

    setPasswordForm({
      currentPassword: "",
      newPassword: "",
      confirmNewPassword: "",
    });
    setPasswordError("");
    setIsChangingPassword(false);
  }

  // Updates the controlled Change Password form field that changed
  function handlePasswordFieldChange(e) {
    const { name, value } = e.target;
    setPasswordForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  // Sends PATCH /api/auth/password to verify the current password and save a new hash
  async function handleChangePassword(e) {
    e.preventDefault();
    if (savingPassword) {
      return;
    }

    setSavingPassword(true);
    setPasswordError("");
    setPasswordSuccess("");

    try {
      const res = await fetch("/api/auth/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(passwordForm),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setPasswordError(
          data?.errors?.[0]?.msg ||
            data?.message ||
            "Could not update password. Please try again.",
        );
        setSavingPassword(false);
        return;
      }

      // Clear password inputs from state right away after a successful update
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmNewPassword: "",
      });
      setPasswordSuccess(data?.message || "Password updated successfully.");
      setIsChangingPassword(false);
      setSavingPassword(false);
    } catch {
      setPasswordError("Network error. Please try again.");
      setSavingPassword(false);
    }
  }

  // Opens the confirmation dialog and clears any error left over from an earlier attempt
  function openBecomeHostModal() {
    setUpgradeError("");
    setShowBecomeHostModal(true);
  }

  // Closes the confirmation dialog unless an upgrade request is currently in flight
  function closeBecomeHostModal() {
    if (upgrading) {
      return;
    }

    setShowBecomeHostModal(false);
    setUpgradeError("");
  }

  // Calls PATCH /api/auth/become-host to permanently upgrade the guest account to a host,
  // refreshes Redux auth state (which also switches viewMode to "host"), and navigates to
  // /host/host-home-list so the new host lands directly on their listings page.
  async function handleConfirmBecomeHost() {
    if (upgrading) {
      return;
    }

    setUpgrading(true);
    setUpgradeError("");

    try {
      const res = await fetch("/api/auth/become-host", { method: "PATCH" });
      let data = null;
      try {
        data = await res.json();
      } catch {
        // Ignore invalid/empty JSON so the fallback message below is shown
      }

      if (!res.ok || !data?.user) {
        setUpgradeError(
          data?.message || "Could not upgrade your account. Please try again.",
        );
        setUpgrading(false);
        return;
      }

      // Update Redux with the upgraded user object (role: "host"); setAuth also sets viewMode to "host"
      dispatch(setAuth({ isLoggedIn: true, user: data.user }));
      setShowBecomeHostModal(false);
      navigate("/host/host-home-list");
    } catch {
      setUpgradeError("Network error. Please try again.");
      setUpgrading(false);
    }
  }

  // Logs the user out: asks Express to destroy the session, clears Redux auth
  // state (which also resets favourites via favouritesSlice), and navigates to /login.
  async function handleLogout() {
    if (loggingOut) {
      return;
    }

    setLoggingOut(true);

    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors so we still clear local state and never leave the user stuck
    }

    dispatch(clearAuth());
    navigate("/login");
  }

  return (
    <main className={styles.main}>
      <div className={styles.card}>
        {/* Profile header showing initials avatar, full name, email, and role/mode badges */}
        <header className={styles.header}>
          <div className={styles.avatar} aria-hidden="true">
            {initials}
          </div>

          <div className={styles.identity}>
            <h1 className={styles.title}>{fullName}</h1>
            <p className={styles.email}>{user?.email}</p>

            <div className={styles.badges}>
              <span
                className={`${styles.roleBadge} ${
                  isHost ? styles.roleBadgeHost : styles.roleBadgeGuest
                }`}
              >
                {roleLabel} Account
              </span>

              {/* Hosts can toggle between Host and Traveller UI modes in the navbar */}
              {isHost && (
                <span className={styles.modeBadge}>
                  {viewMode === "host" ? "Host Mode" : "Traveller Mode"}
                </span>
              )}
            </div>
          </div>
        </header>

        {/* Activity summary cards reading favourites from Redux and counts from existing APIs */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Activity Summary</h2>
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <span className={styles.statValue}>
                {favouritesLoaded ? favouritesCount : "..."}
              </span>
              <span className={styles.statLabel}>Favourites</span>
            </div>

            <div className={styles.statCard}>
              <span className={styles.statValue}>
                {bookingsCount === null ? "..." : bookingsCount}
              </span>
              <span className={styles.statLabel}>Bookings</span>
            </div>

            {/* Hosted Homes card is only relevant for host accounts */}
            {isHost && (
              <div className={styles.statCard}>
                <span className={styles.statValue}>
                  {hostedHomesCount === null ? "..." : hostedHomesCount}
                </span>
                <span className={styles.statLabel}>Hosted Homes</span>
              </div>
            )}
          </div>
        </section>

        {/* Account details section: toggles between read-only view and Edit Profile form */}
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Account Details</h2>

            {/* Hide the toggle button while the edit form is open */}
            {!isEditingProfile && (
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={openEditProfile}
              >
                Edit Profile
              </button>
            )}
          </div>

          {/* Inline success banner shown after saving profile edits */}
          {profileSuccess && (
            <p className={styles.successBanner} role="status">
              {profileSuccess}
            </p>
          )}

          {isEditingProfile ? (
            <form
              className={styles.inlineForm}
              onSubmit={handleSaveProfile}
              noValidate
            >
              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor="profile-firstName">
                  First Name
                </label>
                <input
                  id="profile-firstName"
                  name="firstName"
                  type="text"
                  className={styles.fieldInput}
                  value={profileForm.firstName}
                  onChange={handleProfileFieldChange}
                  required
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor="profile-lastName">
                  Last Name
                </label>
                <input
                  id="profile-lastName"
                  name="lastName"
                  type="text"
                  className={styles.fieldInput}
                  value={profileForm.lastName}
                  onChange={handleProfileFieldChange}
                  required
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor="profile-email">
                  Email
                </label>
                <input
                  id="profile-email"
                  type="email"
                  className={styles.fieldInput}
                  value={user?.email || ""}
                  disabled
                />
                <span className={styles.fieldHint}>
                  Email cannot be changed here.
                </span>
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor="profile-phone">
                  Phone Number
                </label>
                <input
                  id="profile-phone"
                  name="phone"
                  type="tel"
                  className={styles.fieldInput}
                  value={profileForm.phone}
                  onChange={handleProfileFieldChange}
                  placeholder="10 to 15 digits"
                  required
                />
              </div>

              {/* Inline error banner shown when validation or the API call fails */}
              {profileError && (
                <p className={styles.formError} role="alert">
                  {profileError}
                </p>
              )}

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={cancelEditProfile}
                  disabled={savingProfile}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={styles.confirmButton}
                  disabled={savingProfile}
                >
                  {savingProfile ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          ) : (
            <dl className={styles.detailsList}>
              <div className={styles.detailRow}>
                <dt className={styles.detailLabel}>First Name</dt>
                <dd className={styles.detailValue}>
                  {user?.firstName || "Not provided"}
                </dd>
              </div>
              <div className={styles.detailRow}>
                <dt className={styles.detailLabel}>Last Name</dt>
                <dd className={styles.detailValue}>
                  {user?.lastName || "Not provided"}
                </dd>
              </div>
              <div className={styles.detailRow}>
                <dt className={styles.detailLabel}>Email</dt>
                <dd className={styles.detailValue}>
                  {user?.email || "Not provided"}
                </dd>
              </div>
              <div className={styles.detailRow}>
                <dt className={styles.detailLabel}>Phone Number</dt>
                <dd className={styles.detailValue}>
                  {user?.phone || "Not provided"}
                </dd>
              </div>
              <div className={styles.detailRow}>
                <dt className={styles.detailLabel}>Account Role</dt>
                <dd className={styles.detailValue}>{roleLabel}</dd>
              </div>
            </dl>
          )}
        </section>

        {/* Security section: toggles a Change Password form calling PATCH /api/auth/password */}
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Security</h2>

            {/* Hide the toggle button while the password form is open */}
            {!isChangingPassword && (
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={openChangePassword}
              >
                Change Password
              </button>
            )}
          </div>

          {/* Inline success banner shown after changing the password */}
          {passwordSuccess && (
            <p className={styles.successBanner} role="status">
              {passwordSuccess}
            </p>
          )}

          {isChangingPassword ? (
            <form
              className={styles.inlineForm}
              onSubmit={handleChangePassword}
              noValidate
            >
              <div className={styles.fieldGroup}>
                <label
                  className={styles.fieldLabel}
                  htmlFor="profile-currentPassword"
                >
                  Current Password
                </label>
                <input
                  id="profile-currentPassword"
                  name="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  className={styles.fieldInput}
                  value={passwordForm.currentPassword}
                  onChange={handlePasswordFieldChange}
                  required
                />
              </div>

              <div className={styles.fieldGroup}>
                <label
                  className={styles.fieldLabel}
                  htmlFor="profile-newPassword"
                >
                  New Password
                </label>
                <input
                  id="profile-newPassword"
                  name="newPassword"
                  type="password"
                  autoComplete="new-password"
                  placeholder="At least 5 characters"
                  className={styles.fieldInput}
                  value={passwordForm.newPassword}
                  onChange={handlePasswordFieldChange}
                  required
                />
              </div>

              <div className={styles.fieldGroup}>
                <label
                  className={styles.fieldLabel}
                  htmlFor="profile-confirmNewPassword"
                >
                  Confirm New Password
                </label>
                <input
                  id="profile-confirmNewPassword"
                  name="confirmNewPassword"
                  type="password"
                  autoComplete="new-password"
                  className={styles.fieldInput}
                  value={passwordForm.confirmNewPassword}
                  onChange={handlePasswordFieldChange}
                  required
                />
              </div>

              {/* Inline error banner shown if validation or the API call fails */}
              {passwordError && (
                <p className={styles.formError} role="alert">
                  {passwordError}
                </p>
              )}

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={cancelChangePassword}
                  disabled={savingPassword}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={styles.confirmButton}
                  disabled={savingPassword}
                >
                  {savingPassword ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          ) : (
            <p className={styles.sectionHint}>
              Update your password to keep your account secure.
            </p>
          )}
        </section>

        {/* Account actions section holding Become a Host (guests only) and Logout */}
        <div className={styles.actions}>
          {isGuest && (
            <button
              type="button"
              className={styles.becomeHostButton}
              onClick={openBecomeHostModal}
            >
              Become a Host
            </button>
          )}

          <button
            type="button"
            className={styles.logoutButton}
            onClick={handleLogout}
            disabled={loggingOut}
          >
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </div>

      {/* Confirmation dialog shown before upgrading a guest account to a host account */}
      {showBecomeHostModal && (
        <div className={styles.modalBackdrop} onClick={closeBecomeHostModal}>
          {/* Stop click events from bubbling to the backdrop so clicking inside keeps it open */}
          <div
            className={styles.modalCard}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="become-host-title" className={styles.modalTitle}>
              Become a Host
            </h2>
            <p className={styles.modalText}>
              Switch your account to a Host account? You&apos;ll be able to list
              homes and manage bookings, and you can switch back to Traveller
              mode anytime.
            </p>

            {/* Inline error banner shown if the upgrade API call fails */}
            {upgradeError && (
              <p className={styles.modalError} role="alert">
                {upgradeError}
              </p>
            )}

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.cancelButton}
                onClick={closeBecomeHostModal}
                disabled={upgrading}
              >
                Cancel
              </button>
              <button
                type="button"
                className={styles.confirmButton}
                onClick={handleConfirmBecomeHost}
                disabled={upgrading}
              >
                {upgrading ? "Upgrading..." : "Yes, become a host"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default ProfilePage;
