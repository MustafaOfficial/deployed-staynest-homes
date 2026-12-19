// All API paths are same-origin so the browser manages the session cookie.
// Preserve field errors for React Hook Form and the status for route loaders.
async function request(url, options) {
  let response;
  try {
    response = await fetch(url, options);
  } catch (cause) {
    if (cause.name === "AbortError") throw cause;
    throw new Error("Could not connect to StayNest. Please try again.", {
      cause,
    });
  }
  // A bad password at login is different from an expired protected session.
  if (response.status === 401 && !url.startsWith("/api/auth/")) {
    window.dispatchEvent(new Event("sessionexpired"));
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    const error = new Error(
      data?.message ||
        data?.errors?.[0]?.msg ||
        "Could not complete this request. Please retry.",
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

export function apiGet(url, signal) {
  return request(url, { signal });
}

export function apiPost(url, body, signal) {
  return request(url, {
    method: "POST",
    signal,
    ...(body !== undefined && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
}

export function apiDelete(url) {
  return request(url, { method: "DELETE" });
}

// The browser supplies the multipart boundary for FormData.
export function apiSendForm(method, url, formData) {
  return request(url, { method, body: formData });
}
