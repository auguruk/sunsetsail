import { Router } from 'express';
import { db } from '../db';
import { getOwnedCompetitor } from '../lib/queries';

const router = Router();

router.put('/:id', (req, res) => {
  const existing = getOwnedCompetitor(req.userId!, req.params.id);
  if (!existing) return res.status(404).json({ error: 'competitor not found' });

  const { name, roomNumber } = req.body || {};
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'competitor name is required' });
  }
  if (!roomNumber || !String(roomNumber).trim()) {
    return res.status(400).json({ error: 'room number is required' });
  }

  db.prepare('UPDATE competitors SET name = ?, room_number = ? WHERE id = ?').run(
    name.trim(),
    String(roomNumber).trim(),
    existing.id
  );
  res.json({ id: existing.id, name: name.trim(), roomNumber: String(roomNumber).trim() });
});

router.delete('/:id', (req, res) => {
  const existing = getOwnedCompetitor(req.userId!, req.params.id);
  if (!existing) return res.status(404).json({ error: 'competitor not found' });
  db.prepare('DELETE FROM competitors WHERE id = ?').run(existing.id);
  res.status(204).end();
});

export default router;
