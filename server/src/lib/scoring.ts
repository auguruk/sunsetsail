export type EntryStatus = 'finished' | 'dnf' | 'dns';

export interface RawEntry {
  competitorId: number;
  status: EntryStatus;
  timeSeconds: number | null;
  handicap: number | null;
}

export interface ScoredEntry {
  competitorId: number;
  status: EntryStatus;
  correctedTime: number | null;
  points: number;
}

export interface StandingsRow {
  competitorId: number;
  totalPoints: number;
  rank: number;
}

/** Corrected time = time divided by (handicap / 1000). */
export function correctedTime(timeSeconds: number, handicap: number): number {
  return (timeSeconds * 1000) / handicap;
}

/**
 * Standard competition ranking: lower value is better (rank 1).
 * Ties share the same (lower) rank; the next distinct value's rank
 * skips ahead by the number of tied entries, e.g. [10, 10, 12] -> [1, 1, 3].
 */
export function standardRanks(values: number[]): number[] {
  const order = values.map((_, i) => i).sort((a, b) => values[a] - values[b]);
  const ranks = new Array(values.length).fill(0);
  let i = 0;
  while (i < order.length) {
    let j = i;
    while (j + 1 < order.length && values[order[j + 1]] === values[order[i]]) j++;
    const rank = i + 1;
    for (let k = i; k <= j; k++) ranks[order[k]] = rank;
    i = j + 1;
  }
  return ranks;
}

export interface RacePointsOptions {
  /** When true, a DNF/DNS scores 0 instead of the race's maximum points. */
  excludeDnsDnf?: boolean;
}

/**
 * Scores one race: finishers are ranked by corrected time (standard
 * competition ranking). Anyone who did not finish or did not race
 * receives the maximum points for the race (the number of competitors),
 * unless `excludeDnsDnf` is set, in which case they score 0.
 */
export function racePoints(entries: RawEntry[], options: RacePointsOptions = {}): ScoredEntry[] {
  const total = entries.length;
  const nonFinisherPoints = options.excludeDnsDnf ? 0 : total;

  const scored: ScoredEntry[] = entries.map((e) => {
    const ct =
      e.status === 'finished' && e.timeSeconds != null && e.handicap != null
        ? correctedTime(e.timeSeconds, e.handicap)
        : null;
    return { competitorId: e.competitorId, status: e.status, correctedTime: ct, points: nonFinisherPoints };
  });

  const finishedIdx = scored
    .map((_, i) => i)
    .filter((i) => scored[i].status === 'finished' && scored[i].correctedTime != null);
  const finishedTimes = finishedIdx.map((i) => scored[i].correctedTime as number);
  const ranks = standardRanks(finishedTimes);
  finishedIdx.forEach((idx, k) => {
    scored[idx].points = ranks[k];
  });

  return scored;
}

export interface DiscardResult {
  total: number;
  discarded: boolean[];
}

/**
 * Drops a competitor's worst (highest-scoring) race results from their
 * total. Never discards down to zero races — if `discards` is at least
 * as large as the race count, only races.length - 1 are actually dropped,
 * so a total always reflects at least one race.
 */
export function applyDiscards(pointsByRace: number[], discards: number): DiscardResult {
  const raceCount = pointsByRace.length;
  const effective = Math.max(0, Math.min(discards, raceCount > 0 ? raceCount - 1 : 0));
  const discarded = new Array(raceCount).fill(false);

  if (effective > 0) {
    const worstFirst = pointsByRace.map((_, i) => i).sort((a, b) => pointsByRace[b] - pointsByRace[a]);
    for (let i = 0; i < effective; i++) discarded[worstFirst[i]] = true;
  }

  const total = pointsByRace.reduce((sum, points, i) => (discarded[i] ? sum : sum + points), 0);
  return { total, discarded };
}

/**
 * Overall standings: total points per competitor summed across races,
 * ranked lowest-total-first using standard competition ranking.
 */
export function standings(
  competitorIds: number[],
  pointsByCompetitor: Map<number, number[]>
): StandingsRow[] {
  const totals = competitorIds.map((id) =>
    (pointsByCompetitor.get(id) || []).reduce((a, b) => a + b, 0)
  );
  const ranks = standardRanks(totals);
  return competitorIds.map((id, i) => ({
    competitorId: id,
    totalPoints: totals[i],
    rank: ranks[i],
  }));
}
