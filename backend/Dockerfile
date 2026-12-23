FROM node:20-alpine

WORKDIR /app

# Create non-root user
RUN addgroup -S casezero && adduser -S casezero -G casezero

COPY package*.json ./
RUN npm ci --omit=dev

COPY --chown=casezero:casezero src ./src
COPY --chown=casezero:casezero scripts ./scripts

USER casezero

EXPOSE 5000

CMD ["node", "src/server.js"]
