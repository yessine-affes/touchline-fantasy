const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

test(
  'API seeds once and persists POST/PATCH across a server restart',
  { timeout: 20000 },
  async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'touchline-api-test-'));
    const database = path.join(directory, 'db.json');
    const seedPath = path.join(__dirname, '../data/seed.json');
    const originalSeed = fs.readFileSync(seedPath, 'utf8');
    let child;
    async function stop() {
      if (child && child.exitCode === null && child.signalCode === null) {
        const stopped = once(child, 'exit');
        child.kill();
        await stopped;
      }
    }
    async function start() {
      child = spawn(process.execPath, [path.join(__dirname, '../server/api.cjs')], {
        env: { ...process.env, PORT: '0', FANTASY_DB_PATH: database },
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      return await new Promise((resolve, reject) => {
        let output = '';
        let errors = '';
        const timer = setTimeout(() => reject(new Error('API startup timed out: ' + errors)), 8000);
        child.on('error', (error) => {
          clearTimeout(timer);
          reject(error);
        });
        child.on('exit', (code) => {
          clearTimeout(timer);
          reject(new Error(`API exited ${code}: ${errors}`));
        });
        child.stderr.on('data', (data) => {
          errors += data;
        });
        child.stdout.on('data', (data) => {
          output += data;
          const match = output.match(/Fantasy API: (http:\/\/127\.0\.0\.1:\d+)/);
          if (match) {
            clearTimeout(timer);
            resolve(match[1]);
          }
        });
      });
    }
    try {
      let base = await start();
      const credentials={email:'persistence@example.com',password:'PersistenceTest42!'};
      const register=await fetch(base+'/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(credentials)});
      assert.equal(register.status,201);
      let cookie=register.headers.get('set-cookie').split(';')[0];
      for (const [resource, count] of Object.entries({
        clubs: 5,
        players: 32,
        gameweeks: 3,
        performances: 96,
        fantasyTeams: 3,
      })) {
        const response = await fetch(`${base}/${resource}`);
        assert.equal(response.status, 200);
        assert.equal((await response.json()).length, count);
      }
      const team = {
        id: 'persistence-check',
        managerName: 'Test Manager',
        name: 'Test Eleven',
        favoriteClubId: 'inter',
        playerIds: [],
        captainId: null,
        seasonStarted: false,
        lastRevealedGameweek: 0,
        isDemo: false,
      };
      const created = await fetch(`${base}/fantasyTeams`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie:cookie },
        body: JSON.stringify(team),
      });
      assert.equal(created.status, 201);
      const updated = await fetch(`${base}/fantasyTeams/${team.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie:cookie },
        body: JSON.stringify({ name: 'Updated Eleven' }),
      });
      assert.equal(updated.status, 200);
      await stop();
      base = await start();
      const login=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(credentials)});
      cookie=login.headers.get('set-cookie').split(';')[0];
      const restored = await (await fetch(`${base}/fantasyTeams/${team.id}`,{headers:{Cookie:cookie}})).json();
      assert.equal(restored.name, 'Updated Eleven');
      assert.equal(restored.favoriteClubId, 'inter');
      assert.equal(fs.readFileSync(seedPath, 'utf8'), originalSeed);
    } finally {
      await stop();
      fs.rmSync(directory, { recursive: true, force: true });
    }
  },
);
