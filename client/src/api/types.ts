export interface User {
  id: number;
  email: string;
  name: string;
}

export interface Boat {
  id: number;
  name: string;
  handicap: number;
}

export interface Competition {
  id: number;
  name: string;
  createdAt: string;
  discards: number;
  excludeDnsDnf: boolean;
}

export interface Competitor {
  id: number;
  name: string;
  roomNumber: string;
}

export interface Race {
  id: number;
  name: string;
  raceDate: string | null;
}

export interface CompetitionDetail extends Competition {
  competitors: Competitor[];
  races: Race[];
}

export type EntryStatus = 'finished' | 'dnf' | 'dns';

export interface ScoredEntry {
  competitorId: number;
  competitorName: string;
  roomNumber: string;
  boatId: number | null;
  boatName: string | null;
  handicap: number | null;
  timeSeconds: number | null;
  status: EntryStatus;
  correctedTime: number | null;
  points: number;
}

export interface RaceEntriesResponse {
  race: Race & { competitionId: number; excludeDnsDnf: boolean };
  entries: ScoredEntry[];
  boats: Boat[];
}

export interface StandingsRow {
  competitorId: number;
  name: string;
  roomNumber: string;
  totalPoints: number;
  rank: number;
  pointsByRace: number[];
  discardedByRace: boolean[];
}

export interface ResultsResponse {
  races: Race[];
  standings: StandingsRow[];
}
