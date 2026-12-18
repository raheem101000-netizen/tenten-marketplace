# TENTEN Marketplace

A platform for running gaming tournaments inside Discord-style community servers: brackets, leagues, registration and match chat in one place.

**Live:** https://tenten-nine.vercel.app

No account needed to look around: press **"Just browse"** on the login page to explore tournaments, servers and matches as a guest. You only need to sign up to register, post or organize.

## What it is

TENTEN Marketplace lets organizers create a community server, set up tournaments in it and take registrations from teams or solo players through their own sign-up forms. The platform builds the knockout bracket or league table, gives every match its own page and chat, and records results and standings. Around that sit profiles, teams, notifications and awards for players.

## Key features

- **Guest browsing** – "Just browse" opens the whole site read-only; anything that needs an account (registering, posting, joining) asks you to log in or sign up and brings you back to the same page.
- **Community servers** – Discord-style servers with channel categories, channels, roles, invites, bans, members-only private channels and a tournament dashboard channel.
- **Knockouts and leagues** – K.O. elimination brackets and league / round-robin tables, with bracket and league restarts for organizers.
- **Registration** – team or solo registration through custom multi-step sign-up forms (text, dropdown and yes/no fields), a "Rules & Extra Info" section, closing and reopening sign-up, and removing or restoring registrations.
- **Match pages** – each match has its own chat, score submission, participant result reporting and winner confirmation, feeding the bracket and standings.
- **Players and teams** – user and team profiles, team members, notifications and achievements awarded by organizers.
- **Security and moderation** – every write needs a login and is checked against ownership or staff/admin permissions; public user data is scrubbed of emails and credentials; rate limiting on API routes, support tickets and an admin panel.

## Tech stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui (Radix UI), TanStack Query, wouter, React Hook Form, Zod
- **Backend:** Node.js, Express, TypeScript, express-session with Postgres-backed sessions (`connect-pg-simple`), bcrypt, express-rate-limit
- **Database:** PostgreSQL on Neon, Drizzle ORM and Drizzle Kit
- **Email, files and analytics:** Resend (verification and password-reset email), Vercel Blob (image uploads), Mixpanel (product analytics)
- **Payments:** none
- **Hosting:** Vercel

## Architecture

- **Frontend** – a React single-page app in `client/`, built by Vite. Data is fetched with TanStack Query; match chat and dashboards refresh by polling.
- **Backend** – an Express API in `server/`: `routes.ts` holds the API routes, `authz.ts` and `match-access.ts` the permission checks (owner, staff, admin), `storage.ts` the data access, `bracket-generator.ts` the brackets and leagues and `email.ts` the email. On Vercel, `api/index.ts` wraps the same Express app as a serverless function, and `vercel.json` sends `/api/*` to it and everything else to the SPA.
- **Database** – Neon Postgres; the schema (servers, channels, tournaments, teams, matches, registrations, notifications, users, achievements and more) is defined once in `shared/schema.ts` and shared by the client and server.
- **Payments** – none.
- **Hosting** – Vercel for both the static front end and the API function.

```mermaid
flowchart LR
  U[Browser<br/>React SPA] -->|/api/*| F[Vercel function<br/>Express API]
  F --> DB[(Neon Postgres<br/>Drizzle ORM)]
  F --> B[Vercel Blob<br/>images]
  F --> R[Resend<br/>email]
  U --> M[Mixpanel<br/>analytics]
  V[Vercel CDN] -->|static files| U
```

The `mobile/` folder contains separate React Native (Expo) feature modules; it is not part of the web deploy.

## My role

I designed, product-managed and built this, and I own the product, design and architecture decisions.

## Run locally

Requirements: Node.js and a PostgreSQL database (for example a free Neon database).

```bash
npm install
cp .env.example .env   # then fill in your own values
npm run db:push        # create the tables with Drizzle Kit
npm run dev            # starts the API and the Vite dev server on http://localhost:8080
```

Other scripts:

```bash
npm run build          # build the client (Vite) and the server (esbuild) into dist/
npm start              # run the production build
npm run check          # TypeScript type check
```

Environment variables (names only; see `.env.example`):

`DATABASE_URL`, `SESSION_SECRET`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `BLOB_READ_WRITE_TOKEN`, `VITE_MIXPANEL_TOKEN`, `SKIP_EMAIL_VERIFICATION` (set to `true` to skip email verification locally), `PORT`

## License

MIT – see [LICENSE](LICENSE).
