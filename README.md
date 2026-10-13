# Fragments UI

A React and Vite web app for manually exercising the authenticated Fragments API. It signs users in through Amazon Cognito Hosted UI, lists their fragments, and creates UTF-8 plain-text fragments.

## Prerequisites

- Node.js 20.19+ and npm
- An Amazon Cognito User Pool, app client, and Hosted UI domain
- A running Fragments API (local or deployed), configured to accept the same Cognito user pool and app client

## Configure

Install dependencies and copy `.env.example` to `.env`. `.env` is intentionally ignored by Git.

```sh
npm install
```

```sh
cp .env.example .env
```

In Cognito, add the exact redirect URL as an allowed callback URL and sign-out URL. The app requests the `openid` and `email` scopes and sends the returned ID token as a Bearer token to the API.

## Run and verify

```sh
npm run dev
```

Open the printed localhost URL, sign in, create a text fragment, then confirm it appears under **Your fragments**. To target an EC2-hosted API, replace only `VITE_API_URL`, restart Vite, and ensure that API's CORS policy permits the localhost origin.

```sh
npm run lint
npm run build
# or both
npm run check
```

## Scripts

| Script            | Purpose                                          |
| ----------------- | ------------------------------------------------ |
| `npm run dev`     | Starts the Vite development server on port 1234. |
| `npm run build`   | Builds the deployable static site into `dist/`.  |
| `npm run preview` | Serves the production build locally.             |
| `npm run lint`    | Checks JavaScript and JSX with ESLint.           |
| `npm run format`  | Formats the project with Prettier.               |
| `npm run check`   | Runs linting followed by a production build.     |
