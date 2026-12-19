import { useLoaderData, redirect } from "react-router-dom";
import { apiGet, apiPost } from "./api";

// Data Router aborts the request when the user navigates to another listing.
export async function loadHome({ params, request }) {
  try {
    const { home } = await apiGet(
      "/api/homes/" + encodeURIComponent(params.homeId),
      request.signal,
    );
    return { home, homeId: home._id };
  } catch (error) {
    if (error.status === 404) return redirect("/home");
    throw error;
  }
}

export default function useHome() {
  return useLoaderData();
}

export function loadHomes({ request }) {
  return apiGet("/api/homes" + new URL(request.url).search, request.signal);
}

// The server compares this quote with the current price and recomputes the total.
export async function reserveHome({ params, request }) {
  const form = await request.formData();
  try {
    await apiPost(
      "/api/bookings",
      { homeId: params.homeId, ...Object.fromEntries(form) },
      request.signal,
    );
    return redirect("/bookings");
  } catch (error) {
    if (error.status === 401) return redirect("/login");
    return {
      message: error.message,
      arrival: form.get("arrival"),
      departure: form.get("departure"),
    };
  }
}
