# Store nightly price as a validated positive integer

Change `Home.price` from a plain `String` to a validated positive integer (`>= 1`) across the Mongoose schema, host API controller, and React form, and provide a one-off script to migrate any existing string prices in MongoDB.

Complete one step per response and stop for review.

- [✅] **1. Update the `Home` Mongoose schema (`Models/home.js`).** Change `price` from `String` to `Number` with `required: true`, `min: [1, "Price must be at least 1"]`, and an integer validator (`Number.isInteger`). Run `node --check Models/home.js` and an isolated validation test confirming `-15`, `0`, `12.5`, and `"free text"` are rejected while `150` passes.
- [✅] **2. Validate numeric price in the host API controller (`controllers/api/hostApiController.js`).** Parse and validate `price` as a positive integer (`>= 1`) in both `createHome` and `updateHome`, clean up any uploaded photo on invalid input, return a `422` JSON error, and remove the leftover broken `mongoose.isValidObjectId(homeId)` block in `updateHome`. Run `node --check controllers/api/hostApiController.js`.
- [✅] **3. Update the price input in the React form (`client/src/pages/HomeFormPage.jsx`).** Switch the price `<input>` from `type="text"` to `type="number"` (`min="1"`, `step="1"`) and add React Hook Form rules (`valueAsNumber: true` and positive integer validation). Run `npm run lint --prefix client` and `npm run build --prefix client`.
- [✅] **4. Add a one-off MongoDB migration script (`scripts/migrateHomePrices.js`).** Create a safe script (with `--dry-run` support) to find homes whose `price` is still stored as a string, convert valid numeric strings to positive integers, and log any invalid records without overwriting them. Run `node --check scripts/migrateHomePrices.js`.
- [✅] **5. Verify end-to-end and update `codex_improvement.md`.** Verify creating and editing homes with valid and invalid prices, run backend syntax checks plus frontend lint/build checks, and update `codex_improvement.md` once complete.
