/**
 * BookingsPage — `/bookings` page (protected by ProtectedRoute).
 *
 * Renders the static bookings heading and subtitle matching `views/store/bookings.ejs`.
 */
function BookingsPage() {
  return (
    <main style={{ maxWidth: "56rem", margin: "0 auto", padding: "2.5rem 1rem" }}>
      <h1
        style={{
          fontSize: "1.5rem",
          fontWeight: 800,
          color: "var(--slate-900)",
          margin: "0 0 1rem",
        }}
      >
        Your Bookings
      </h1>
      <p style={{ fontSize: "0.875rem", color: "var(--slate-500)", margin: 0 }}>
        Manage your upcoming stays and reservations.
      </p>
    </main>
  );
}

export default BookingsPage;
