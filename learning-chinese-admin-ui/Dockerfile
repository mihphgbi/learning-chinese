FROM node:24-bookworm-slim AS build
WORKDIR /workspace/learning-chinese-admin-ui

COPY learning-chinese-admin-ui/package.json learning-chinese-admin-ui/package-lock.json ./
RUN npm ci
COPY learning-chinese-admin-ui/ ./
COPY learning-chinese-ui/src/theme/ ../learning-chinese-ui/src/theme/

ARG ADMIN_BACKEND_URL=http://admin-backend:8081
ENV ADMIN_BACKEND_URL=${ADMIN_BACKEND_URL} NEXT_STANDALONE=1 NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3001 NEXT_TELEMETRY_DISABLED=1

COPY --from=build --chown=node:node /workspace/learning-chinese-admin-ui/.next/standalone/ ./
COPY --from=build --chown=node:node /workspace/learning-chinese-admin-ui/.next/static/ ./learning-chinese-admin-ui/.next/static/
USER node
EXPOSE 3001
CMD ["node", "learning-chinese-admin-ui/server.js"]
