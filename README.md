# StayNest Homes

Express serves a Vite React application with React Router data loaders, Redux Toolkit and MongoDB sessions.

- Search by listing name or location, cap the nightly rate and browse nine homes at a time.
- Guests can save favourites, reserve available dates, cancel future stays and rate completed stays.
- Hosts can manage their own listings and see reserved dates without accessing guest account information.

## Render

Use the repository root, Node 22.12+ or 24, build with `npm ci && npm run build`, and start with `npm start`. Keep the existing MONGO_URL and SESSION_SECRET and use NODE_ENV=production behind HTTPS. The server honours PORT.

New photos are stored in MongoDB with their listing, up to 5 MB each. Monitor database storage. Before deploying, back up any existing uploads directory. Old /uploads links still work if the files remain available. Git does not contain these files. Restore missing files from backups or replace them after verifying ownership.

Legacy listings without owner IDs remain visible. A valid nightly price allows booking, but these homes will not appear on a host dashboard until an owner is assigned. Missing photos use a local placeholder. Only assign an owner in MongoDB after verifying the host and listing, using the host's User ObjectId for the owner field. Never infer ownership from signup order. Do not run old writers alongside this branch, as they do not enforce ownership or preserve booking history on deletion.

A switch from `react-refactoring` to `codex_improvements` requires no new environment variables or third-party accounts. The build and start commands are unchanged.

## Booking rules

Guests reserve whole nights using UTC calendar dates. Check-out is exclusive. The price is frozen at booking and no payments are processed. Guests can cancel before check-in and leave one review per completed stay. Listings with booking history cannot be deleted. Bookings are stored in the listing for atomic conflict checks. For very large histories, plan archival before approaching the MongoDB document size limit.

## Development and tests

Install with `npm ci` and `npm ci --prefix client`. Set local environment values using .env.example. Run `npm run dev` and `npm run client` in separate terminals. Run `npm run lint --prefix client` and `npm test` for lint and component checks. With a disposable local MongoDB server, run `TEST_MONGO_PORT=27017 npm test` to include integration checks. The suite creates and drops a randomly named test database on loopback and uses port 39761 for Express.
