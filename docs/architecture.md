# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

These decisions keep presentation, business logic, and persistence responsibilities separate while satisfying the API contract.

- Presentation tier decision: Keep route components focused on rendering. Fetch through the shared API client and provide accessible loading, empty, success, and error states.
- Logic tier decision: Keep API behavior and validation in explicit service functions; translate invalid input and missing resources into deliberate 4xx responses.
- Data tier decision: Enforce required fields and defaults in Mongoose schemas. Seed stable demo data with idempotent upserts and preserve unrelated user data.
- Activity tracking approach: Validate input shape, ObjectId format, and user/team existence before saving. Store the submitted user, team, type, and minutes with server-computed points and occurrence time.
- Team management approach: Reject a missing or blank name with `400`; retain the submitted name and mascot and support the members array.
- Leaderboard approach: Aggregate activity points by team, sort totals highest-first, and assign 1-based ranks.
- Workout suggestions approach: Find the user by email and recommend workouts aligned with their fitness goal or recent activity, including a reason. Return a deliberate 4xx when no user matches.

## Test plan

Run these checks and record each command's actual result before considering the implementation complete. A failure indicates the following area needs investigation:

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` — model required fields/defaults or idempotent seed behavior.
- API command: `npm run test:api --prefix octofit-tracker/backend` — route/service behavior, validation, status codes, aggregation, or recommendation logic.
- Frontend command: `npm test --prefix octofit-tracker/frontend` — API integration, rendered content, or accessible loading/empty/error states.
- Backend build command: `npm run build --prefix octofit-tracker/backend` — backend TypeScript types or compilation.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` — frontend TypeScript types or Vite production build.
