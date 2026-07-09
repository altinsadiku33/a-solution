# A Solution — Life Plan System

A personal operating system for tracking goals, income, savings, roadmap, and
weekly rhythm — with a settings-driven customization engine so you can build
new trackers (new sections, fields, computed values) without touching code.

## Tech Stack

| Layer    | Technology                          |
| -------- | ------------------------------------ |
| Frontend | Next.js 14, React 18                 |
| Backend  | Express.js, TypeScript, Prisma ORM   |
| Database | PostgreSQL                           |
| Auth     | JWT (email + password)               |

## How it's structured

Every page you see — Goals, Income, Roadmap, Rhythm, Savings, Actions — is
data, not code. Each is a `SectionDef`: a name, an icon, a nav position, and a
list of `FieldDef`s (text, number, currency, percent, date, boolean, choice,
linked record, or computed formula). The actual records are `Entry` rows
whose `values` are validated against those field definitions at request time.

This means:
- **Renaming, hiding, reordering, or deleting** any section (including the
  ones listed above) is a Settings action, not a code change.
- **New sections** — a habit tracker, a reading list, anything shaped like a
  list of records — are built entirely from the Settings UI.
- **Computed fields** (like Income's tax/savings math) are formulas
  (`hours * rate * 52 / 12`) evaluated by a small hand-written expression
  parser — never `eval()`.
- **View types** — `list`, `grid_by_day` (e.g. a weekly grid), `timeline`
  (grouped, e.g. roadmap phases), `calculator` (highlights formula fields) —
  are chosen per section.

See `backend/src/lib/dynamicSchema.ts` and `backend/src/lib/formula.ts` for
the validation/evaluation internals, and `frontend/app/settings/page.tsx` for
the section builder.

## Project Structure

```
a-solution/
├── backend/                    # Express API + Prisma
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts             # demo account + example sections
│   ├── scripts/
│   │   └── migrate-to-generic.ts  # one-off: legacy tables -> generic engine
│   ├── src/
│   │   ├── index.ts
│   │   ├── lib/
│   │   │   ├── crudRouter.ts      # generic CRUD factory (Zod-validated)
│   │   │   ├── dynamicSchema.ts   # per-field validation + relation checks
│   │   │   └── formula.ts         # safe formula parser/evaluator
│   │   ├── middleware/auth.ts     # JWT verification
│   │   └── routes/
│   │       ├── auth.ts            # register / login / me
│   │       ├── sections.ts        # section + field CRUD
│   │       └── sectionEntries.ts  # entry CRUD, scoped by section
│   ├── .env.example
│   └── package.json
├── frontend/                   # Next.js App
│   ├── app/
│   │   ├── s/[key]/            # generic section renderer (all 4 view types)
│   │   ├── settings/           # section builder (create/edit/reorder/hide)
│   │   ├── login/ register/
│   │   └── page.tsx             # dashboard
│   ├── components/
│   │   ├── Nav.tsx              # renders sections dynamically
│   │   └── FieldInput.tsx       # per-field-type input + display rendering
│   ├── hooks/useResource.ts     # shared fetch/create/update/delete hook
│   ├── lib/sections.ts          # shared section/field/entry types
│   ├── .env.example
│   └── package.json
├── package.json                 # root scripts (runs both)
└── README.md
```

## Prerequisites

- **Node.js** >= 18
- **PostgreSQL** running locally (or a remote connection string)

## Getting Started

### 1. Clone & install dependencies

```bash
npm install              # installs root (concurrently)
npm run install:all      # installs backend + frontend deps
```

### 2. Configure environment

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

Edit `backend/.env`:

```env
DATABASE_URL="postgresql://postgres:your_password@localhost:5432/a_solution?schema=public"
PORT=4000
JWT_SECRET="<random string>"
CORS_ORIGIN="http://localhost:3000"
```

Generate `JWT_SECRET` with `openssl rand -hex 32` — it signs login tokens, so
use a real random value, not the placeholder, especially for anything beyond
local dev.

### 3. Set up the database

```bash
createdb a_solution
npm run db:migrate       # applies migrations (never use `prisma db push`)
npm run db:seed          # creates a demo account + example sections
```

The seed script prints a demo login (`demo@example.com` / `password123`) —
change that password (or delete the account and register your own) before
this ever runs anywhere but your own machine.

### 4. Start development servers

```bash
npm run dev
```

| Service  | URL                    |
| -------- | ---------------------- |
| Frontend | http://localhost:3000  |
| Backend  | http://localhost:4000  |

### 5. Production build

```bash
npm run build
npm start
```

## Available Scripts

### Root

| Script                | Description                                  |
| ---------------------- | --------------------------------------------- |
| `npm run dev`          | Start both frontend and backend in dev mode  |
| `npm run build`        | Build both for production                    |
| `npm start`            | Start both in production mode                |
| `npm run install:all`  | Install all backend + frontend deps          |
| `npm run db:migrate`   | Apply Prisma migrations                      |
| `npm run db:seed`      | Seed database with a demo account + sections |
| `npm run db:studio`    | Open Prisma Studio (database GUI)            |

### Backend (`cd backend`)

| Script              | Description                    |
| -------------------- | ------------------------------- |
| `npm run dev`        | Start Express with hot-reload  |
| `npm run build`      | Compile TypeScript to `dist/`  |
| `npm start`          | Run compiled production build  |
| `npm run db:generate`| Regenerate the Prisma client   |

### Frontend (`cd frontend`)

| Script            | Description                    |
| ----------------- | ------------------------------- |
| `npm run dev`     | Start Next.js dev server       |
| `npm run build`   | Build for production           |
| `npm start`       | Start production server        |

## API

Every route except `/api/health` and `/api/auth/*` requires
`Authorization: Bearer <token>` (obtained from `/api/auth/login` or
`/api/auth/register`).

| Method | Endpoint                          | Description                              |
| ------ | ---------------------------------- | ----------------------------------------- |
| GET    | `/api/health`                      | Health check (no auth)                    |
| POST   | `/api/auth/register`               | Create an account, returns a token        |
| POST   | `/api/auth/login`                  | Returns a token                           |
| GET    | `/api/auth/me`                     | Current user                              |
| GET    | `/api/stats`                       | Dashboard summary (goals/actions/savings) |
| GET    | `/api/sections`                    | List your sections (with field defs)      |
| POST   | `/api/sections`                    | Create a section                          |
| PUT    | `/api/sections/:id`                | Update a section (rename/reorder/hide/fields) |
| DELETE | `/api/sections/:id`                | Delete a section (blocked for Home)       |
| GET    | `/api/sections/:key/entries`       | List entries in a section                 |
| POST   | `/api/sections/:key/entries`       | Create an entry (validated against fields) |
| PUT    | `/api/sections/:key/entries/:id`   | Update an entry                            |
| DELETE | `/api/sections/:key/entries/:id`   | Delete an entry                            |

There are no fixed `/api/goals`, `/api/income`, etc. endpoints anymore —
Goals, Income, and the rest are just sections reachable through the two
`/api/sections*` routes above, keyed by their `key` (e.g. `goals`, `income`).

## GitHub (push from this machine)

This repo uses the [GitHub CLI](https://cli.github.com/) (`gh`) as the credential helper for HTTPS so pushes use the account you log in with (not another GitHub user saved in Keychain).

1. Install CLI if needed: `brew install gh`
2. Sign in as **altinsadiku33**: `gh auth login` (choose GitHub.com, HTTPS, and authenticate in the browser)
3. Wire Git for HTTPS: `gh auth setup-git` (optional if you only use this repo's local helper)
4. Push: `git push -u origin main`

Remote: `https://github.com/altinsadiku33/a-solution.git` (branch `main`).
