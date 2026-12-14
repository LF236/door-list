# Repository Guidelines

## Project Structure

Door List is an event ticketing app built with Next.js App Router, React, TypeScript, and Tailwind CSS 4. Routes live in `app/`: the public event list in `app/page.tsx`, the organizer dashboard in `app/organizador/`, registration in `app/eventos/[eventId]/registro/`, and ticket links in `app/entradas/[token]/`. Shared components live in `app/ui/`. Global styles and motion live in `app/globals.css` and `app/motion.css`. See `design-system/door-list/MASTER.md` for UI conventions.

## Development Commands

Use Node.js 20.9 or newer and npm.

- `npm ci` installs dependencies from the lockfile.
- `npm run dev` starts the development server at `http://localhost:3000`.
- `npm run typecheck` checks TypeScript without emitting JavaScript.
- `npm run build` creates the production build. `npm start` serves it locally.

## Coding Style

Use two-space indentation, double quotes, and semicolons in TypeScript. Use PascalCase for React components, camelCase for functions and variables, and kebab-case for shared module filenames. Keep user-facing copy in Spanish. The project uses strict TypeScript and has no dedicated lint or format script.

## Testing

Run the type check and production build before opening a PR. The repository has no automated test runner or coverage threshold. Manually verify affected flows, including public registration, duplicate email or sold-out states, ticket and QR display, and organizer availability as applicable.

## Configuration

Follow `README.md` for Supabase and Resend settings. Keep secrets in untracked `.env.local` and server code. Apply SQL files in `supabase/migrations/` in timestamp order.

## Commits and Pull Requests

Follow recent history with short, imperative subjects using prefixes such as `feat:`, `fix:`, or `chore:`. Describe the behavior change and verification in the PR, link relevant issues, and include screenshots for visible UI changes.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
