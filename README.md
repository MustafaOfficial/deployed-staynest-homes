# StayNest Homes

StayNest Homes is a full-stack vacation rental application where travellers can browse and reserve homes, save favourites, and manage bookings. Hosts can publish listings, upload photos, and review reservations made for their properties.

## Features

- User signup, login, logout, profile updates, and password changes
- Traveller and host roles
- Home listings with photos, locations, prices, and capacities
- Home detail pages and available-date booking
- Favourite homes
- Traveller bookings with cancellation
- Host dashboard for managing listings and viewing reservations
- MongoDB-backed sessions

## Tech Stack

**Server**

- Node.js
- Express 5
- MongoDB with Mongoose
- Express Session and `connect-mongodb-session`
- Express Validator
- Multer
- Helmet

**Client**

- React 19
- React Router
- Redux Toolkit
- React Hook Form
- Vite

## Prerequisites

- Node.js 20 or newer
- npm
- MongoDB, local or hosted (for example MongoDB Atlas)

## Environment Variables

Copy `.env.example` to `.env` and replace the placeholders:

```env
PORT=3001
MONGO_URL=mongodb+srv://<username>:<password>@<cluster-url>/airbnb
SESSION_SECRET=replace-with-a-strong-random-secret
NODE_ENV=production
```

`MONGO_URL` and `SESSION_SECRET` are required. `PORT` defaults to `3001`.

Use `NODE_ENV=development` for local development. The secure session cookie is disabled outside production.

## Local Development

Install root and client dependencies:

```bash
npm install
npm install --prefix client
```

Start the API with automatic restarts:

```bash
npm run dev
```

Start the Vite development server in another terminal:

```bash
npm run client
```

The Express server runs at `http://localhost:3001` by default. Vite will print its local URL in the terminal.

## Production Build and Start

Build the React client and start the Express server:

```bash
npm run build
npm start
```

The server serves `client/dist` and exposes the API from the same origin.

## Available Scripts

Run these from the repository root:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Express server with Nodemon |
| `npm run client` | Start the Vite development server |
| `npm run build` | Install client dependencies and create the production build |
| `npm start` | Start the production Express server |

Client scripts are available under `client/`:

| Command | Description |
| --- | --- |
| `npm run dev --prefix client` | Start Vite |
| `npm run build --prefix client` | Build the client |
| `npm run lint --prefix client` | Run Oxlint |
| `npm run preview --prefix client` | Preview the production build |

## API Overview

| Area | Endpoints |
| --- | --- |
| Authentication | `/api/auth/me`, `/api/auth/login`, `/api/auth/signup`, `/api/auth/logout`, `/api/auth/profile`, `/api/auth/password`, `/api/auth/become-host` |
| Homes | `/api/homes`, `/api/homes/:homeId`, `/api/homes/:homeId/booked-dates` |
| Favourites | `/api/favourites` |
| Bookings | `/api/bookings` |
| Host | `/api/host/homes`, `/api/host/bookings` |

Protected routes require an authenticated session. Host listing and host booking routes additionally require the host role.

## Project Structure

```text
.
├── app.js                  # Express server entry point
├── routes/api/             # JSON API route definitions
├── controllers/api/        # API request handlers
├── middleware/             # Authentication, host, ownership, and upload middleware
├── Models/                 # Mongoose models
├── validators/             # Request validation rules
├── scripts/                # Database migration/backfill scripts
├── utils/                  # Shared server utilities
├── uploads/                # Uploaded listing photos
└── client/
    ├── src/
    │   ├── components/     # Shared React components
    │   ├── pages/          # Route page components
    │   ├── store/          # Redux store and slices
    │   └── styles/         # Shared CSS
    └── vite.config.js
```

## Database Scripts

The `scripts/` directory contains maintenance utilities for existing data:

- `migrateHomePrices.js`
- `backfillHomeOwners.js`
- `backfillHomeCapacity.js`
- `backfillUserPhones.js`

Review each script before running it and ensure `MONGO_URL` points to the intended database.
