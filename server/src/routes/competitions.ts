import { Router } from 'express';
import { db } from '../db';
import {
  computeResults,
  getOwnedCompetition,
  provisionEntriesForCompetitor,
  provisionEntriesForRace,
} from '../lib/queries';

const router = Router();

router.get('/', (req, res) => {
  const rows = db
    .prepare('SELECT id, name, created_at as createdAt FROM competitions WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.userId);
  res.json(rows);
});

router.post('/', (req, res) => {
  const { name } = req.body || {};
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'competition name is required' });
  }
  const info = db.prepare('INSERT INTO competitions (user_id, name) VALUES (?, ?)').run(req.userId, name.trim());
  res.status(201).json({ id: info.lastInsertRowid, name: name.trim() });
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
  const { name } = req.body || {};
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'competition name is required' });
  }
  const info = db
    .prepare('UPDATE competitions SET name = ? WHERE id = ? AND user_id = ?')
    .run(name.trim(), req.params.id, req.userId);
  if (info.changes === 0) return res.status(404).json({ error: 'competition not found' });
  res.json({ id: Number(req.params.id), name: name.trim() });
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
