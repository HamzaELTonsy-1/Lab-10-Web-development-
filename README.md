# CSE343 Web Development — Lab 10

## Lab 9 project carried forward

This project is the Lab 9 **Course Management API**. The existing Mongoose `Course` model and `/api/courses` CRUD routes are kept. Lab 10 adds Docker, Docker Compose, environment-based configuration, a health endpoint and test, and a GitHub Actions CI workflow.

## Project structure

```text
course-api/
├── .github/
│   └── workflows/
│       └── ci.yml
├── models/
│   ├── Course.js
│   └── Tweet.js
├── routes/
│   ├── courseRouter.js
│   └── tweetRouter.js
├── client/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── api.js
│   │   └── styles.css
│   ├── package.json
│   └── server.mjs
├── app.js
├── app.test.js
├── server.js
├── Dockerfile
├── compose.yaml
├── .dockerignore
├── .env.example
├── .env.docker.example
├── .gitignore
├── package.json
└── package-lock.json
```

- `app.js` creates and exports the Express app. This lets tests import the app without starting a server or connecting to MongoDB.
- `server.js` reads `PORT` and `MONGO_URI`, connects to MongoDB, and listens on `0.0.0.0`.
- `app.test.js` tests `GET /api/health` with Jest and Supertest.
- `models/Tweet.js` and `routes/tweetRouter.js` provide the Mini-Twitter bonus API.
- `client/` contains a simple React Mini-Twitter page: create tweets, view the feed, like tweets, and delete your own tweets.
- `Dockerfile` builds the backend image.
- `compose.yaml` starts the backend and MongoDB with a persistent data volume.
- `.github/workflows/ci.yml` runs the test and verifies that the Docker image builds.

## Important first-time setup

The Lab 9 ZIP did not contain Jest or Supertest. They are now listed in `package.json`. From this project folder, run this once on a computer with internet access:

```bash
npm install
```

This installs Jest and Supertest and refreshes `package-lock.json`. Keep the refreshed `package-lock.json` in the project and push it to GitHub. The Dockerfile and CI workflow use `npm ci`, which requires `package.json` and `package-lock.json` to match.

Do not copy your real `.env` file into GitHub or the Docker image. The ZIP you received should use `.env.example` as a template.

## Task 1 — Dockerize the backend

1. Install and start Docker Desktop.
2. Open a terminal in this project folder.
3. Check Docker:

   ```bash
   docker --version
   ```

4. Build the image:

   ```bash
   docker build -t course-api .
   ```

5. Confirm it exists:

   ```bash
   docker images
   ```

The Dockerfile uses Node `22.21.0`, installs production dependencies, copies the backend, runs as the non-root `node` user, and starts `server.js`.

## Task 2 — Add MongoDB with Docker Compose

Run both services together:

```bash
docker compose up --build
```

Compose starts MongoDB and waits for its health check before starting the backend. The backend connects to MongoDB using the Compose service hostname `mongo`, not `localhost`. The `mongo_data` volume preserves database data when containers are recreated.

Open:

```text
http://localhost:5000/api/health
```

Expected response:

```json
{"status":"ok"}
```

Stop the services with `Ctrl+C`, then remove the containers with:

```bash
docker compose down
```

To also delete the database volume and its data, use `docker compose down -v`.

## Task 3 — Read PORT and MONGO_URI from environment variables

The server uses:

```js
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;
app.listen(PORT, "0.0.0.0", ...);
```

For running Node directly on your computer:

1. Make a copy of `.env.example` named `.env`.
2. Set `MONGO_URI` to your own local MongoDB or MongoDB Atlas connection string.
3. Run:

   ```bash
   npm start
   ```

For `docker run` with MongoDB running on your computer, copy `.env.docker.example` to `.env` and run:

```bash
docker run --env-file .env -p 5000:5000 course-api
```

The `.env.docker.example` file uses `host.docker.internal` because `localhost` inside a container refers to that container, not to your computer.

For Docker Compose, the backend receives `MONGO_URI` from `compose.yaml` and connects to the `mongo` service automatically.

## Task 4 — Deploy backend and MongoDB on Railway

These steps require your own GitHub and Railway accounts. The source code is prepared, but the account-side deployment and public URL must be created from your accounts.

### A. Push the project to GitHub

1. Create a GitHub repository for this project.
2. Commit and push the project files to the `main` branch.
3. Make sure `.env` is not committed. Only commit `.env.example`.

### B. Create the Railway project and backend service

1. Sign in to Railway using GitHub.
2. Choose **New Project → Deploy from GitHub repo**.
3. Select this repository. Railway should detect the root `Dockerfile` and build the backend.
4. Open the project canvas and choose **New → Database → MongoDB**.

### C. Connect the backend to Railway MongoDB

1. Open the backend service → **Variables** → **New Variable**.
2. Add this variable:

   ```text
   MONGO_URI=${{MongoDB.MONGO_URL}}
   ```

   If you named the Railway database service something other than `MongoDB`, use that exact service name before `.MONGO_URL`.
3. Apply the variable change and let Railway redeploy.

Railway supplies `PORT` at runtime. The server already reads `process.env.PORT` and listens on `0.0.0.0`, so do not hard-code a Railway port.

### D. Generate a public domain

1. Open the backend service → **Settings → Networking**.
2. Click **Generate Domain**.
3. If Railway asks for a port, enter `5000` as the app's fallback/listen port.
4. Open `https://YOUR-DOMAIN.up.railway.app/api/health`.

Expected response:

```json
{"status":"ok"}
```

Save the generated Railway URL for submission.

## Task 5 — Add the health test and GitHub Actions CI; turn on Wait for CI

The health endpoint is in `app.js`:

```js
app.get("/api/health", (req, res) => {
    res.status(200).json({ status: "ok" });
});
```

The Jest/Supertest test is in `app.test.js`. Run it locally:

```bash
npm test
```

The workflow is already created at `.github/workflows/ci.yml`. It runs on pushes and pull requests targeting `main` and performs:

1. Checkout the repository.
2. Set up Node.js 22.
3. Run `npm ci`.
4. Run `npm test`.
5. Build the Docker image as a final build check.

Commit and push the workflow. In GitHub, open the repository's **Actions** tab and confirm the run is green.

To make Railway wait for this check:

1. Open your Railway backend service → **Settings**.
2. Enable **Wait for CI**.
3. Ensure the GitHub Actions workflow runs on `push` to the same branch Railway deploys (`main`).

## Task 6 — Break the test, verify deployment is skipped, then fix it

This step must be performed in your GitHub/Railway accounts to produce the required red and green Actions screenshots.

1. Open `app.test.js` and temporarily change:

   ```js
   expect(response.body).toEqual({ status: "ok" });
   ```

   to:

   ```js
   expect(response.body).toEqual({ status: "not-ok" });
   ```

2. Commit and push this intentional failing test to `main`.
3. Open GitHub **Actions** and capture a screenshot showing the failed (red) workflow.
4. Check Railway: with **Wait for CI** enabled, the deployment for that commit should be skipped/held because the CI check failed.
5. Restore the expected value to `{ status: "ok" }`.
6. Commit and push the fix.
7. Confirm GitHub Actions is green and Railway deploys the fixed commit.
8. Capture a screenshot of the successful (green) workflow.

Do not leave the intentionally failing test in your final submission.

## Lab 10 submission checklist

- [ ] Backend Docker image builds successfully.
- [ ] `docker compose up --build` starts the API and MongoDB.
- [ ] `GET /api/health` returns `{"status":"ok"}`.
- [ ] `PORT` and `MONGO_URI` are read from environment variables.
- [ ] Backend and MongoDB are deployed on Railway.
- [ ] Railway public backend URL is saved.
- [ ] GitHub Actions CI workflow succeeds on `main`.
- [ ] Railway **Wait for CI** is enabled.
- [ ] Screenshot of one failed (red) GitHub Actions run.
- [ ] Screenshot of one successful (green) GitHub Actions run.

### Bonus — simple Mini-Twitter React frontend

The bonus frontend is included in the `client` folder. It has a simple page where users can publish tweets, see the latest feed, like tweets, and delete their own tweets. Tweets are stored in the same MongoDB database through the backend API.

#### Run locally

1. Start the backend and MongoDB from the main project folder:

   ```bash
   docker compose up --build
   ```

2. Open a second terminal and go to the frontend folder:

   ```bash
   cd client
   npm install
   npm run dev
   ```

3. Open `http://localhost:5173`. The frontend connects to `http://localhost:5000` by default.

#### Deploy the frontend as a second Railway service

1. First deploy the backend and MongoDB using the Lab 10 steps above. Copy the public backend URL, for example `https://your-api.up.railway.app` (do not add `/api`).
2. In the same Railway project, add a new service from the same GitHub repository.
3. In the new frontend service settings, set **Root Directory** to `/client`.
4. Set the build command to `npm run build` and the start command to `npm start`.
5. In the frontend service's **Variables**, add:

   ```text
   VITE_API_URL=https://your-api.up.railway.app
   ```

6. Deploy the frontend service and generate a public domain for it.
7. Copy the frontend's public URL and add it to the backend service's `CLIENT_URL` variable. Redeploy the backend so its CORS settings allow the frontend.
8. Open the frontend URL and test creating and liking a tweet.

The frontend build uses Vite. The `client/server.mjs` file serves the built `dist` folder on Railway's `PORT`.
