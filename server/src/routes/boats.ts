import { Router } from 'express';
import { db } from '../db';

const router = Router();

function validateBoat(name: unknown, handicap: unknown): string | null {
  if (!name || typeof name !== 'string' || !name.trim()) return 'boat name is required';
  if (!Number.isInteger(handicap) || (handicap as number) < 1000 || (handicap as number) > 9999) {
    return 'handicap must be a 4-digit whole number (1000-9999)';
  }
  return null;
}

router.get('/', (req, res) => {
  const boats = db
    .prepare('SELECT id, name, handicap FROM boats WHERE user_id = ? ORDER BY name')
    .all(req.userId);
  res.json(boats);
});

router.post('/', (req, res) => {
  const { name, handicap } = req.body || {};
  const err = validateBoat(name, handicap);
  if (err) return res.status(400).json({ error: err });

  try {
    const info = db
      .prepare('INSERT INTO boats (user_id, name, handicap) VALUES (?, ?, ?)')
      .run(req.userId, (name as string).trim(), handicap);
    res.status(201).json({ id: info.lastInsertRowid, name: (name as string).trim(), handicap });
  } catch (e: any) {
    if (String(e.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'a boat with that name already exists' });
    }
    throw e;
  }
});

router.put('/:id', (req, res) => {
  const { name, handicap } = req.body || {};
  const err = validateBoat(name, handicap);
  if (err) return res.status(400).json({ error: err });

  try {
    const info = db
      .prepare('UPDATE boats SET name = ?, handicap = ? WHERE id = ? AND user_id = ?')
      .run((name as string).trim(), handicap, req.params.id, req.userId);
    if (info.changes === 0) return res.status(404).json({ error: 'boat not found' });
    res.json({ id: Number(req.params.id), name: (name as string).trim(), handicap });
  } catch (e: any) {
    if (String(e.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'a boat with that name already exists' });
    }
    throw e;
  }
});

router.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM boats WHERE id = ? AND user_id = ?').run(req.params.id, req.userId);
  if (info.changes === 0) return res.status(404).json({ error: 'boat not found' });
  res.status(204).end();
});

export default router;
