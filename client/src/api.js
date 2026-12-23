// Shared internal helper that wraps native fetch():
// 1. Sends the HTTP request (cookies are included automatically for same-origin / Vite-proxied URLs).
// 2. Parses the JSON response body safely.
// 3. Throws an Error carrying `status` and `data` when the HTTP status is not 2xx (!res.ok), so pages and Redux thunks can inspect server validation errors or status codes (401, 403, 404, 422).
async function request(url, options = {}) {
  const res = await fetch(url, options);

  // Parse JSON safely; fall back to an empty object if the body is empty or not valid JSON
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const error = new Error(
      data.message || `Request failed with status ${res.status}`,
    );
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data;
}

// Send a GET request and return the parsed JSON object (e.g. apiGet("/api/homes"))
export function apiGet(url) {
  return request(url);
}

// Send a POST request with an optional JSON body (e.g. login, signup, logout, add favourite)
export function apiPost(url, body) {
  return request(url, {
    method: "POST",
    ...(body !== undefined && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
}

// Send a PUT request with an optional JSON body
export function apiPut(url, body) {
  return request(url, {
    method: "PUT",
    ...(body !== undefined && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
}

// Send a PATCH request with an optional JSON body (e.g. soft-cancelling a booking)
// Note: see "Conditional Object Spread in `apiPatch`" in ../NOTES.md:120
export function apiPatch(url, body) {
  return request(url, {
    method: "PATCH",
    ...(body !== undefined && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
}

// Send a DELETE request (e.g. remove favourite or delete host home)
export function apiDelete(url) {
  return request(url, { method: "DELETE" });
}

// Send a multipart/form-data request (POST or PUT) for host forms that include photo uploads.
// Note: Do NOT set the Content-Type header manually here — the browser automatically sets
// `multipart/form-data; boundary=...` so Express/Multer can read the uploaded file and fields.
export function apiSendForm(method, url, formData) {
  return request(url, {
    method,
    body: formData,
  });
}
