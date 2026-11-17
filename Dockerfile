# Dockerfile for the fragments-ui web app
# Multi-stage build: install dependencies, build the static site with Vite,
# then serve only the built files with nginx (no node.js in the final image).

###############################################################################
# Stage 0: install dependencies (including devDependencies, needed to build)
FROM node:25.6.1-alpine@sha256:b9b5737eabd423ba73b21fe2e82332c0656d571daf1ebf19b0f89d0dd0d3ca93 AS dependencies

ENV NPM_CONFIG_LOGLEVEL=warn \
    NPM_CONFIG_COLOR=false

WORKDIR /app

# Copy only the package files first so this layer is cached
# until our dependencies actually change
COPY package*.json ./

# Exact versions from package-lock.json
RUN npm ci

###############################################################################
# Stage 1: build the static site
FROM node:25.6.1-alpine@sha256:b9b5737eabd423ba73b21fe2e82332c0656d571daf1ebf19b0f89d0dd0d3ca93 AS build

# Vite bakes VITE_* values into the JavaScript at build time, so they are
# passed in as build args (e.g., --build-arg VITE_API_URL=...) instead of a .env file
ARG VITE_API_URL \
    VITE_AWS_COGNITO_POOL_ID \
    VITE_AWS_COGNITO_CLIENT_ID \
    VITE_AWS_COGNITO_DOMAIN \
    VITE_OAUTH_SIGN_IN_REDIRECT_URL

ENV VITE_API_URL=${VITE_API_URL} \
    VITE_AWS_COGNITO_POOL_ID=${VITE_AWS_COGNITO_POOL_ID} \
    VITE_AWS_COGNITO_CLIENT_ID=${VITE_AWS_COGNITO_CLIENT_ID} \
    VITE_AWS_COGNITO_DOMAIN=${VITE_AWS_COGNITO_DOMAIN} \
    VITE_OAUTH_SIGN_IN_REDIRECT_URL=${VITE_OAUTH_SIGN_IN_REDIRECT_URL}

WORKDIR /app

COPY --from=dependencies /app/node_modules ./node_modules
COPY . .

# Outputs the static site to /app/dist
RUN npm run build

###############################################################################
# Stage 2: serve the static site with nginx
# The unprivileged image runs nginx as a non-root user, listening on port 8080
FROM nginxinc/nginx-unprivileged:1.30.6-alpine@sha256:f5116ed4606f3eb015dd4a8e28cb9b351476dc0ad4bc6e9f93b19cec130cdf03 AS production

LABEL maintainer="Kevin Timachy <kevintimachy@gmail.com>"
LABEL description="Fragments UI testing web app"

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080

# Alpine has wget (via BusyBox) but not curl. Use 127.0.0.1, since localhost
# resolves to IPv6 (::1) first and nginx only listens on IPv4 here
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD ["wget", "-qO-", "http://127.0.0.1:8080/"]
