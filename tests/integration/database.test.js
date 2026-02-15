const db = require('@shared/database');

describe('Database Integration Tests', () => {
  beforeAll(async () => {
    // Setup test database
    await db.raw('CREATE TABLE IF NOT EXISTS test_table (id SERIAL PRIMARY KEY, name TEXT)');
  });

  afterAll(async () => {
    // Cleanup
    await db.raw('DROP TABLE IF EXISTS test_table');
    await db.destroy();
  });

  test('should connect to database', async () => {
    const result = await db.raw('SELECT 1 as value');
    expect(result.rows[0].value).toBe(1);
  });

  test('should insert and retrieve data', async () => {
    await db('test_table').insert({ name: 'test' });
    const result = await db('test_table').where({ name: 'test' }).first();
    expect(result).toBeDefined();
    expect(result.name).toBe('test');
  });

  test('should handle transactions', async () => {
    await db.transaction(async (trx) => {
      await trx('test_table').insert({ name: 'transaction_test' });
      const result = await trx('test_table').where({ name: 'transaction_test' }).first();
      expect(result).toBeDefined();
    });
  });

  test('should rollback on error', async () => {
    try {
      await db.transaction(async (trx) => {
        await trx('test_table').insert({ name: 'rollback_test' });
        throw new Error('Force rollback');
      });
    } catch (error) {
      const result = await db('test_table').where({ name: 'rollback_test' }).first();
      expect(result).toBeUndefined();
    }
  });
});
