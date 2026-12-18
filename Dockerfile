FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build
RUN mkdir -p node_modules/.vite-temp node_modules/.vite && chown -R node:node node_modules/.vite-temp node_modules/.vite
USER node
EXPOSE 3000
CMD ["node","server/index.js"]
