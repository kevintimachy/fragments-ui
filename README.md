# Fragments UI

A React and Vite web app for manually testing the authenticated [Fragments API](https://github.com/kevintimachy/fragments). It signs users in with the Amazon Cognito Hosted UI and sends the returned ID token as a Bearer token to the API.

## Features

- **Sign in / sign out** with Amazon Cognito (`openid` and `email` scopes).
- **List** your fragments with their metadata (type, size, created and updated times).
- **Create** a fragment of any supported type:
  - text types (`text/plain`, `text/markdown`, `text/html`, `text/csv`, `application/json`, `application/yaml`) are typed into a text box; JSON is checked before it is sent.
  - image types (`image/png`, `image/jpeg`, `image/webp`, `image/gif`, `image/avif`) are uploaded with a file picker.
- **View as** any format the fragment can be converted to, using the `Accept` header. Images are shown in the page with a download link.
- **Edit** a fragment (`PUT`): text is loaded into the editor; images are replaced with a new file of the same type.
- **Delete** a fragment (`DELETE`), after a confirmation.

| Fragment type      | Can be viewed as                         |
| ------------------ | ---------------------------------------- |
| `text/plain`       | `.txt`                                   |
| `text/markdown`    | `.md`, `.html`, `.txt`                   |
| `text/html`        | `.html`, `.txt`                          |
| `text/csv`         | `.csv`, `.txt`, `.json`                  |
| `application/json` | `.json`, `.yaml`, `.txt`                 |
| `application/yaml` | `.yaml`, `.txt`                          |
| any image type     | `.png`, `.jpg`, `.webp`, `.gif`, `.avif` |

## Prerequisites

- Node.js 20.19+ and npm
- An Amazon Cognito User Pool, app client and Hosted UI domain
- A running Fragments API (local or deployed on Amazon ECS), configured with the same Cognito user pool and app client

## Configure

Install dependencies and copy `.env.example` to `.env`. `.env` is ignored by Git.

```sh
npm install
cp .env.example .env
```

| Variable                          | Description                                                                                                   |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `VITE_API_URL`                    | Base URL of the Fragments API: `http://localhost:8080` locally, or the ECS load balancer's URL when deployed. |
| `VITE_AWS_COGNITO_POOL_ID`        | Cognito User Pool ID.                                                                                         |
| `VITE_AWS_COGNITO_CLIENT_ID`      | Cognito app client ID.                                                                                        |
| `VITE_AWS_COGNITO_DOMAIN`         | Cognito Hosted UI domain.                                                                                     |
| `VITE_OAUTH_SIGN_IN_REDIRECT_URL` | URL to return to after sign-in, for example `http://localhost:1234`.                                          |

In Cognito, add the exact redirect URL as an allowed callback URL and sign-out URL. Vite reads these values when it starts, so restart `npm run dev` after changing `.env`.

## Run and verify

```sh
npm run dev
```

Open `http://localhost:1234`, sign in, then:

1. Create a fragment (for example Markdown, or upload a PNG) and confirm it appears under **Your fragments**.
2. Use **View as** to see it converted (Markdown → HTML, PNG → JPEG).
3. **Edit** it, and check that its size and updated time change.
4. **Delete** it, and check that it disappears from the list.

## Running with Docker

The `Dockerfile` builds the static site with Vite and serves it with unprivileged nginx on port 8080. Vite bakes the `VITE_*` values into the build, so pass them as build arguments:

```sh
docker build -t fragments-ui \
  --build-arg VITE_API_URL=http://localhost:8080 \
  --build-arg VITE_AWS_COGNITO_POOL_ID=... \
  --build-arg VITE_AWS_COGNITO_CLIENT_ID=... \
  --build-arg VITE_AWS_COGNITO_DOMAIN=... \
  --build-arg VITE_OAUTH_SIGN_IN_REDIRECT_URL=http://localhost:8080 \
  .
docker run --rm -p 8080:8080 fragments-ui
```

## Scripts

| Script                 | Purpose                                          |
| ---------------------- | ------------------------------------------------ |
| `npm run dev`          | Starts the Vite development server on port 1234. |
| `npm run build`        | Builds the deployable static site into `dist/`.  |
| `npm run preview`      | Serves the production build locally.             |
| `npm run lint`         | Checks JavaScript and JSX with ESLint.           |
| `npm run format`       | Formats the project with Prettier.               |
| `npm run format:check` | Checks formatting without changing files.        |
| `npm run check`        | Runs linting followed by a production build.     |

## Project structure

```text
fragments-ui/
├── src/
│   ├── main.jsx                  # Cognito auth provider setup
│   ├── App.jsx                   # Fragment list, create, view, edit, delete
│   ├── FragmentContentInput.jsx  # Text box or file picker, depending on type
│   ├── api.js                    # Fragments API calls (GET, POST, PUT, DELETE)
│   ├── formats.js                # Supported types and conversions
│   └── App.css, index.css
├── Dockerfile
└── vite.config.js
```
