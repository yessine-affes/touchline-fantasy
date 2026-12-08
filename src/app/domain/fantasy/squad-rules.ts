import type { GameRules, Player, Position } from '../../core/models/models';

export const POSITIONS: Position[] = ['GK', 'DEF', 'MID', 'FWD'];
export const POSITION_NAMES: Record<Position, string> = {
  GK: 'Goalkeeper',
  DEF: 'Defender',
  MID: 'Midfielder',
  FWD: 'Forward',
};

/** Incomplete drafts are allowed; illegal players, limits and budgets are not. */
export function squadError(
  ids: readonly string[],
  players: readonly Player[],
  rules: GameRules,
  limits: Record<Position, number> = { GK: 1, DEF: 5, MID: 5, FWD: 3 },
): string {
  if (new Set(ids).size !== ids.length) return 'A player can only appear once in your squad.';
  if (ids.length > rules.squadSize)
    return `Your squad can contain at most ${rules.squadSize} players.`;
  const selected: Player[] = [];
  for (const id of ids) {
    const player = players.find((p) => p.id === id);
    if (!player)
      return 'Your squad contains a player who is no longer available. Remove them before saving.';
    selected.push(player);
  }
  for (const position of POSITIONS) {
    if (selected.filter((p) => p.position === position).length > limits[position]) {
      return `${POSITION_NAMES[position]} limit reached (${limits[position]} in the starting XI). Remove a player in this position first.`;
    }
  }
  for (const player of selected) {
    if (selected.filter((p) => p.clubId === player.clubId).length > rules.maxPerClub) {
      return `Club limit reached. Choose no more than ${rules.maxPerClub} players from the same club.`;
    }
  }
  const cost = selected.reduce((sum, player) => sum + player.priceTenths, 0);
  if (cost > rules.budgetTenths)
    return 'Not enough budget. Remove a player or choose a cheaper option.';
  return '';
}

export function squadComplete(
  ids: readonly string[],
  players: readonly Player[],
  rules: GameRules,
): boolean {
  return ids.length === 11 && legalLineup(ids, players) && !squadError(ids, players, rules);
}

export const ROSTER_LIMITS: Record<Position, number> = { GK: 2, DEF: 5, MID: 5, FWD: 3 };
export const FORMATIONS = ['3-4-3', '3-5-2', '4-3-3', '4-4-2', '4-5-1', '5-2-3', '5-3-2', '5-4-1'];
export function legalLineup(ids: readonly string[], players: readonly Player[]): boolean {
  const count = (pos: Position) =>
    ids.filter((id) => players.find((p) => p.id === id)?.position === pos).length;
  return (
    ids.length === 11 &&
    new Set(ids).size === 11 &&
    count('GK') === 1 &&
    count('DEF') >= 3 &&
    count('DEF') <= 5 &&
    count('MID') >= 2 &&
    count('MID') <= 5 &&
    count('FWD') >= 1 &&
    count('FWD') <= 3
  );
}
export function rosterError(
  starters: string[],
  bench: string[],
  players: Player[],
  rules: GameRules,
): string {
  if (bench.length > 4) return 'Your bench can contain at most four substitutes.';
  const ids = [...starters, ...bench];
  const error = squadError(
    ids,
    players,
    { ...rules, squadSize: 15, formation: ROSTER_LIMITS },
    ROSTER_LIMITS,
  );
  if (error) return error;
  return (
    squadError(starters, players, rules) ||
    (starters.length === 11 && !legalLineup(starters, players)
      ? 'A starting XI needs one goalkeeper, 3–5 defenders, 2–5 midfielders and 1–3 forwards.'
      : '')
  );
}
