// Upgrade an existing local database through the API without resetting saved teams.
const seed = require('../data/seed.json');
async function sync() {
  const base = `http://127.0.0.1:${process.env.PORT || 3100}/clubs`;
  for (const club of seed.clubs) {
    const current = await fetch(`${base}/${club.id}`);
    if (!current.ok && current.status !== 404)
      throw new Error(`Cannot read ${club.id}: ${current.status}`);
    const response = await fetch(current.ok ? `${base}/${club.id}` : base, {
      method: current.ok ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(club),
    });
    if (!response.ok) throw new Error(`Cannot update ${club.id}: ${response.status}`);
  }
  console.log('Club clips and palettes updated. Saved teams and competition data preserved.');
}
sync().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
