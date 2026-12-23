/**
 * One-time helper script to backfill a default guest `capacity` (2) on legacy
 * homes in MongoDB that were created before `capacity` became required in
 * `Models/home.js`.
 *
 * Usage:
 *   node scripts/backfillHomeCapacity.js --dry-run   # Preview changes without writing
 *   node scripts/backfillHomeCapacity.js             # Apply default capacity = 2
 *
 * - Only targets homes where `capacity` is missing (`$exists: false`) or `null`,
 *   so homes that already have a capacity are left untouched and the script is
 *   safe to run more than once.
 */
require("dotenv").config();

const mongoose = require("mongoose");
const Home = require("../Models/home");

const MONGO_URL = process.env.MONGO_URL;
// Default guest capacity assigned to legacy homes that do not have one yet
const DEFAULT_CAPACITY = 2;

if (!MONGO_URL) {
  console.error("MONGO_URL environment variable is required.");
  process.exit(1);
}

// Passing --dry-run previews which homes would be updated without modifying MongoDB
const isDryRun = process.argv.includes("--dry-run");

async function backfillHomeCapacity() {
  await mongoose.connect(MONGO_URL);
  console.log(
    `Connected to MongoDB.${isDryRun ? " Running in DRY RUN mode (no writes)." : ""}`,
  );

  try {
    // Match only legacy home documents that do not yet have a capacity value
    const missingCapacityFilter = {
      $or: [{ capacity: { $exists: false } }, { capacity: null }],
    };

    // Fetch matching homes first so both dry-run and real runs can show what is affected
    const homesWithoutCapacity = await Home.find(missingCapacityFilter).select(
      "name location",
    );

    if (homesWithoutCapacity.length === 0) {
      console.log("All homes already have a capacity. Nothing to backfill.");
      return;
    }

    console.log(
      `Found ${homesWithoutCapacity.length} home(s) missing capacity:`,
    );

    if (isDryRun) {
      // Dry-run mode: print every home that would receive DEFAULT_CAPACITY without writing
      homesWithoutCapacity.forEach((home) => {
        console.log(
          `  [DRY RUN] Would set capacity=${DEFAULT_CAPACITY} on home ${home._id} ("${home.name || "Untitled"}" - ${home.location || "No location"})`,
        );
      });
      console.log(
        "\nRe-run without --dry-run to apply these changes: node scripts/backfillHomeCapacity.js",
      );
      return;
    }

    // Apply DEFAULT_CAPACITY to every matching legacy home in a single updateMany call
    const result = await Home.updateMany(missingCapacityFilter, {
      $set: { capacity: DEFAULT_CAPACITY },
    });

    homesWithoutCapacity.forEach((home) => {
      console.log(
        `  [UPDATED] Home ${home._id} ("${home.name || "Untitled"}" - ${home.location || "No location"}) -> capacity=${DEFAULT_CAPACITY}`,
      );
    });

    console.log(
      `\nSummary: assigned capacity=${DEFAULT_CAPACITY} to ${result.modifiedCount} home(s).`,
    );
  } finally {
    // Always close the Mongoose connection so the Node process exits cleanly
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB.");
  }
}

backfillHomeCapacity().catch((err) => {
  console.error("Capacity backfill failed:", err);
  process.exitCode = 1;
});
