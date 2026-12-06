FROM node:22-bookworm-slim

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    ERICORE_ALLOW_NETWORK_BIND=true \
    ERICORE_DB_PATH=/var/lib/ericore/ericore.sqlite \
    PORT=3000

WORKDIR /app
COPY --chown=node:node apps ./apps
COPY --chown=node:node packages ./packages
COPY --chown=node:node services ./services
RUN mkdir -p /var/lib/ericore && chown node:node /var/lib/ericore
USER node
EXPOSE 3000
VOLUME ["/var/lib/ericore"]
CMD ["node", "apps/command-center/api/src/server.js"]
