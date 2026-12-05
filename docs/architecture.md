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

Record your plan here before editing code.

- Presentation tier decision: Each capability page in `octofit-tracker/frontend/src/components` fetches through `getJson` in `src/api/client.ts` and renders its own loading (`role="status"`), empty, success, and error (`role="alert"`) states. The workouts page requests the seeded demo user's email (`mona@example.com`), since there is no authentication.
- Logic tier decision: Business behavior lives in explicit functions in `octofit-tracker/backend/src/services/octofitService.ts`. Routes in `src/routes/api.ts` only pass through input and map errors to status codes. Malformed IDs and missing required fields return `400`, and missing referenced records return `404`.
- Data tier decision: Required fields are declared in the Mongoose schemas under `src/models`, matching the data contract tests: `User` (`name`, `email`, `fitnessGoal`), `Team` (`name`, `mascot`), `Activity` (`user`, `team`, `type`), and `Workout` (`focus`, `minutes`, `difficulty`). Seed data stays upserted, and nothing is cleared.
- Activity tracking approach: `POST /api/activities` takes `userId`, `teamId`, `type`, and `minutes`. It checks that both IDs are well-formed ObjectIds and that the user and team exist, then stores them as `user` and `team`. `points` equals `minutes`, which the leaderboard test relies on, and `occurredAt` is set to the server time.
- Team management approach: `POST /api/teams` requires `name` and accepts `mascot` and `members` (user IDs, each validated). When a member is added, their `team` is reassigned and they are removed from any previous team's `members`, following the seed reconciliation pattern. Listing returns the stored `name` and `mascot`.
- Leaderboard approach: Start from each `Team`, left-join its `Activity` documents, sum their `points`, and sort by `totalPoints` descending, then by team name. `rank` is the 1-based position in that order. Teams with no activity are included with 0 points.
- Workout suggestions approach: Look up the user by trimmed, case-insensitive email, and return `404` if none matches. Map each activity type to a focus (`run` and `cycle` to `endurance`, `strength` to `strength`). Rank workouts by focus match to the user's most recent activity, using `fitnessGoal` as the tiebreaker. The first suggestion's `reason` names the matched focus and the activity or goal behind it.

## Test plan

Record the commands you run and what each failure means. 

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
- API command: `npm run test:api --prefix octofit-tracker/backend`
- Frontend command: `npm test --prefix octofit-tracker/frontend`
- Backend build command: `npm run build --prefix octofit-tracker/backend`
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
