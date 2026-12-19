export const origin = (
  process.env.EXPO_PUBLIC_API_ORIGIN || "https://staynest-homes.onrender.com"
).replace(/\/$/, "");

export async function request(path, method = "GET", data, signal) {
  const multipart = data instanceof FormData;
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, 95000); // Allow a sleeping Render service to start.
  signal?.addEventListener("abort", abort);
  try {
    const response = await fetch(origin + "/api" + path, {
      method,
      signal: controller.signal,
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(data && !multipart ? { "Content-Type": "application/json" } : {}),
      },
      body: multipart ? data : JSON.stringify(data),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result) {
      const err = new Error(
        result?.errors?.map((e) => e.msg || e.message).join("\n") ||
          result?.message ||
          "StayNest could not complete the request (" + response.status + ").",
      );
      err.status = response.status;
      throw err;
    }
    return result;
  } catch (e) {
    if (e.status) throw e;
    throw new Error(
      "Could not reach StayNest. Check your connection and try again.",
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
