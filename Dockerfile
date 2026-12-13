FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY glama.json smithery.yaml README.md LICENSE ./

CMD ["node", "src/index.js"]
