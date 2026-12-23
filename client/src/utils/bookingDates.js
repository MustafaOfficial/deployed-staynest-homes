/**
 * Small date helpers shared by the Reserve page and the Bookings page.
 *
 * Bookings store DATES ONLY ("YYYY-MM-DD"). The arrive/leave times below are a fixed
 * house rule that is only displayed to the user; the backend never stores times.
 */

// Fixed house rule: guests may arrive from 2 PM and must leave by 11 AM.
// This is why one guest can leave and the next guest can arrive on the same day.
export const CHECK_IN_TIME = "2:00 PM";
export const CHECK_OUT_TIME = "11:00 AM";

// Number of milliseconds in one day, used to turn a date difference into nights
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * Converts "YYYY-MM-DD" (or a full ISO string from the API) into a Date at UTC midnight.
 * Using UTC matches how the server stores dates, so the weekday never shifts by a day
 * because of the user's time zone.
 */
function toUtcDate(value) {
  return new Date(value.slice(0, 10) + "T00:00:00.000Z");
}

/**
 * Today's date as "YYYY-MM-DD" in the user's local time.
 * Used as the `min` of the check-in input so past days cannot be picked.
 * (The server still re-checks this, because browser checks can be bypassed.)
 */
export function todayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/**
 * Today's date as "YYYY-MM-DD" in UTC.
 * Matches the server's todayUtc() rule for checking whether a booking is
 * upcoming/past or still eligible to cancel (checkIn > todayUtc).
 */
export function todayUtcString() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Returns the day after a "YYYY-MM-DD" date, also as "YYYY-MM-DD".
 * Used as the `min` of the check-out input so the stay is at least 1 night.
 */
export function addOneDay(dateString) {
  const next = new Date(toUtcDate(dateString).getTime() + ONE_DAY_MS);
  return next.toISOString().slice(0, 10);
}

/**
 * Number of nights between two "YYYY-MM-DD" dates (0 if either is missing or the order is wrong).
 * This is the SAME formula the server uses, but here it is only for the live estimate.
 */
export function countNights(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  const nights = Math.round((toUtcDate(checkOut) - toUtcDate(checkIn)) / ONE_DAY_MS);
  return nights > 0 ? nights : 0;
}

/**
 * Formats a date as "Sunday, 10 Jan 2027" (built by hand so it looks the same in every browser).
 */
export function formatLongDate(value) {
  const d = toUtcDate(value);
  return `${WEEKDAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/**
 * Formats a date as "10 Jan 2027" (short version, used in the booked-ranges list).
 */
export function formatShortDate(value) {
  const d = toUtcDate(value);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
