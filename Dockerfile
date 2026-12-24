FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY public ./public
COPY server ./server
ENV PORT=8080 DATA_DIR=/data
RUN mkdir -p /data && chown node /data
USER node
EXPOSE 8080
CMD ["node", "server/server.js"]
