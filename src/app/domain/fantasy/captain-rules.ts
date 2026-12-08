/** The captain multiplier applies to the final points, including zero/negative totals. */
export function applyCaptainBonus(points: number, isCaptain: boolean): number {
  return isCaptain ? points * 2 : points;
}
