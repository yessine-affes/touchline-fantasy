// Patch presentation fields only: retain team saves, prices, positions and season progress.
const { players } = require('../data/seed.json');
async function sync() {
  const base = `http://127.0.0.1:${process.env.PORT || 3100}/players`;
  for (const player of players) {
    const response = await fetch(`${base}/${encodeURIComponent(player.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ portrait: player.portrait }),
    });
    if (!response.ok) throw new Error(`Cannot update ${player.id}: ${response.status}`);
  }
  console.log('All 32 player portrait paths synced. Saved teams and gameplay fields preserved.');
}
sync().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
