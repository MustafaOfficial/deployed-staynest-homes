import { useState } from "react";
import { useForm } from "react-hook-form";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { setAuth } from "../store/authSlice.js";
// Shared form CSS Module created in Step 6.1
import styles from "../styles/Form.module.css";

/**
 * Login page (/login).
 *
 * - Step 6.2: Static JSX markup matching `views/auth/login.ejs`
 * - Step 6.3: React Hook Form (`useForm`) required-field validation
 * - Step 6.4: Sends credentials to POST /api/auth/login, displays server errors
 *   in the red alert box on failure, or updates Redux auth state and redirects
 *   to /home on success.
 */
function LoginPage() {
  // Store error messages returned by POST /api/auth/login (e.g. "Invalid email or password")
  const [serverErrors, setServerErrors] = useState([]);

  // dispatch updates Redux auth state so Navbar switches links right away;
  // navigate redirects to /home without a full page reload
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const demoEmail = "demo.host@staynest.com";
  const demoPassword = "demohost981";

  const guestEmail = "demo.guest@staynest.com";
  const guestPassword = "demoguest981";
  // register: connects an <input> to React Hook Form (wires up name, ref, onChange, onBlur)
  // handleSubmit: prevents browser reload, runs validation rules, and only calls onSubmit if valid
  // errors: holds any active validation errors keyed by field name (e.g. errors.email?.message)
  // isSubmitting: true while the async onSubmit request is in flight (disables double clicks)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  // Called by React Hook Form only after email and password pass required checks
  async function onSubmit(formData) {
    // Clear any error messages from a previous failed attempt
    setServerErrors([]);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const result = await res.json();

      if (!res.ok) {
        // authApiController returns { errors: [{ msg: "..." }] } for 401/422/500 responses
        if (Array.isArray(result.errors) && result.errors.length > 0) {
          setServerErrors(result.errors.map((err) => err.msg));
        } else {
          setServerErrors([
            result.message || "Login failed. Please try again.",
          ]);
        }
        return;
      }

      // Login succeeded: save the user in Redux so Navbar and protected routes update immediately
      dispatch(setAuth({ user: result.user, isLoggedIn: true }));
      navigate("/home");
    } catch {
      // Network failure or server offline
      setServerErrors(["Could not connect to the server. Please try again."]);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <h2 className={styles.title}>LOG IN</h2>

        {/* Server-side errors returned by /api/auth/login (matches views/auth/login.ejs) */}
        {serverErrors.map((msg, index) => (
          <p key={index} className={styles.errorBox}>
            {msg}
          </p>
        ))}

        {/* noValidate disables built-in browser popups so React Hook Form renders our styled field errors */}
        <form
          className={styles.form}
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          {/* Wrap each input + error message in a <div> so the message sits snugly below its input */}
          <div>
            <input
              type="email"
              placeholder="Enter Email"
              className={
                errors.email
                  ? `${styles.input} ${styles.inputError}`
                  : styles.input
              }
              {...register("email", { required: "Email is required" })}
            />
            {errors.email && (
              <p className={styles.fieldError}>{errors.email.message}</p>
            )}
          </div>

          <div>
            <input
              type="password"
              placeholder="Enter Password"
              className={
                errors.password
                  ? `${styles.input} ${styles.inputError}`
                  : styles.input
              }
              {...register("password", { required: "Password is required" })}
            />
            {errors.password && (
              <p className={styles.fieldError}>{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            className={styles.button}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Logging in..." : "Login"}
          </button>
        </form>

        {/* Client-side link to /signup so switching forms does not reload the page */}
        <p className={styles.footerText}>
          Don&apos;t have an account or not registered yet?{" "}
          <Link to="/signup" className={styles.footerLink}>
            Sign Up
          </Link>
        </p>
      </div>
      {/* Center the demo login buttons below the card with spacing between them */}
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          gap: "12px",
          marginTop: "16px",
        }}
      >
        <button
          type="button"
          className={styles.button}
          // Override styles.button so the demo buttons look compact below the card
          style={{
            width: "auto",
            fontSize: "0.75rem",
            padding: "0.375rem 0.75rem",
          }}
          disabled={isSubmitting}
          onClick={handleSubmit(
            () => onSubmit({ email: demoEmail, password: demoPassword }),
            // second function runs if the empty form fails validation
            () => onSubmit({ email: demoEmail, password: demoPassword }),
          )}
        >
          Try as Host (demo)
        </button>

        {/* Demo Guest Button*/}
        <button
          type="button"
          className={styles.button}
          // Override styles.button so the demo buttons look compact below the card
          style={{
            width: "auto",
            fontSize: "0.75rem",
            padding: "0.375rem 0.75rem",
          }}
          disabled={isSubmitting}
          onClick={handleSubmit(
            () => onSubmit({ email: guestEmail, password: guestPassword }),
            () => onSubmit({ email: guestEmail, password: guestPassword }),
          )}
        >
          Try as Guest (demo)
        </button>
      </div>
    </main>
  );
}

export default LoginPage;
