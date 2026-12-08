const jsonServer = require('json-server');
const fs = require('node:fs');
const path = require('node:path');
// Tests use their own database; normal runs always retain data/db.json.
const database = process.env.FANTASY_DB_PATH || path.join(__dirname, '../data/db.json');
if (!fs.existsSync(database)) fs.copyFileSync(path.join(__dirname, '../data/seed.json'), database);
const server = jsonServer.create();
// Keep Angular's public/players directory from shadowing the /players API.
server.use(jsonServer.defaults({ static: path.join(__dirname, '../api-public') }));
server.use(jsonServer.bodyParser);
const router = jsonServer.router(database);
require('./accounts.cjs')(server, router, database);
server.use(router);
const port = Number(process.env.PORT || 3100);
const listener = server.listen(port, '127.0.0.1', () => {
  console.log(`Fantasy API: http://127.0.0.1:${listener.address().port}`);
});
