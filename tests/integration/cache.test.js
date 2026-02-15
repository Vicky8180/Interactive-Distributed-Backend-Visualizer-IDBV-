const cache = require('@shared/cache');

describe('Cache Integration Tests', () => {
  beforeAll(async () => {
    // Ensure Redis is connected
    await new Promise((resolve) => setTimeout(resolve, 1000));
  });

  afterAll(async () => {
    // Cleanup
    await cache.flush();
    await cache.redis.quit();
  });

  beforeEach(async () => {
    // Clear cache before each test
    await cache.flush();
  });

  test('should set and get value', async () => {
    await cache.set('test_key', { value: 'test' }, 300);
    const result = await cache.get('test_key');
    expect(result).toEqual({ value: 'test' });
  });

  test('should return null for non-existent key', async () => {
    const result = await cache.get('non_existent');
    expect(result).toBeNull();
  });

  test('should delete key', async () => {
    await cache.set('delete_test', 'value');
    await cache.del('delete_test');
    const result = await cache.get('delete_test');
    expect(result).toBeNull();
  });

  test('should check if key exists', async () => {
    await cache.set('exists_test', 'value');
    const exists = await cache.exists('exists_test');
    expect(exists).toBe(true);

    const notExists = await cache.exists('not_exists');
    expect(notExists).toBe(false);
  });

  test('should increment counter', async () => {
    await cache.incr('counter', 1);
    await cache.incr('counter', 5);
    const value = await cache.redis.get('counter');
    expect(parseInt(value)).toBe(6);
  });

  test('should handle expiration', async () => {
    await cache.set('expire_test', 'value', 1);
    const immediate = await cache.get('expire_test');
    expect(immediate).toEqual('value');

    // Wait for expiration
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const expired = await cache.get('expire_test');
    expect(expired).toBeNull();
  });
});
