import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";
import styles from "./HomeFormPage.module.css";

/**
 * HomeFormPage — shared by `/host/add-home` and `/host/edit-home/:homeId`
 * (protected by HostRoute).
 *
 * Step 11.3: Static JSX markup for Add mode matching `views/host/edit-home.ejs`.
 * Step 11.4: React Hook Form validation and multipart `FormData` submission
 * to `POST /api/host/homes` for Add mode.
 * Step 11.6: Edit mode detection via `:homeId`, fetching `/api/homes/:homeId`,
 * prefilling fields with `reset()`, and updating the heading and button text.
 * Step 11.7: Edit-mode photo preview with Replace / Delete (Undo) toggle.
 * Step 11.8: Edit-mode submission via `PUT /api/host/homes/:homeId` with
 * optional `removePhoto: "on"` and redirect to `/host/host-home-list`.
 */
function HomeFormPage() {
  // Presence of :homeId in the URL switches the form into Edit mode
  const { homeId } = useParams();
  const isEditing = Boolean(homeId);

  // Stores any error message returned by loading or submitting the form
  const [serverError, setServerError] = useState("");
  // Stores a 403 ownership error so we block the edit form for other hosts' homes
  const [forbiddenMessage, setForbiddenMessage] = useState("");
  // True while fetching an existing home's details in Edit mode
  const [loading, setLoading] = useState(isEditing);
  // Photo preview state used in Edit mode when the home already has a saved photo
  const [originalPhotoUrl, setOriginalPhotoUrl] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [removePhoto, setRemovePhoto] = useState(false);
  // Ref to the underlying <input type="file"> so Replace can open the picker and Delete can clear it
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  // Connect form inputs to React Hook Form for validation, reset, and submission state
  const {
    register,
    handleSubmit,
    reset,
    resetField,
    formState: { errors, isSubmitting },
  } = useForm();

  // Load the existing home in Edit mode, or clear the form when switching back to Add mode
  useEffect(() => {
    if (!homeId) {
      reset({ name: "", price: "", location: "", capacity: "", description: "" });
      setOriginalPhotoUrl("");
      setPreviewUrl("");
      setRemovePhoto(false);
      setServerError("");
      setForbiddenMessage("");
      setLoading(false);
      return;
    }

    async function loadHome() {
      setLoading(true);
      setServerError("");
      setForbiddenMessage("");

      try {
        // Use the owner-checked host endpoint so another host cannot load this
        // form by manually typing /host/edit-home/:homeId in the browser URL.
        const res = await fetch("/api/host/homes/" + homeId);

        // Redirect back to the host list if the home does not exist
        if (res.status === 404) {
          // Note: see "What `replace` Means in `navigate()` and `<Navigate />`" in ../../NOTES.md:84
          navigate("/host/host-home-list", { replace: true });
          return;
        }

        const data = await res.json().catch(() => ({}));

        // Block the form and show an ownership error when another host owns this home
        if (res.status === 403) {
          setForbiddenMessage(
            data.message || "You cannot edit another host's home.",
          );
          return;
        }

        if (!res.ok) {
          setServerError(data.message || "Could not load home details.");
          return;
        }

        // Prefill the form inputs with the saved home values
        reset({
          name: data.home.name || "",
          price: data.home.price ?? "",
          location: data.home.location || "",
          capacity: data.home.capacity ?? "",
          description: data.home.description || "",
        });

        // Initialize preview state with the saved photo URL from the backend
        const savedPhotoUrl = data.home.photoUrl || "";
        setOriginalPhotoUrl(savedPhotoUrl);
        setPreviewUrl(savedPhotoUrl);
        setRemovePhoto(false);
      } catch {
        setServerError("Could not load home details.");
      } finally {
        setLoading(false);
      }
    }

    loadHome();
  }, [homeId, navigate, reset]);

  // Revoke temporary blob: URLs created by URL.createObjectURL when replaced or on unmount
  useEffect(() => {
    if (!previewUrl.startsWith("blob:")) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  // Share the file input's ref and onChange between React Hook Form and our preview handlers
  const {
    ref: registerPhotoRef,
    onChange: registerPhotoOnChange,
    ...photoFieldProps
  } = register("photoUrl");

  // Open the hidden file picker when the host clicks Replace
  function handleReplaceClick() {
    fileInputRef.current?.click();
  }

  // Update the preview thumbnail with the newly chosen file and cancel any pending delete
  function handlePhotoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreviewUrl(URL.createObjectURL(file));
    setRemovePhoto(false);
  }

  // Toggle "mark saved photo for deletion" (acting as Undo on the second click)
  function handleToggleDeletePhoto() {
    if (!removePhoto) {
      setRemovePhoto(true);
      // Clear any newly picked replacement file so Delete restores the dimmed saved photo
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      resetField("photoUrl");
      setPreviewUrl(originalPhotoUrl);
    } else {
      setRemovePhoto(false);
    }
  }

  const hasPhoto = isEditing && Boolean(originalPhotoUrl);

  // Build multipart FormData and create (POST) or update (PUT) the home on the backend
  async function customOnSubmit(submittedFormData) {
    setServerError("");

    const formData = new FormData();
    formData.append("name", submittedFormData.name);
    formData.append("price", submittedFormData.price);
    formData.append("location", submittedFormData.location);
    // Include required guest capacity so the backend validates and stores it
    formData.append("capacity", submittedFormData.capacity);
    formData.append("description", submittedFormData.description || "");

    // FileList from <input type="file"> stores the selected file at index 0
    if (submittedFormData.photoUrl && submittedFormData.photoUrl[0]) {
      formData.append("photoUrl", submittedFormData.photoUrl[0]);
    }

    // In Edit mode, tell the backend to remove the saved photo when marked for deletion
    if (isEditing && removePhoto) {
      formData.append("removePhoto", "on");
    }

    const url = isEditing ? "/api/host/homes/" + homeId : "/api/host/homes";
    const method = isEditing ? "PUT" : "POST";

    try {
      // Do not set Content-Type manually so the browser automatically sets the multipart boundary
      const res = await fetch(url, {
        method,
        body: formData,
      });

      const result = await res.json();

      if (!res.ok) {
        setServerError(
          result.message ||
            (isEditing ? "Could not update home." : "Could not add home.")
        );
        return;
      }

      if (isEditing) {
        navigate("/host/host-home-list");
      } else {
        // Note: see "Passing Data Between Routes with navigate(..., { state })" in ../../NOTES.md:39
        navigate("/host/home-added", { state: { home: result.home } });
      }
    } catch {
      setServerError("Something went wrong. Please try again.");
    }
  }

  if (loading) {
    return (
      <main className={styles.main}>
        <div className={styles.card}>
          <p className={styles.statusText}>Loading...</p>
        </div>
      </main>
    );
  }

  // If the backend returned 403, block the form and give a link back to Host Homes
  if (forbiddenMessage) {
    return (
      <main className={styles.main}>
        <div className={styles.card}>
          <h2 className={styles.title}>Access Denied</h2>
          <div className={styles.errorBox}>{forbiddenMessage}</div>
          <Link to="/host/host-home-list" className={styles.backLink}>
            Back to Host Homes
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.main}>
      <div className={styles.card}>
        <h2 className={styles.title}>
          {isEditing ? "Edit Your Home" : "Register Your Home"}
        </h2>

        {/* Show server-side error banner (e.g. missing photo or validation failure) */}
        {serverError && <div className={styles.errorBox}>{serverError}</div>}

        <form
          className={styles.form}
          onSubmit={handleSubmit(customOnSubmit)}
          noValidate
        >
          {/* Home name */}
          <div>
            <label htmlFor="name" className={styles.label}>
              Home Name
            </label>
            <input
              type="text"
              id="name"
              placeholder="Enter home name"
              className={`${styles.input} ${errors.name ? styles.inputError : ""}`}
              {...register("name", { required: "Home name is required." })}
            />
            {errors.name && (
              <p className={styles.fieldError}>{errors.name.message}</p>
            )}
          </div>

          {/* Nightly price */}
          <div>
            <label htmlFor="price" className={styles.label}>
              Price per Night ($)
            </label>
            {/* Use type="number" with min="1" and step="1" so browsers show numeric controls
                and only allow positive whole numbers matching the backend Home schema */}
            <input
              type="number"
              id="price"
              min="1"
              step="1"
              placeholder="Enter home Price"
              className={`${styles.input} ${errors.price ? styles.inputError : ""}`}
              {...register("price", {
                required: "Price is required.",
                // Parse the input string into a JS number before running validate()
                valueAsNumber: true,
                validate: (val) =>
                  (Number.isInteger(val) && val >= 1) ||
                  "Price must be a whole number of at least 1.",
              })}
            />
            {errors.price && (
              <p className={styles.fieldError}>{errors.price.message}</p>
            )}
          </div>

          {/* Home location */}
          <div>
            <label htmlFor="location" className={styles.label}>
              Location
            </label>
            <input
              type="text"
              id="location"
              placeholder="Enter home location"
              className={`${styles.input} ${errors.location ? styles.inputError : ""}`}
              {...register("location", { required: "Location is required." })}
            />
            {errors.location && (
              <p className={styles.fieldError}>{errors.location.message}</p>
            )}
          </div>

          {/* Guest capacity (positive whole number matching backend validation) */}
          <div>
            <label htmlFor="capacity" className={styles.label}>
              Guest Capacity
            </label>
            {/* Use type="number" with min="1" and step="1" so hosts enter a positive whole number */}
            <input
              type="number"
              id="capacity"
              min="1"
              step="1"
              placeholder="Enter max number of guests"
              className={`${styles.input} ${errors.capacity ? styles.inputError : ""}`}
              {...register("capacity", {
                required: "Guest capacity is required.",
                // Parse the input string into a JS number before running validate()
                valueAsNumber: true,
                validate: (val) =>
                  (Number.isInteger(val) && val >= 1) ||
                  "Capacity must be a whole number of at least 1.",
              })}
            />
            {errors.capacity && (
              <p className={styles.fieldError}>{errors.capacity.message}</p>
            )}
          </div>

          {/* Photo upload input (PNG or JPEG), hidden in Edit mode when a preview is shown */}
          <div>
            <label htmlFor="photoUrl" className={styles.label}>
              Home Photo (PNG or JPG)
            </label>
            <input
              type="file"
              accept="image/png, image/jpeg"
              id="photoUrl"
              className={hasPhoto ? styles.hiddenFileInput : styles.input}
              {...photoFieldProps}
              ref={(el) => {
                registerPhotoRef(el);
                fileInputRef.current = el;
              }}
              onChange={(e) => {
                registerPhotoOnChange(e);
                handlePhotoChange(e);
              }}
            />

            {/* Small square preview with Replace / Delete (Undo) buttons in Edit mode */}
            {hasPhoto && (
              <div className={styles.photoPreviewRow}>
                <img
                  src={previewUrl}
                  alt="Current Photo"
                  className={`${styles.photoPreview} ${removePhoto ? styles.photoPreviewDimmed : ""}`}
                />
                <div className={styles.photoActions}>
                  {/* type="button" prevents these buttons from submitting the form */}
                  <button
                    type="button"
                    onClick={handleReplaceClick}
                    className={styles.replaceButton}
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleDeletePhoto}
                    className={styles.deleteButton}
                  >
                    {removePhoto ? "Undo" : "Delete"}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Optional home description */}
          <div>
            <label htmlFor="description" className={styles.label}>
              Description
            </label>
            <textarea
              id="description"
              placeholder="Describe your home"
              rows={4}
              className={styles.textarea}
              {...register("description")}
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className={styles.submitButton}
          >
            {isSubmitting
              ? isEditing
                ? "Updating Home..."
                : "Adding Home..."
              : isEditing
                ? "Update Home"
                : "Add Home"}
          </button>
        </form>
      </div>
    </main>
  );
}

export default HomeFormPage;
