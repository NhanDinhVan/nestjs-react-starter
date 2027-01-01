FROM node:24-alpine AS packages
WORKDIR /repo
RUN corepack enable

# Downloads the packages first, so a change in the code does not repeat it.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch && rm -rf node_modules


FROM packages AS build
COPY . .
RUN pnpm install --offline --frozen-lockfile
RUN pnpm build


# Only the packages the API needs to run, in the versions of the lockfile.
FROM packages AS api-packages
COPY apps/api/package.json apps/api/
COPY packages/contracts/package.json packages/contracts/
RUN pnpm install --offline --frozen-lockfile --prod --filter @base/api...


FROM node:24-alpine AS api
WORKDIR /repo/apps/api
ENV NODE_ENV=production
COPY --from=api-packages /repo /repo
COPY --from=build /repo/packages/contracts/dist /repo/packages/contracts/dist
COPY --from=build /repo/apps/api/dist dist
USER node
CMD ["node", "dist/main.js"]


FROM caddy:2-alpine AS web
COPY infra/production/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /repo/apps/web/dist /srv
