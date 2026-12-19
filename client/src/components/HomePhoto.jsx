import { useState } from "react";

// A missing legacy file should never misrepresent a property or trigger retries.
export default function HomePhoto({ home, className, loading }) {
  const [failed, setFailed] = useState(null);
  if (!home.photoUrl || failed === home.photoUrl)
    return (
      <span
        className={className + " noPhoto"}
        role="img"
        aria-label={"No photo for " + home.name}
      >
        <svg
          viewBox="0 0 24 24"
          width="30"
          height="30"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 10 12 3l9 7v11h-7v-7h-4v7H3z" />
        </svg>
        <span>Photo unavailable</span>
      </span>
    );
  return (
    <img
      src={home.photoUrl}
      className={className}
      alt={home.name}
      loading={loading}
      onError={() => setFailed(home.photoUrl)}
    />
  );
}
