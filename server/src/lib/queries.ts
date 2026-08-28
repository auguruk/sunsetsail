import { db } from '../db';
import { racePoints, standings, RawEntry } from './scoring';

export function getOwnedCompetition(userId: number, competitionId: number | string) {
  return db
    .prepare('SELECT id, name, created_at as createdAt FROM competitions WHERE id = ? AND user_id = ?')
    .get(competitionId, userId) as { id: number; name: string; createdAt: string } | undefined;
}

export function getOwnedRace(userId: number, raceId: number | string) {
  return db
    .prepare(
      `SELECT r.id, r.name, r.race_date as raceDate, r.competition_id as competitionId
       FROM races r JOIN competitions c ON c.id = r.competition_id
       WHERE r.id = ? AND c.user_id = ?`
    )
    .get(raceId, userId) as
    | { id: number; name: string; raceDate: string | null; competitionId: number }
    | undefined;
}

export function getOwnedCompetitor(userId: number, competitorId: number | string) {
  return db
    .prepare(
      `SELECT co.id, co.name, co.room_number as roomNumber, co.competition_id as competitionId
       FROM competitors co JOIN competitions c ON c.id = co.competition_id
       WHERE co.id = ? AND c.user_id = ?`
    )
    .get(competitorId, userId) as
    | { id: number; name: string; roomNumber: string; competitionId: number }
    | undefined;
}

/** Ensures every current competitor of a competition has an entry row for a (usually just-created) race. */
export function provisionEntriesForRace(raceId: number, competitionId: number) {
  const competitors = db
    .prepare('SELECT id FROM competitors WHERE competition_id = ?')
    .all(competitionId) as { id: number }[];
  const insertEntry = db.prepare(
    "INSERT OR IGNORE INTO race_entries (race_id, competitor_id, status) VALUES (?, ?, 'dns')"
  );
  for (const c of competitors) insertEntry.run(raceId, c.id);
}

/** Ensures a (usually just-created) competitor has an entry row for every existing race in the competition. */
export function provisionEntriesForCompetitor(competitionId: number, competitorId: number) {
  const races = db.prepare('SELECT id FROM races WHERE competition_id = ?').all(competitionId) as {
    id: number;
  }[];
  const insertEntry = db.prepare(
    "INSERT OR IGNORE INTO race_entries (race_id, competitor_id, status) VALUES (?, ?, 'dns')"
  );
  for (const r of races) insertEntry.run(r.id, competitorId);
}

export interface ScoredRaceEntry {
  competitorId: number;
  competitorName: string;
  roomNumber: string;
  boatId: number | null;
  boatName: string | null;
  handicap: number | null;
  timeSeconds: number | null;
  status: 'finished' | 'dnf' | 'dns';
  correctedTime: number | null;
  points: number;
}

export function getScoredRaceEntries(raceId: number): ScoredRaceEntry[] {
  const rows = db
    .prepare(
      `SELECT e.competitor_id as competitorId, e.boat_id as boatId, e.time_seconds as timeSeconds, e.status,
              co.name as competitorName, co.room_number as roomNumber,
              b.name as boatName, b.handicap as handicap
       FROM race_entries e
       JOIN competitors co ON co.id = e.competitor_id
       LEFT JOIN boats b ON b.id = e.boat_id
       WHERE e.race_id = ?
       ORDER BY co.name`
    )
    .all(raceId) as any[];

  const raw: RawEntry[] = rows.map((r) => ({
    competitorId: r.competitorId,
    status: r.status,
    timeSeconds: r.timeSeconds,
    handicap: r.handicap,
  }));
  const scoredByCompetitor = new Map(racePoints(raw).map((s) => [s.competitorId, s]));

  return rows.map((r) => {
    const s = scoredByCompetitor.get(r.competitorId)!;
    return {
      competitorId: r.competitorId,
      competitorName: r.competitorName,
      roomNumber: r.roomNumber,
      boatId: r.boatId,
      boatName: r.boatName,
      handicap: r.handicap,
      timeSeconds: r.timeSeconds,
      status: r.status,
      correctedTime: s.correctedTime,
      points: s.points,
    };
  });
}

export function computeResults(competitionId: number) {
  const competitors = db
    .prepare('SELECT id, name, room_number as roomNumber FROM competitors WHERE competition_id = ? ORDER BY name')
    .all(competitionId) as { id: number; name: string; roomNumber: string }[];
  const races = db
    .prepare('SELECT id, name, race_date as raceDate FROM races WHERE competition_id = ? ORDER BY created_at')
    .all(competitionId) as { id: number; name: string; raceDate: string | null }[];

  const pointsByCompetitor = new Map<number, number[]>();
  competitors.forEach((c) => pointsByCompetitor.set(c.id, []));
  const perRacePoints = new Map<number, Map<number, number>>();

  for (const race of races) {
    const scored = getScoredRaceEntries(race.id);
    const m = new Map<number, number>();
    for (const s of scored) {
      m.set(s.competitorId, s.points);
      pointsByCompetitor.get(s.competitorId)?.push(s.points);
    }
    perRacePoints.set(race.id, m);
  }

  const rows = standings(
    competitors.map((c) => c.id),
    pointsByCompetitor
  );
  const rowsByCompetitor = new Map(rows.map((r) => [r.competitorId, r]));

  return {
    races: races.map((r) => ({ id: r.id, name: r.name, raceDate: r.raceDate })),
    standings: competitors
      .map((c) => {
        const row = rowsByCompetitor.get(c.id)!;
        return {
          competitorId: c.id,
          name: c.name,
          roomNumber: c.roomNumber,
          totalPoints: row.totalPoints,
          rank: row.rank,
          pointsByRace: races.map((r) => perRacePoints.get(r.id)?.get(c.id) ?? null),
        };
      })
      .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name)),
  };
}
