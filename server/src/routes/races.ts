import { Router } from 'express';
import { db } from '../db';
import { getOwnedCompetition, getOwnedRace, getScoredRaceEntries } from '../lib/queries';

const router = Router();

const VALID_STATUSES = new Set(['finished', 'dnf', 'dns']);

function getExcludeDnsDnf(userId: number, competitionId: number): boolean {
  return getOwnedCompetition(userId, competitionId)?.excludeDnsDnf ?? false;
}

router.get('/:id', (req, res) => {
  const race = getOwnedRace(req.userId!, req.params.id);
  if (!race) return res.status(404).json({ error: 'race not found' });
  res.json(race);
});

router.delete('/:id', (req, res) => {
  const race = getOwnedRace(req.userId!, req.params.id);
  if (!race) return res.status(404).json({ error: 'race not found' });
  db.prepare('DELETE FROM races WHERE id = ?').run(race.id);
  res.status(204).end();
});

router.get('/:id/entries', (req, res) => {
  const race = getOwnedRace(req.userId!, req.params.id);
  if (!race) return res.status(404).json({ error: 'race not found' });
  const excludeDnsDnf = getExcludeDnsDnf(req.userId!, race.competitionId);
  const boats = db.prepare('SELECT id, name, handicap FROM boats WHERE user_id = ? ORDER BY name').all(req.userId);
  res.json({ race: { ...race, excludeDnsDnf }, entries: getScoredRaceEntries(race.id, { excludeDnsDnf }), boats });
});

router.put('/:id/entries', (req, res) => {
  const race = getOwnedRace(req.userId!, req.params.id);
  if (!race) return res.status(404).json({ error: 'race not found' });

  const { entries } = req.body || {};
  if (!Array.isArray(entries)) return res.status(400).json({ error: 'entries must be an array' });

  for (const e of entries) {
    if (!VALID_STATUSES.has(e.status)) return res.status(400).json({ error: `invalid status: ${e.status}` });
    if (e.status === 'finished') {
      if (!Number.isInteger(e.timeSeconds) || e.timeSeconds <= 0) {
        return res.status(400).json({ error: 'a finished entry needs a valid time' });
      }
      if (!e.boatId) return res.status(400).json({ error: 'a finished entry needs a boat' });
    }
  }

  const validCompetitorIds = new Set(
    (db.prepare('SELECT id FROM competitors WHERE competition_id = ?').all(race.competitionId) as { id: number }[]).map(
      (r) => r.id
    )
  );
  const validBoatIds = new Set(
    (db.prepare('SELECT id FROM boats WHERE user_id = ?').all(req.userId) as { id: number }[]).map((b) => b.id)
  );

  const upsert = db.prepare(
    `INSERT INTO race_entries (race_id, competitor_id, boat_id, time_seconds, status)
     VALUES (@raceId, @competitorId, @boatId, @timeSeconds, @status)
     ON CONFLICT(race_id, competitor_id) DO UPDATE SET
       boat_id = excluded.boat_id, time_seconds = excluded.time_seconds, status = excluded.status`
  );

  const tx = db.transaction((rows: any[]) => {
    for (const e of rows) {
      if (!validCompetitorIds.has(e.competitorId)) continue;
      const boatId = e.boatId && validBoatIds.has(e.boatId) ? e.boatId : null;
      upsert.run({
        raceId: race.id,
        competitorId: e.competitorId,
        boatId: e.status === 'finished' ? boatId : boatId,
        timeSeconds: e.status === 'finished' ? e.timeSeconds : null,
        status: e.status,
      });
    }
  });
  tx(entries);

  const excludeDnsDnf = getExcludeDnsDnf(req.userId!, race.competitionId);
  res.json({ entries: getScoredRaceEntries(race.id, { excludeDnsDnf }) });
});

export default router;
