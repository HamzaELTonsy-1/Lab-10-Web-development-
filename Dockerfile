ARG NODE_VERSION=22.21.0
FROM node:${NODE_VERSION}-alpine

ENV NODE_ENV=production
WORKDIR /usr/src/app

# Install only runtime packages in the production image.
COPY package*.json ./
RUN npm ci --omit=dev

# Run the API as the non-root Node user.
COPY --chown=node:node . .
USER node

EXPOSE 5000
CMD ["node", "server.js"]
