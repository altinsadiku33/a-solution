# A Solution — Life Plan System

Personal operating system for tracking income, goals, savings, and weekly rhythm.

## Tech Stack

| Layer    | Technology                          |
| -------- | ----------------------------------- |
| Frontend | Next.js 14, React 18, Tailwind CSS  |
| Backend  | Express.js, TypeScript, Prisma ORM  |
| Database | PostgreSQL                          |

## Project Structure

```
a-solution/
├── backend/            # Express API + Prisma
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── src/
│   │   ├── index.ts
│   │   └── routes/
│   │       ├── checks.ts
│   │       ├── goals.ts
│   │       ├── savings.ts
│   │       ├── schedule.ts
│   │       ├── principles.ts
│   │       └── roadmap.ts
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── frontend/           # Next.js App
│   ├── app/
│   ├── components/
│   ├── .env.example
│   ├── package.json
│   ├── next.config.js
│   ├── tailwind.config.ts
│   └── tsconfig.json
├── package.json        # Root scripts (runs both)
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

Copy the example env files and fill in your values:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

Edit `backend/.env` with your PostgreSQL connection string:

```env
DATABASE_URL="postgresql://postgres:your_password@localhost:5432/a_solution?schema=public"
PORT=4000
CORS_ORIGIN="http://localhost:3000"
```

### 3. Set up the database

Create the database if it doesn't exist:

```bash
createdb a_solution
```

Push the Prisma schema to your database and seed it:

```bash
npm run db:push          # creates tables
npm run db:seed          # populates initial data
```

### 4. Start development servers

```bash
npm run dev
```

This runs both servers concurrently:

| Service  | URL                        |
| -------- | -------------------------- |
| Frontend | http://localhost:3000       |
| Backend  | http://localhost:4000       |

The Next.js frontend proxies `/api/*` requests to the Express backend automatically.

### 5. Production build

```bash
npm run build            # builds both backend and frontend
npm start                # starts both in production mode
```

## Available Scripts

### Root

| Script               | Description                                  |
| -------------------- | -------------------------------------------- |
| `npm run dev`        | Start both frontend and backend in dev mode  |
| `npm run build`      | Build both for production                    |
| `npm start`          | Start both in production mode                |
| `npm run install:all`| Install all backend + frontend deps          |
| `npm run db:push`    | Push Prisma schema to database               |
| `npm run db:seed`    | Seed database with initial data              |
| `npm run db:studio`  | Open Prisma Studio (database GUI)            |

### Backend (`cd backend`)

| Script            | Description                    |
| ----------------- | ------------------------------ |
| `npm run dev`     | Start Express with hot-reload  |
| `npm run build`   | Compile TypeScript to `dist/`  |
| `npm start`       | Run compiled production build  |

### Frontend (`cd frontend`)

| Script            | Description                    |
| ----------------- | ------------------------------ |
| `npm run dev`     | Start Next.js dev server       |
| `npm run build`   | Build for production           |
| `npm start`       | Start production server        |

## API Endpoints

| Method | Endpoint                | Description                    |
| ------ | ----------------------- | ------------------------------ |
| GET    | `/api/health`           | Health check                   |
| GET    | `/api/stats`            | Dashboard statistics           |
| GET    | `/api/checks`           | Get all check items            |
| POST   | `/api/checks`           | Create a check item            |
| PUT    | `/api/checks/:id`       | Update a check item            |
| DELETE | `/api/checks/:id`       | Delete a check item            |
| GET    | `/api/goals`            | Get all goals                  |
| POST   | `/api/goals`            | Create a goal                  |
| PUT    | `/api/goals/:id`        | Update a goal                  |
| DELETE | `/api/goals/:id`        | Delete a goal                  |
| GET    | `/api/savings`          | Get savings current/target     |
| POST   | `/api/savings`          | Update savings                 |
| GET    | `/api/schedule`         | Get schedule blocks            |
| POST   | `/api/schedule`         | Create a schedule block        |
| PUT    | `/api/schedule/:id`     | Update a schedule block        |
| DELETE | `/api/schedule/:id`     | Delete a schedule block        |
| GET    | `/api/principles`       | Get all principles             |
| POST   | `/api/principles`       | Create a principle             |
| PUT    | `/api/principles/:id`   | Update a principle             |
| DELETE | `/api/principles/:id`   | Delete a principle             |
| GET    | `/api/roadmap`          | Get roadmap phases + items     |
| POST   | `/api/roadmap/phases`   | Create a phase                 |
| PUT    | `/api/roadmap/phases/:id` | Update a phase               |
| DELETE | `/api/roadmap/phases/:id` | Delete a phase               |
| POST   | `/api/roadmap/items`    | Create a roadmap item          |
| PUT    | `/api/roadmap/items/:id`| Update a roadmap item          |
| DELETE | `/api/roadmap/items/:id`| Delete a roadmap item          |

## GitHub (push from this machine)

This repo uses the [GitHub CLI](https://cli.github.com/) (`gh`) as the credential helper for HTTPS so pushes use the account you log in with (not another GitHub user saved in Keychain).

1. Install CLI if needed: `brew install gh`
2. Sign in as **altinsadiku33**: `gh auth login` (choose GitHub.com, HTTPS, and authenticate in the browser)
3. Wire Git for HTTPS: `gh auth setup-git` (optional if you only use this repo’s local helper)
4. Push: `git push -u origin main`

Remote: `https://github.com/altinsadiku33/a-solution.git` (branch `main`).
