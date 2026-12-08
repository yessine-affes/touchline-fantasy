import type { Performance, Position, Player, FantasyTeam } from '../../core/models/models';

export function scorePerformance(position: Position, performance: Performance) {
  const p = performance;
  const appearance = p.minutes >= 60 ? 2 : p.minutes > 0 ? 1 : 0;
  const goals =
    p.goals * (position === 'GK' || position === 'DEF' ? 6 : position === 'MID' ? 5 : 4);
  const assists = p.assists * 3;
  const cleanSheet =
    p.cleanSheet && p.minutes >= 60
      ? position === 'GK' || position === 'DEF'
        ? 4
        : position === 'MID'
          ? 1
          : 0
      : 0;
  const cards = -p.yellowCards - p.redCards * 3;
  return {
    appearance,
    goals,
    assists,
    cleanSheet,
    cards,
    total: appearance + goals + assists + cleanSheet + cards,
  };
}

/** Missing or duplicated facts are a data error, never a zero-point appearance. */
export function validPerformances(rows: Performance[], playerIds: string[], gameweekId: string) {
  return playerIds.every((id) => {
    const matches = rows.filter((p) => p.playerId === id && p.gameweekId === gameweekId);
    if (matches.length !== 1) return false;
    const p = matches[0];
    return (
      [p.minutes, p.goals, p.assists, p.yellowCards, p.redCards].every(
        (n) => Number.isInteger(n) && n >= 0,
      ) &&
      p.minutes <= 120 &&
      typeof p.cleanSheet === 'boolean'
    );
  });
}

/** Substitute only zero-minute starters; reserve keeper cannot replace an outfielder. */
export function scoringLineup(
  team: FantasyTeam,
  players: Player[],
  facts: Performance[],
  gameweekId: string,
): string[] {
  const lineup = [...team.playerIds];
  const position = (id: string) => players.find((p) => p.id === id)?.position;
  const played = (id: string) =>
    (facts.find((p) => p.playerId === id && p.gameweekId === gameweekId)?.minutes ?? 0) > 0;
  const absent = new Set(lineup.filter((id) => !played(id)));
  const valid = (ids: string[]) => {
    const count = (pos: Position) => ids.filter((id) => position(id) === pos).length;
    return (
      count('GK') === 1 &&
      count('DEF') >= 3 &&
      count('DEF') <= 5 &&
      count('MID') >= 2 &&
      count('MID') <= 5 &&
      count('FWD') >= 1 &&
      count('FWD') <= 3
    );
  };
  for (const substitute of team.benchIds ?? []) {
    if (!played(substitute)) continue;
    const index = lineup.findIndex(
      (id) =>
        absent.has(id) &&
        (position(id) === 'GK') === (position(substitute) === 'GK') &&
        valid(lineup.map((value) => (value === id ? substitute : value))),
    );
    if (index !== -1) {
      absent.delete(lineup[index]);
      lineup[index] = substitute;
    }
  }
  return lineup;
}
