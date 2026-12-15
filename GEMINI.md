# Project Rules

## Frontend Migration (EJS + Tailwind to React + Simple CSS)
- **Keep `views/` as a backup**: Do not delete, move, or overwrite the existing `views/` directory during or after the React conversion.
- **Remove EJS & Tailwind once converted**: After the React + plain CSS frontend is implemented and verified, remove `ejs`, `tailwindcss`, `autoprefixer`, and `postcss` from `package.json`, remove `tailwind.config.js`, remove Tailwind build scripts, and remove `app.set("view engine", "ejs")` / `app.set("views", "views")` from `app.js`.

## Implementation Plans
- **Completed task marker**: Always use a green tick inside the square brackets (`- [✅]`) instead of `- [x]` when marking tasks as completed in any implementation plan.

## Shorthand Replies
- **`n` means "next"**: When I reply with just `n`, treat it exactly like "next": continue with the next pending step in the current implementation plan (e.g. `REACT_MIGRATION_PLAN.md`), still doing only one step per response and stopping for review afterwards.
