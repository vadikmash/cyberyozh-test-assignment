# Margin

[Open the live reader](https://margin-reader-4ynh.onrender.com)

Margin is a three-page JSONPlaceholder reader built for CyberYozh’s take-home assignment. Open the post index, follow a title to the full article, and join its discussion. The source uses Next.js 16.5.0, the App Router, and strict TypeScript.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). No API key is required.

## Run the production container

```sh
docker build -t margin-reader .
docker run --rm -p 3000:3000 margin-reader
```

The multi-stage build copies Next.js standalone output, static assets and local fonts into a non-root runtime. The server honors the hosting provider's `PORT`. The `/health` endpoint checks the app independently of JSONPlaceholder.

## Routes and data

| URL | Behavior | Upstream request |
| --- | --- | --- |
| `/` | Server-render 12 snippets, then append 12 at a time | `GET /posts?_start=0&_limit=12` and subsequent offsets |
| `/post-42` | Read the entire article | `GET /posts/42` |
| `/post-42-comments` | Read the discussion and submit a comment | `GET /posts/42`, then `GET` or `POST /posts/42/comments` |

The file `app/[slug]/page.tsx` handles both hyphenated URL shapes. Its parser accepts canonical positive integer IDs. The page returns a 404 for an invalid slug or a missing article. The server validates upstream responses, checks submitted fields and applies a timeout to each request.

JSONPlaceholder acknowledges writes without persisting them. Margin displays confirmed comments immediately and stores them per article in the current tab's `sessionStorage`. Failed submissions retain the draft. Local keys distinguish multiple responses that receive the same simulated ID.

## Verify

```sh
npm run lint
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
```

The browser suite builds the production app and tests it in desktop and mobile Chromium. Its local JSONPlaceholder fixture makes short final pages, retries, missing posts and repeated comment IDs reproducible. To point the application at a compatible service, set `JSONPLACEHOLDER_BASE_URL` in the server environment.

## Hosting

`render.yaml` describes a free Docker web service in Frankfurt. Render builds the Dockerfile and deploys a new version on every push to `main`. Free Render services sleep after 15 idle minutes, so the first visit may take about a minute. [Render free services](https://render.com/docs/free)

Baskervville is distributed under the SIL Open Font License. See [the font license](public/fonts/OFL.txt).
