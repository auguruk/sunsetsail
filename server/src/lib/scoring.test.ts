import { describe, expect, it } from 'vitest';
import { applyDiscards, correctedTime, racePoints, standardRanks, standings } from './scoring';

describe('correctedTime', () => {
  it('divides time by handicap/1000', () => {
    // 1200s at handicap 1000 -> corrected time equals actual time
    expect(correctedTime(1200, 1000)).toBe(1200);
    // a higher handicap (faster boat) shrinks the corrected time
    expect(correctedTime(1200, 1200)).toBe(1000);
  });
});

describe('standardRanks', () => {
  it('ranks ascending values with no ties as 1,2,3', () => {
    expect(standardRanks([30, 10, 20])).toEqual([3, 1, 2]);
  });

  it('gives tied values the same rank and skips the next rank', () => {
    expect(standardRanks([10, 10, 12])).toEqual([1, 1, 3]);
  });

  it('handles all values tied', () => {
    expect(standardRanks([5, 5, 5])).toEqual([1, 1, 1]);
  });
});

describe('racePoints', () => {
  it('assigns 1 to the fastest corrected time, ascending after that', () => {
    const scored = racePoints([
      { competitorId: 1, status: 'finished', timeSeconds: 1200, handicap: 1000 }, // ct 1200
      { competitorId: 2, status: 'finished', timeSeconds: 1000, handicap: 1000 }, // ct 1000 (fastest)
      { competitorId: 3, status: 'finished', timeSeconds: 1400, handicap: 1000 }, // ct 1400
    ]);
    const byId = Object.fromEntries(scored.map((s) => [s.competitorId, s.points]));
    expect(byId).toEqual({ 1: 2, 2: 1, 3: 3 });
  });

  it('gives tied corrected times the same points, standard ranking', () => {
    const scored = racePoints([
      { competitorId: 1, status: 'finished', timeSeconds: 1000, handicap: 1000 },
      { competitorId: 2, status: 'finished', timeSeconds: 1000, handicap: 1000 },
      { competitorId: 3, status: 'finished', timeSeconds: 1200, handicap: 1000 },
    ]);
    const byId = Object.fromEntries(scored.map((s) => [s.competitorId, s.points]));
    expect(byId).toEqual({ 1: 1, 2: 1, 3: 3 });
  });

  it('gives DNF/DNS the max points (number of competitors in the race)', () => {
    const scored = racePoints([
      { competitorId: 1, status: 'finished', timeSeconds: 1000, handicap: 1000 },
      { competitorId: 2, status: 'dnf', timeSeconds: null, handicap: null },
      { competitorId: 3, status: 'dns', timeSeconds: null, handicap: 1200 },
      { competitorId: 4, status: 'finished', timeSeconds: 1500, handicap: 1000 },
    ]);
    const byId = Object.fromEntries(scored.map((s) => [s.competitorId, s.points]));
    expect(byId).toEqual({ 1: 1, 2: 4, 3: 4, 4: 2 });
  });

  it('handles a single-competitor race', () => {
    const scored = racePoints([
      { competitorId: 1, status: 'finished', timeSeconds: 900, handicap: 1000 },
    ]);
    expect(scored[0].points).toBe(1);
  });

  it('handles an all-DNF race', () => {
    const scored = racePoints([
      { competitorId: 1, status: 'dnf', timeSeconds: null, handicap: null },
      { competitorId: 2, status: 'dns', timeSeconds: null, handicap: null },
    ]);
    expect(scored.map((s) => s.points)).toEqual([2, 2]);
  });
});

describe('racePoints with excludeDnsDnf', () => {
  it('scores DNF/DNS as 0 instead of max points when excludeDnsDnf is set', () => {
    const scored = racePoints(
      [
        { competitorId: 1, status: 'finished', timeSeconds: 1000, handicap: 1000 },
        { competitorId: 2, status: 'dnf', timeSeconds: null, handicap: null },
        { competitorId: 3, status: 'dns', timeSeconds: null, handicap: null },
      ],
      { excludeDnsDnf: true }
    );
    const byId = Object.fromEntries(scored.map((s) => [s.competitorId, s.points]));
    expect(byId).toEqual({ 1: 1, 2: 0, 3: 0 });
  });

  it('leaves finisher ranking unaffected by excludeDnsDnf', () => {
    const scored = racePoints(
      [
        { competitorId: 1, status: 'finished', timeSeconds: 1200, handicap: 1000 },
        { competitorId: 2, status: 'finished', timeSeconds: 1000, handicap: 1000 },
      ],
      { excludeDnsDnf: true }
    );
    const byId = Object.fromEntries(scored.map((s) => [s.competitorId, s.points]));
    expect(byId).toEqual({ 1: 2, 2: 1 });
  });
});

describe('applyDiscards', () => {
  it('drops the single worst (highest) score when discards is 1', () => {
    const { total, discarded } = applyDiscards([1, 5, 2], 1);
    expect(total).toBe(3); // 1 + 2, the 5 is dropped
    expect(discarded).toEqual([false, true, false]);
  });

  it('is a no-op when discards is 0', () => {
    const { total, discarded } = applyDiscards([1, 5, 2], 0);
    expect(total).toBe(8);
    expect(discarded).toEqual([false, false, false]);
  });

  it('never discards down to zero races, even if discards >= race count', () => {
    const { total, discarded } = applyDiscards([3, 1], 5);
    // only 1 of the 2 races can be discarded, leaving at least one counted
    expect(discarded.filter(Boolean)).toHaveLength(1);
    expect(total).toBe(1);
  });

  it('handles a single race with any discard count as a no-op', () => {
    const { total, discarded } = applyDiscards([4], 3);
    expect(total).toBe(4);
    expect(discarded).toEqual([false]);
  });
});

describe('standings', () => {
  it('sums points per competitor across races and ranks lowest-first with ties', () => {
    const pointsByCompetitor = new Map<number, number[]>([
      [1, [1, 2]], // total 3
      [2, [2, 1]], // total 3 (tied with 1)
      [3, [3, 3]], // total 6
    ]);
    const rows = standings([1, 2, 3], pointsByCompetitor);
    const byId = Object.fromEntries(rows.map((r) => [r.competitorId, r]));
    expect(byId[1]).toEqual({ competitorId: 1, totalPoints: 3, rank: 1 });
    expect(byId[2]).toEqual({ competitorId: 2, totalPoints: 3, rank: 1 });
    expect(byId[3]).toEqual({ competitorId: 3, totalPoints: 6, rank: 3 });
  });
});
