const db = require('@shared/database');
const fs = require('fs');
const path = require('path');

/**
 * Seed database with sample data
 */
async function seedDatabase() {
  console.log('Seeding database...');

  try {
    const seedFilePath = path.resolve(
      __dirname,
      '../infrastructure/database/seeds/sample-data.sql'
    );

    // Check if seed file exists
    if (!fs.existsSync(seedFilePath)) {
      console.warn('⚠ Seed file not found, skipping seeding');
      process.exit(0);
    }

    // Read seed SQL
    const seedSQL = fs.readFileSync(seedFilePath, 'utf-8');

    // Execute seed SQL
    await db.raw(seedSQL);

    console.log('✓ Database seeded successfully');

    // Show counts
    const userCount = await db('users').count('* as count').first();
    const resourceCount = await db('resources').count('* as count').first();

    console.log(`  - Users: ${userCount.count}`);
    console.log(`  - Resources: ${resourceCount.count}`);

    process.exit(0);
  } catch (error) {
    console.error('✗ Seeding failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  seedDatabase();
}

module.exports = seedDatabase;
