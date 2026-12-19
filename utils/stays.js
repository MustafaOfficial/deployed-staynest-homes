// Legacy prices are strings. Keep the wire format compatible with existing homes.
const pricePattern = /^\d{1,7}(\.\d{1,2})?$/;
const isPrice = (value) =>
  typeof value === "string" && pricePattern.test(value) && Number(value) > 0;

const today = () => new Date().toISOString().slice(0, 10);
function isDay(date) {
  return (
    typeof date === "string" &&
    /^\d{4}-\d\d-\d\d$/.test(date) &&
    Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().startsWith(date)
  );
}

// Never send reservation or guest identifiers with a public listing.
function availability(stays, day) {
  return stays
    .filter((s) => s.departure > day)
    .map(({ arrival, departure }) => ({ arrival, departure }))
    .sort((a, b) => a.arrival.localeCompare(b.arrival));
}

module.exports = { isPrice, today, isDay, availability };
