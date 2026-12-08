const fs = require('node:fs');
const path = require('node:path');
if (!process.argv.includes('--confirm')) {
  console.error(
    'Reset removes local saved teams. Stop the API, then run npm run db:reset -- --confirm.',
  );
  process.exit(1);
}
fs.copyFileSync(path.join(__dirname, '../data/seed.json'), path.join(__dirname, '../data/db.json'));
console.log('Local database restored from seed.json.');
