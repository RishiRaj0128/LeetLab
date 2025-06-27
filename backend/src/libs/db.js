import { PrismaClient } from '../generated/prisma/index.js';

const globalForPrisma = globalThis;

// Prevent multiple instances in development (useful with hot reloading)
export const db =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: ['query', 'error', 'warn'], // Optional: useful for debugging
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = db;
}
