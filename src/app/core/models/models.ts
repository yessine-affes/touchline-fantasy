export type Position = 'GK' | 'DEF' | 'MID' | 'FWD';
export interface Club {
  id: string;
  name: string;
  country: string;
  color: string;
  colors: { name: string; hex: string }[];
  inCompetition: boolean;
  crest: string;
  poster: string;
  video: string;
}
export interface Player {
  id: string;
  name: string;
  clubId: string;
  position: Position;
  priceTenths: number;
  portrait: string | null;
}
export interface Fixture {
  homeClubId: string;
  awayClubId: string;
  kickoff: string;
}
export interface Gameweek {
  id: string;
  number: number;
  label: string;
  fixtures: Fixture[];
}
export interface Performance {
  id: string;
  gameweekId: string;
  playerId: string;
  minutes: number;
  goals: number;
  assists: number;
  cleanSheet: boolean;
  yellowCards: number;
  redCards: number;
}
export interface FantasyTeam {
  id: string;
  managerName: string;
  name: string;
  favoriteClubId: string;
  playerIds: string[];
  benchIds?: string[];
  formation?: string;
  captainId: string | null;
  seasonStarted: boolean;
  lastRevealedGameweek: number;
  isDemo: boolean;
}
export interface GameRules {
  id: string;
  budgetTenths: number;
  squadSize: number;
  maxPerClub: number;
  formation: Record<Position, number>;
  gameweekCount: number;
}
