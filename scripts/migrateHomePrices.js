/**
 * One-time helper script to convert legacy string `price` values in MongoDB
 * to positive integer numbers matching the updated `Models/home.js` schema.
 *
 * Usage:
 *   node scripts/migrateHomePrices.js --dry-run   # Preview changes without writing
 *   node scripts/migrateHomePrices.js             # Apply conversion in MongoDB
 *
 * - Queries the raw `homes` collection (`Home.collection`) so Mongoose does not
 *   throw a cast error while reading non-numeric legacy strings (e.g. "free text").
 * - Valid numeric strings >= 1 are rounded to whole numbers and saved as Numbers.
 * - Invalid values (blank, <= 0, or non-numeric text) are logged and skipped
 *   without overwriting so you can review or fix them manually.
 */
require("dotenv").config();

const mongoose = require("mongoose");
const Home = require("../Models/home");

const MONGO_URL = process.env.MONGO_URL;

if (!MONGO_URL) {
  console.error("MONGO_URL environment variable is required.");
  process.exit(1);
}

const isDryRun = process.argv.includes("--dry-run");

/**
 * Converts a legacy string price into a positive integer >= 1.
 * Returns the integer if valid, or null if the string cannot be safely converted.
 */
function parseLegacyStringPrice(rawPrice) {
  const trimmed = rawPrice.trim();
  if (trimmed === "") return null;

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return null;
  }

  // Round decimals (e.g. "149.99" -> 150) so migrated records satisfy the integer schema rule
  return Math.round(parsed);
}

async function migrateHomePrices() {
  await mongoose.connect(MONGO_URL);
  console.log(
    `Connected to MongoDB.${isDryRun ? " Running in DRY RUN mode (no writes)." : ""}`,
  );

  try {
    // Use the raw MongoDB collection so we can find BSON strings directly without Mongoose casting
    const homesWithStringPrice = await Home.collection
      .find({ price: { $type: "string" } })
      .toArray();

    if (homesWithStringPrice.length === 0) {
      console.log("No homes have string prices. Nothing to migrate.");
      return;
    }

    console.log(
      `Found ${homesWithStringPrice.length} home(s) with string prices.`,
    );

    let convertedCount = 0;
    let skippedCount = 0;

    for (const doc of homesWithStringPrice) {
      const convertedPrice = parseLegacyStringPrice(doc.price);

      if (convertedPrice === null) {
        // Leave invalid records untouched so we never corrupt or guess their intended price
        skippedCount += 1;
        console.warn(
          `[SKIPPED] Home ${doc._id} ("${doc.name || "Untitled"}") has invalid price: ${JSON.stringify(doc.price)}`,
        );
        continue;
      }

      if (isDryRun) {
        console.log(
          `[DRY RUN] Would update home ${doc._id} ("${doc.name || "Untitled"}"): ${JSON.stringify(doc.price)} -> ${convertedPrice}`,
        );
      } else {
        await Home.collection.updateOne(
          { _id: doc._id },
          { $set: { price: convertedPrice } },
        );
        console.log(
          `[UPDATED] Home ${doc._id} ("${doc.name || "Untitled"}"): ${JSON.stringify(doc.price)} -> ${convertedPrice}`,
        );
      }

      convertedCount += 1;
    }

    console.log(
      `\nSummary: ${convertedCount} ${isDryRun ? "would be updated" : "updated"}, ${skippedCount} skipped.`,
    );

    if (isDryRun && convertedCount > 0) {
      console.log(
        "Re-run without --dry-run to apply these changes: node scripts/migrateHomePrices.js",
      );
    }
  } finally {
    // Always close the Mongoose connection so the Node process exits cleanly
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB.");
  }
}

migrateHomePrices().catch((err) => {
  console.error("Price migration failed:", err);
  process.exitCode = 1;
});
