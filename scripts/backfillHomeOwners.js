/**
 * One-time helper script to assign an owner (`host`) to legacy homes in MongoDB
 * that were created before the `host` field was added to Models/home.js.
 *
 * Usage:
 *   node scripts/backfillHomeOwners.js
 *   node scripts/backfillHomeOwners.js host@example.com
 *
 * - If you pass a host's email, all ownerless homes are assigned to that host.
 * - If you omit the email and there is only one host account in MongoDB, it is
 *   selected automatically.
 * - If multiple host accounts exist and no email is passed, the script lists
 *   available host emails and exits without modifying any data.
 */
require("dotenv").config();

const mongoose = require("mongoose");
const Home = require("../Models/home");
const User = require("../Models/user");

const MONGO_URL = process.env.MONGO_URL;

if (!MONGO_URL) {
  console.error("MONGO_URL environment variable is required.");
  process.exit(1);
}

async function backfillHomeOwners() {
  // Optional email passed on the command line: `node scripts/backfillHomeOwners.js <email>`
  const targetEmail = process.argv[2]?.trim().toLowerCase();

  await mongoose.connect(MONGO_URL);
  console.log("Connected to MongoDB.");

  try {
    let hostUser = null;

    if (targetEmail) {
      // Look up the specific host account requested via the CLI argument
      hostUser = await User.findOne({ email: targetEmail, role: "host" });
      if (!hostUser) {
        console.error(
          `No host account found with email "${targetEmail}". Make sure the user exists and has role "host".`,
        );
        process.exitCode = 1;
        return;
      }
    } else {
      // No email was provided — check how many host accounts exist in MongoDB
      const hosts = await User.find({ role: "host" }).select(
        "email firstName lastName",
      );

      if (hosts.length === 0) {
        console.error(
          'No users with role "host" exist yet. Sign up as a host first, then re-run this script.',
        );
        process.exitCode = 1;
        return;
      }

      if (hosts.length > 1) {
        // Avoid guessing when multiple hosts exist; show the available emails instead
        console.log(
          "Multiple host accounts found. Re-run with the email of the host who should own existing homes:",
        );
        hosts.forEach((h) => {
          console.log(`  - ${h.email} (${h.firstName} ${h.lastName})`);
        });
        console.log(
          "\nExample: node scripts/backfillHomeOwners.js <host-email>",
        );
        process.exitCode = 1;
        return;
      }

      // Exactly one host exists, so use it automatically
      hostUser = hosts[0];
    }

    // Only update homes that do not already have a host assigned (safe to re-run)
    const result = await Home.updateMany(
      { $or: [{ host: { $exists: false } }, { host: null }] },
      { $set: { host: hostUser._id } },
    );

    if (result.matchedCount === 0) {
      console.log("All homes already have a host assigned. Nothing to update.");
    } else {
      console.log(
        `Assigned ${result.modifiedCount} ownerless home(s) to host ${hostUser.email} (${hostUser._id}).`,
      );
    }
  } finally {
    // Always close the Mongoose connection so the Node process exits cleanly
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB.");
  }
}

backfillHomeOwners().catch((err) => {
  console.error("Backfill failed:", err);
  process.exitCode = 1;
});
