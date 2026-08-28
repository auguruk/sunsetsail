# --- deps: install workspace dependencies (cached separately from source) ---
FROM node:22-slim AS deps
WORKDIR /app
COPY package.json ./
COPY server/package.json server/package.json
COPY client/package.json client/package.json
RUN npm install

# --- build: compile server (tsc) and client (vite) ---
FROM deps AS build
COPY server server
COPY client client
RUN npm run build

# --- runtime: only production deps + built output ---
FROM node:22-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV DATA_DIR=/app/data

COPY package.json ./
COPY server/package.json server/package.json
RUN npm install --workspace server --omit=dev

COPY --from=build /app/server/dist server/dist
COPY --from=build /app/client/dist client/dist

RUN mkdir -p /app/data
VOLUME ["/app/data"]

EXPOSE 4000
CMD ["node", "server/dist/index.js"]
