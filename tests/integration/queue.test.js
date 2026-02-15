const queue = require('@shared/queue');

describe('Queue Integration Tests', () => {
  beforeAll(async () => {
    // Wait for Redis connection
    await new Promise((resolve) => setTimeout(resolve, 1000));
  });

  afterAll(async () => {
    // Cleanup
    await queue.clean(0, 'completed');
    await queue.clean(0, 'failed');
    await queue.close();
  });

  test('should add job to queue', async () => {
    const job = await queue.add('test-job', { data: 'test' });
    expect(job).toBeDefined();
    expect(job.id).toBeDefined();
  });

  test('should process job', async () => {
    return new Promise(async (resolve) => {
      let processed = false;

      queue.process('process-test', 1, async (job) => {
        expect(job.data).toEqual({ test: 'data' });
        processed = true;
        return { success: true };
      });

      await queue.add('process-test', { test: 'data' });

      // Wait for processing
      setTimeout(() => {
        expect(processed).toBe(true);
        resolve();
      }, 2000);
    });
  }, 10000);

  test('should retry failed jobs', async () => {
    return new Promise(async (resolve) => {
      let attempts = 0;

      queue.process('retry-test', 1, async (job) => {
        attempts++;
        if (attempts < 2) {
          throw new Error('Simulated failure');
        }
        return { success: true, attempts };
      });

      await queue.add('retry-test', { test: 'retry' });

      // Wait for retries
      setTimeout(() => {
        expect(attempts).toBeGreaterThan(1);
        resolve();
      }, 5000);
    });
  }, 15000);

  test('should get job counts', async () => {
    await queue.add('count-test', { data: 'test1' });
    await queue.add('count-test', { data: 'test2' });

    const counts = await queue.getJobCounts();
    expect(counts).toBeDefined();
    expect(typeof counts.waiting).toBe('number');
    expect(typeof counts.active).toBe('number');
  });
});
