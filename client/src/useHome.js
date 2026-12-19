import { useLoaderData, redirect } from "react-router-dom";
import { fetchApi } from "./api";
export async function loadHome({ params, request }) {
  const response = await fetchApi(
    "/api/homes/" + encodeURIComponent(params.homeId),
    { signal: request.signal },
  );
  if (response.status === 404) return redirect("/home");
  if (!response.ok) return { error: "Could not load home." };
  return { ...(await response.json()), homeId: params.homeId };
}
export default function useHome() {
  return useLoaderData();
}
