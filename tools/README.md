# Tools

Development utilities and scripts for the IDBV project.

## Available Tools

### migrate.js
Database migration runner.

**Usage**:
```bash
node tools/migrate.js
# or
npm run db:migrate
```

**What it does**:
- Runs all pending database migrations
- Creates tables and indexes
- Updates schema to latest version

---

### seed.js
Database seeding utility.

**Usage**:
```bash
node tools/seed.js
# or
npm run db:seed
```

**What it does**:
- Inserts sample data into database
- Creates test users
- Creates sample resources
- Useful for development and testing

---

### setup-dev.js
Development environment setup automation.

**Usage**:
```bash
node tools/setup-dev.js
# or
npm run setup
```

**What it does**:
1. Creates .env file from .env.example
2. Installs all dependencies
3. Creates necessary directories
4. Provides next steps instructions

---

## Creating Custom Tools

Add new tools to this directory following the pattern:

```javascript
// tools/your-tool.js
async function yourTool() {
  console.log('Running your tool...');
  
  try {
    // Tool logic here
    
    console.log('✓ Tool completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('✗ Tool failed:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  yourTool();
}

module.exports = yourTool;
```

Add script to root package.json:
```json
{
  "scripts": {
    "your-tool": "node tools/your-tool.js"
  }
}
```
