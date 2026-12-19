import {
  Form,
  Link,
  useLoaderData,
  useNavigation,
  useSearchParams,
} from "react-router-dom";

import HomeCard from "../components/HomeCard";
import FavouriteButton from "../components/FavouriteButton";
import styles from "./HomeListPage.module.css";

export default function HomeListPage() {
  const { homes, total, pages, page } = useLoaderData();
  const [params] = useSearchParams();
  const busy = useNavigation().state !== "idle";
  const filtered = Boolean(params.get("q") || params.get("max"));
  function pageLink(number) {
    const next = new URLSearchParams(params);
    next.set("page", String(number));
    return "?" + next;
  }
  return (
    <main className={styles.main} aria-busy={busy}>
      <div className={styles.header}>
        <h1 className={styles.title}>Registered Homes</h1>
        <span className={styles.countBadge} aria-live="polite">
          {total} {total === 1 ? "Home" : "Homes"}
        </span>
      </div>
      <Form
        method="get"
        role="search"
        className={styles.filters}
        key={params.toString()}
      >
        <label>
          Name or location
          <input
            type="search"
            name="q"
            maxLength={80}
            defaultValue={params.get("q") || ""}
            placeholder="Search homes or cities"
          />
        </label>
        <label>
          Max price per night ($)
          <input
            name="max"
            type="number"
            step=".01"
            min=".01"
            defaultValue={params.get("max") || ""}
            placeholder="Any price"
          />
        </label>
        <button className="primary" disabled={busy}>
          Search
        </button>
        {filtered && <Link to="/home">Reset</Link>}
      </Form>
      {homes.length ? (
        <div className={styles.grid}>
          {homes.map((home) => (
            <HomeCard key={home._id} home={home}>
              <FavouriteButton home={home} />
            </HomeCard>
          ))}
        </div>
      ) : (
        <div className={styles.emptyState}>
          <p className={styles.emptyText}>
            {filtered
              ? "No matches. Try a different location or raise the nightly price."
              : "No homes registered yet."}
          </p>
        </div>
      )}
      {pages > 1 && (
        <nav aria-label="Pages" className={styles.pages}>
          {page > 1 && <Link to={pageLink(page - 1)}>← Previous</Link>}
          <span>
            Page {page} of {pages}
          </span>
          {page < pages && <Link to={pageLink(page + 1)}>Next →</Link>}
        </nav>
      )}
    </main>
  );
}
