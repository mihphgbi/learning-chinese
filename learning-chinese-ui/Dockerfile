FROM node:24-bookworm-slim AS source
WORKDIR /app

COPY learning-chinese-ui/package.json learning-chinese-ui/package-lock.json ./
RUN npm ci
COPY --chown=node:node learning-chinese-ui/ ./

ARG BACKEND_URL=http://backend:8080
ENV BACKEND_URL=${BACKEND_URL} NEXT_TELEMETRY_DISABLED=1

FROM source AS development
RUN chown node:node /app
USER node
CMD ["npm", "run", "dev", "--", "--hostname", "0.0.0.0"]

FROM source AS build
ENV NEXT_STANDALONE=1
RUN mkdir -p public && npm run build

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 NEXT_TELEMETRY_DISABLED=1

COPY --from=build --chown=node:node /app/.next/standalone/ ./
COPY --from=build --chown=node:node /app/.next/static/ ./.next/static/
COPY --from=build --chown=node:node /app/public/ ./public/
USER node
EXPOSE 3000
CMD ["node", "server.js"]
