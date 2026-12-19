export const today = () => new Date().toISOString().slice(0, 10);
export const dayAfter = (day, offset = 1) =>
  new Date(Date.parse(day) + offset * 86400000).toISOString().slice(0, 10);
export function estimate(home, arrival, departure) {
  if (
    !arrival ||
    !departure ||
    arrival < (home.today || today()) ||
    arrival >= departure
  )
    return null;
  if (
    home.unavailable?.some(
      (s) => arrival < s.departure && departure > s.arrival,
    )
  )
    return null;
  const nights = (Date.parse(departure) - Date.parse(arrival)) / 86400000;
  return nights > 0 && Number(home.price) > 0
    ? { nights, total: (Math.round(Number(home.price) * 100) * nights) / 100 }
    : null;
}
export function localSearch(homes, q, max) {
  const term = q.trim().toLowerCase();
  return homes.filter(
    (h) =>
      [h.name, h.location].some((s) => s?.toLowerCase().includes(term)) &&
      (!(Number(max) > 0) || Number(h.price) <= Number(max)),
  );
}
export const examples = [
  [
    "Deodar Cottage",
    "Murree",
    86,
    "A wooden cottage above the pine forest with a covered terrace and views across the valley.",
  ],
  [
    "The Courtyard",
    "Lahore",
    58,
    "A quiet courtyard stay with a reading room, shaded seating and a small kitchen.",
  ],
  [
    "Orchard House",
    "Swat",
    120,
    "A sunny home surrounded by fruit trees, with an open living area and a private garden.",
  ],
].map(([name, location, price, description], i) => ({
  _id: String(i + 1),
  name,
  location,
  price: String(price),
  description,
  bookable: true,
}));
