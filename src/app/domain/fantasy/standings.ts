export interface LeagueScore {
  id: string;
  name: string;
  managerName: string;
  total: number;
  latest: number;
  isYou: boolean;
}

/** Equal totals share a competition rank: 1, 1, 3. Names only order tied rows. */
export function rankTeams(scores: LeagueScore[]) {
  const sorted = [...scores].sort(
    (a, b) => b.total - a.total || a.name.localeCompare(b.name) || a.id.localeCompare(b.id),
  );
  let rank = 0;
  return sorted.map((row, index) => {
    if (index === 0 || row.total !== sorted[index - 1].total) rank = index + 1;
    return { ...row, rank };
  });
}
