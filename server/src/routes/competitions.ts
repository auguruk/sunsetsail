import { Router } from 'express';
import { db } from '../db';
import {
  computeResults,
  getOwnedCompetition,
  provisionEntriesForCompetitor,
  provisionEntriesForRace,
} from '../lib/queries';

const router = Router();

function validateSettings(discards: unknown, excludeDnsDnf: unknown): string | null {
  if (discards !== undefined && (!Number.isInteger(discards) || (discards as number) < 0)) {
    return 'discards must be a non-negative whole number';
  }
  if (excludeDnsDnf !== undefined && typeof excludeDnsDnf !== 'boolean') {
    return 'excludeDnsDnf must be true or false';
  }
  return null;
}

router.get('/', (req, res) => {
  const rows = db
    .prepare(
      `SELECT id, name, created_at as createdAt, discards, exclude_dns_dnf as excludeDnsDnf
       FROM competitions WHERE user_id = ? ORDER BY created_at DESC`
    )
    .all(req.userId) as any[];
  res.json(rows.map((r) => ({ ...r, excludeDnsDnf: Boolean(r.excludeDnsDnf) })));
});

router.post('/', (req, res) => {
  const { name, discards = 0, excludeDnsDnf = false } = req.body || {};
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'competition name is required' });
  }
  const err = validateSettings(discards, excludeDnsDnf);
  if (err) return res.status(400).json({ error: err });

  const info = db
    .prepare('INSERT INTO competitions (user_id, name, discards, exclude_dns_dnf) VALUES (?, ?, ?, ?)')
    .run(req.userId, name.trim(), discards, excludeDnsDnf ? 1 : 0);
  res.status(201).json({ id: info.lastInsertRowid, name: name.trim(), discards, excludeDnsDnf });
});

router.get('/:id', (req, res) => {
  const comp = getOwnedCompetition(req.userId!, req.params.id);
  if (!comp) return res.status(404).json({ error: 'competition not found' });
  const competitors = db
    .prepare('SELECT id, name, room_number as roomNumber FROM competitors WHERE competition_id = ? ORDER BY name')
    .all(comp.id);
  const races = db
    .prepare('SELECT id, name, race_date as raceDate FROM races WHERE competition_id = ? ORDER BY created_at')
    .all(comp.id);
  res.json({ ...comp, competitors, races });
});

router.put('/:id', (req, res) => {
  const existing = getOwnedCompetition(req.userId!, req.params.id);
  if (!existing) return res.status(404).json({ error: 'competition not found' });

  const { name, discards = existing.discards, excludeDnsDnf = existing.excludeDnsDnf } = req.body || {};
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'competition name is required' });
  }
  const err = validateSettings(discards, excludeDnsDnf);
  if (err) return res.status(400).json({ error: err });

  db.prepare('UPDATE competitions SET name = ?, discards = ?, exclude_dns_dnf = ? WHERE id = ?').run(
    name.trim(),
    discards,
    excludeDnsDnf ? 1 : 0,
    existing.id
  );
  res.json({ id: existing.id, name: name.trim(), discards, excludeDnsDnf });
});

router.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM competitions WHERE id = ? AND user_id = ?').run(req.params.id, req.userId);
  if (info.changes === 0) return res.status(404).json({ error: 'competition not found' });
  res.status(204).end();
});

router.post('/:id/competitors', (req, res) => {
  const comp = getOwnedCompetition(req.userId!, req.params.id);
  if (!comp) return res.status(404).json({ error: 'competition not found' });

  const { name, roomNumber } = req.body || {};
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'competitor name is required' });
  }
  if (!roomNumber || !String(roomNumber).trim()) {
    return res.status(400).json({ error: 'room number is required' });
  }

  const info = db
    .prepare('INSERT INTO competitors (competition_id, name, room_number) VALUES (?, ?, ?)')
    .run(comp.id, name.trim(), String(roomNumber).trim());
  provisionEntriesForCompetitor(comp.id, info.lastInsertRowid as number);
  res.status(201).json({ id: info.lastInsertRowid, name: name.trim(), roomNumber: String(roomNumber).trim() });
});

router.post('/:id/races', (req, res) => {
  const comp = getOwnedCompetition(req.userId!, req.params.id);
  if (!comp) return res.status(404).json({ error: 'competition not found' });

  const { name, raceDate } = req.body || {};
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'race name is required' });
  }

  const info = db
    .prepare('INSERT INTO races (competition_id, name, race_date) VALUES (?, ?, ?)')
    .run(comp.id, name.trim(), raceDate || null);
  provisionEntriesForRace(info.lastInsertRowid as number, comp.id);
  res.status(201).json({ id: info.lastInsertRowid, name: name.trim(), raceDate: raceDate || null });
});

router.get('/:id/results', (req, res) => {
  const comp = getOwnedCompetition(req.userId!, req.params.id);
  if (!comp) return res.status(404).json({ error: 'competition not found' });
  res.json(computeResults(comp.id));
});

export default router;
