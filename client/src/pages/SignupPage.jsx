import { apiPost } from "../api.js";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
// Shared form CSS Module created in Step 6.1
import styles from "../styles/Form.module.css";

/**
 * Signup page (/signup).
 *
 * - Step 6.5: Static JSX markup matching `views/auth/signup.ejs`
 * - Step 6.6: Connects React Hook Form (`useForm`) with simple browser-side rules
 *   (`required`, `minLength`, and confirm-password matching via `getValues`).
 * - Step 6.7: Submits JSON to `POST /api/auth/signup`, maps server-side 422
 *   validation errors onto matching form fields via `setError`, shows general
 *   or network errors in `.errorBox`, and redirects to `/login` on success.
 */
function SignupPage() {
  // General server or network error message that does not belong to a specific field
  const [serverError, setServerError] = useState("");
  const navigate = useNavigate();

  // defaultValues sets role to "guest" so React Hook Form tracks the initial radio choice cleanly.
  // getValues("password") reads the current password on demand without subscribing to re-renders.
  // setError lets us attach server-side validation messages directly under each matching input.
  // isSubmitting disables the submit button while the POST request is in flight.
  const {
    register,
    handleSubmit,
    getValues,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      role: "guest",
    },
  });

  // Sends the validated form data to POST /api/auth/signup and handles field or general errors.
  async function onSubmit(data) {
    // Clear any previous general error before trying again
    setServerError("");

    try {
      await apiPost("/api/auth/signup", {
        ...data,
        terms: data.terms ? "yes" : "",
      });
      navigate("/login");
    } catch (error) {
      if (!error.data?.errors?.length) {
        setServerError(error.message);
        return;
      }
      for (const { path, msg } of error.data.errors) {
        if (Object.hasOwn(data, path))
          setError(path, { type: "server", message: msg });
        else setServerError(msg);
      }
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <h2 className={styles.title}>Sign Up</h2>
        <p className={styles.subtitle}>Create your StayNest Homes account</p>

        {/* General server or network error banner (mirrors LoginPage.jsx) */}
        {serverError && <p className={styles.errorBox}>{serverError}</p>}

        {/* noValidate disables built-in browser popups so React Hook Form renders our styled field errors */}
        <form
          className={styles.form}
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          {/* First Name & Last Name side by side */}
          <div className={styles.row}>
            <div>
              <label htmlFor="firstName" className={styles.label}>
                First Name
              </label>
              <input
                type="text"
                id="firstName"
                placeholder="John"
                className={
                  errors.firstName
                    ? `${styles.input} ${styles.inputError}`
                    : styles.input
                }
                {...register("firstName", {
                  required: "First name is required",
                  minLength: {
                    value: 2,
                    message: "First name must be at least 2 characters long",
                  },
                })}
              />
              {errors.firstName && (
                <p className={styles.fieldError}>{errors.firstName.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="lastName" className={styles.label}>
                Last Name
              </label>
              <input
                type="text"
                id="lastName"
                placeholder="Doe"
                className={
                  errors.lastName
                    ? `${styles.input} ${styles.inputError}`
                    : styles.input
                }
                {...register("lastName", {
                  required: "Last name is required",
                  minLength: {
                    value: 2,
                    message: "Last name must be at least 2 characters long",
                  },
                })}
              />
              {errors.lastName && (
                <p className={styles.fieldError}>{errors.lastName.message}</p>
              )}
            </div>
          </div>

          {/* Email Address */}
          <div>
            <label htmlFor="email" className={styles.label}>
              Email Address
            </label>
            <input
              type="email"
              id="email"
              placeholder="your.email@example.com"
              className={
                errors.email
                  ? `${styles.input} ${styles.inputError}`
                  : styles.input
              }
              {...register("email", {
                required: "Email is required",
              })}
            />
            {errors.email && (
              <p className={styles.fieldError}>{errors.email.message}</p>
            )}
          </div>

          {/* Password & Confirm Password side by side */}
          <div className={styles.row}>
            <div>
              <label htmlFor="password" className={styles.label}>
                Password
              </label>
              <input
                type="password"
                id="password"
                placeholder="Password"
                className={
                  errors.password
                    ? `${styles.input} ${styles.inputError}`
                    : styles.input
                }
                {...register("password", {
                  required: "Password is required",
                  minLength: {
                    value: 8,
                    message: "Password should be at least 8 characters long",
                  },
                })}
              />
              {errors.password && (
                <p className={styles.fieldError}>{errors.password.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="confirmPassword" className={styles.label}>
                Confirm Password
              </label>
              <input
                type="password"
                id="confirmPassword"
                placeholder="Confirm"
                className={
                  errors.confirmPassword
                    ? `${styles.input} ${styles.inputError}`
                    : styles.input
                }
                {...register("confirmPassword", {
                  required: "Please confirm your password",
                  // Read the current password value on demand without subscribing to re-renders
                  validate: (confirmValue) =>
                    confirmValue === getValues("password") ||
                    "Passwords do not match",
                })}
              />
              {errors.confirmPassword && (
                <p className={styles.fieldError}>
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>
          </div>

          {/* Role selection: defaults to "guest" via useForm defaultValues */}
          <div>
            <div className={styles.inlineRow}>
              <span className={styles.label}>Register as:</span>
              <label className={styles.choiceLabel}>
                <input
                  type="radio"
                  value="guest"
                  {...register("role", { required: "Please select a role" })}
                />
                <span>Guest</span>
              </label>
              <label className={styles.choiceLabel}>
                <input
                  type="radio"
                  value="host"
                  {...register("role", { required: "Please select a role" })}
                />
                <span>Host</span>
              </label>
            </div>
            {errors.role && (
              <p className={styles.fieldError}>{errors.role.message}</p>
            )}
          </div>

          {/* Terms & Conditions checkbox */}
          <div>
            <div className={styles.inlineRow}>
              <label htmlFor="terms" className={styles.choiceLabel}>
                <input
                  type="checkbox"
                  id="terms"
                  {...register("terms", {
                    required: "You must agree to the terms and conditions",
                  })}
                />
                <span>I agree to the terms and conditions</span>
              </label>
            </div>
            {errors.terms && (
              <p className={styles.fieldError}>{errors.terms.message}</p>
            )}
          </div>

          {/* Disable submit while the signup request is in flight */}
          <button
            type="submit"
            className={styles.button}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Creating account..." : <>Register &rarr;</>}
          </button>
        </form>

        {/* Client-side link back to /login */}
        <p className={styles.footerText}>
          Already have an account?{" "}
          <Link to="/login" className={styles.footerLink}>
            Login
          </Link>
        </p>
      </div>
    </main>
  );
}

export default SignupPage;
