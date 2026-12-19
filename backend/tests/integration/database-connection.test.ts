import { afterAll, describe, expect, it } from 'vitest';
import { createPrismaClient } from '../../src/infrastructure/database/prisma.ts';

const testDbUrl = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
const prisma = createPrismaClient(testDbUrl);

describe('Test Postgresql', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should connect to the test database', async () => {
    const result = await prisma.$queryRaw<Array<{ result: number }>>`
      SELECT 1 AS result
    `;

    expect(result[0]?.result).toBe(1);
  });
});