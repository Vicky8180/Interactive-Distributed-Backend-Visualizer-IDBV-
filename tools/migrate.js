const path = require('path');
const knex = require('knex');

// Load environment
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

// Load knexfile
const environment = process.env.NODE_ENV || 'development';
const knexfile = require('../packages/database/knexfile.js');
const config = knexfile[environment];

/**
 * Run database migrations
 */
async function runMigrations() {
  console.log('Running database migrations...');

  const db = knex(config);

  try {
    // Get migration status
    const [batchNo, migrations] = await db.migrate.latest(config);

    if (migrations.length === 0) {
      console.log('✓ Database is already up to date');
    } else {
      console.log(`✓ Ran ${migrations.length} migrations:`);
      migrations.forEach((migration) => {
        console.log(`  - ${migration}`);
      });
      console.log(`Batch: ${batchNo}`);
    }

    await db.destroy();
    process.exit(0);
  } catch (error) {
    console.error('✗ Migration failed:', error.message);
    console.error(error.stack);
    await db.destroy();
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  runMigrations();
}

module.exports = runMigrations;
