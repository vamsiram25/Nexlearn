FROM node:20-alpine AS builder

WORKDIR /app

# Copy root and server manifests
COPY package.json ./
COPY server/package.json server/
COPY server/prisma server/prisma/

WORKDIR /app/server
RUN npm install

# Copy source code and build
COPY server/tsconfig.json ./
COPY server/src ./src

RUN npx prisma generate --schema=prisma/schema.postgresql.prisma
RUN npm run build

# Production runtime stage
FROM node:20-alpine AS runner

WORKDIR /app/server

ENV NODE_ENV=production
ENV PORT=5000

COPY --from=builder /app/server/package.json ./
COPY --from=builder /app/server/node_modules ./node_modules
COPY --from=builder /app/server/dist ./dist
COPY --from=builder /app/server/prisma ./prisma

RUN mkdir -p uploads

EXPOSE 5000

CMD ["node", "dist/index.js"]
