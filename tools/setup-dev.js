const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

/**
 * Setup development environment
 */
async function setupDev() {
  console.log('🚀 Setting up development environment...\n');

  try {
    // 1. Check if .env exists
    console.log('1. Checking environment file...');
    const envPath = path.resolve(__dirname, '../.env');
    const envExamplePath = path.resolve(__dirname, '../.env.example');

    if (!fs.existsSync(envPath)) {
      console.log('   Creating .env from .env.example...');
      fs.copyFileSync(envExamplePath, envPath);
      console.log('   ✓ .env file created\n');
    } else {
      console.log('   ✓ .env file already exists\n');
    }

    // 2. Install root dependencies
    console.log('2. Installing root dependencies...');
    execSync('npm install', { stdio: 'inherit', cwd: path.resolve(__dirname, '..') });
    console.log('   ✓ Root dependencies installed\n');

    // 3. Install workspace dependencies
    console.log('3. Installing workspace dependencies...');
    execSync('npm install --workspaces', { stdio: 'inherit', cwd: path.resolve(__dirname, '..') });
    console.log('   ✓ Workspace dependencies installed\n');

    // 4. Create logs directory
    console.log('4. Creating logs directory...');
    const logsDir = path.resolve(__dirname, '../logs');
    if (!fs.existsSync(logsDir)) {
      fs.mkdirSync(logsDir, { recursive: true });
      console.log('   ✓ Logs directory created\n');
    } else {
      console.log('   ✓ Logs directory already exists\n');
    }

    // 5. Instructions for Docker
    console.log('5. Docker setup...');
    console.log('   To start PostgreSQL and Redis:');
    console.log('   cd infrastructure/docker');
    console.log('   docker-compose up -d postgres redis\n');

    console.log('6. Database setup...');
    console.log('   After Docker is running:');
    console.log('   npm run db:migrate');
    console.log('   npm run db:seed\n');

    console.log('✅ Development environment setup complete!\n');
    console.log('📋 Next steps:');
    console.log('   1. Start Docker services: npm run docker:up');
    console.log('   2. Run migrations: npm run db:migrate');
    console.log('   3. Seed database: npm run db:seed');
    console.log('   4. Start services: npm run dev');
    console.log('   5. Open dashboard: http://localhost:5173\n');

    process.exit(0);
  } catch (error) {
    console.error('✗ Setup failed:', error.message);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  setupDev();
}

module.exports = setupDev;
