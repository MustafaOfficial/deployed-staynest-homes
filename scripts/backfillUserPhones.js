/**
 * One-time helper script to assign a placeholder phone number to legacy users
 * in MongoDB who registered before `phone` was added to Models/user.js.
 *
 * Usage:
 *   node scripts/backfillUserPhones.js               (dry-run: lists users missing a phone)
 *   node scripts/backfillUserPhones.js 0000000000    (fills missing phones with 0000000000)
 *
 * - Without an argument, the script prints every user missing `phone` and exits
 *   without modifying any data.
 * - With a valid 10-15 digit argument, it updates ONLY users whose `phone` is
 *   missing, null, or empty, so it is safe to re-run.
 */
require("dotenv").config();

const mongoose = require("mongoose");
const User = require("../Models/user");

const MONGO_URL = process.env.MONGO_URL;
// Same digits-only rule enforced by Models/user.js and validators/authValidator.js
const PHONE_PATTERN = /^\d{10,15}$/;

if (!MONGO_URL) {
  console.error("MONGO_URL environment variable is required.");
  process.exit(1);
}

async function backfillUserPhones() {
  // Optional default phone number passed on the command line
  const defaultPhone = process.argv[2]?.trim();

  // Fail fast before connecting if the user passed an invalid phone format
  if (defaultPhone && !PHONE_PATTERN.test(defaultPhone)) {
    console.error(
      `Invalid phone number "${defaultPhone}". Please pass 10 to 15 digits only (no spaces or dashes).`,
    );
    process.exitCode = 1;
    return;
  }

  await mongoose.connect(MONGO_URL);
  console.log("Connected to MongoDB.");

  try {
    // Match only legacy accounts that do not yet have a non-empty phone string
    const missingPhoneFilter = {
      $or: [{ phone: { $exists: false } }, { phone: null }, { phone: "" }],
    };

    if (!defaultPhone) {
      // Dry-run mode: show which existing accounts need a phone number without writing changes
      const usersWithoutPhone = await User.find(missingPhoneFilter).select(
        "email firstName lastName role",
      );

      if (usersWithoutPhone.length === 0) {
        console.log("All users already have a phone number. Nothing to update.");
        return;
      }

      console.log(
        `Found ${usersWithoutPhone.length} user(s) without a phone number:`,
      );
      usersWithoutPhone.forEach((u) => {
        console.log(
          `  - ${u.email} (${u.firstName} ${u.lastName}, role: ${u.role})`,
        );
      });
      console.log(
        "\nRe-run with a 10-15 digit phone number to backfill them:",
      );
      console.log("  node scripts/backfillUserPhones.js 0000000000");
      return;
    }

    // Backfill only users missing a phone number; existing valid numbers are untouched
    const result = await User.updateMany(missingPhoneFilter, {
      $set: { phone: defaultPhone },
    });

    if (result.matchedCount === 0) {
      console.log("All users already have a phone number. Nothing to update.");
    } else {
      console.log(
        `Assigned phone "${defaultPhone}" to ${result.modifiedCount} user(s).`,
      );
    }
  } finally {
    // Always close the Mongoose connection so the Node process exits cleanly
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB.");
  }
}

backfillUserPhones().catch((err) => {
  console.error("Backfill failed:", err);
  process.exitCode = 1;
});
