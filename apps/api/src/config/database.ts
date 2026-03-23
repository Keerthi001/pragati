import { PrismaClient } from '@prisma/client';

// Get database URL from environment
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error('[Database] ERROR: DATABASE_URL is not set!');
  console.error('[Database] Please set DATABASE_URL in apps/api/.env file');
}

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
});

export async function testConnection(): Promise<boolean> {
  try {
    console.log('[Database] Testing connection to SQL Server...');
    console.log('[Database] URL:', databaseUrl?.replace(/:([^:@]+)@/, ':***@'));
    await prisma.$connect();
    console.log('[Database] Connected successfully');
    return true;
  } catch (error) {
    console.error('[Database] Connection failed:', error);
    if (error instanceof Error) {
      console.error('[Database] Error message:', error.message);
    }
    return false;
  }
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
  console.log('[Database] Disconnected');
}

export default prisma;
