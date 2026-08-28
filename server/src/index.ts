import cookieParser from 'cookie-parser';
import express from 'express';
import path from 'path';
import './db';
import { IS_PRODUCTION, PORT } from './config';
import { authMiddleware } from './middleware/auth';
import authRoutes from './routes/auth';
import boatsRoutes from './routes/boats';
import competitionsRoutes from './routes/competitions';
import competitorsRoutes from './routes/competitors';
import racesRoutes from './routes/races';

const app = express();
app.use(express.json());
app.use(cookieParser());

app.use('/api/auth', authRoutes);

app.use('/api', authMiddleware);
app.use('/api/boats', boatsRoutes);
app.use('/api/competitions', competitionsRoutes);
app.use('/api/competitors', competitorsRoutes);
app.use('/api/races', racesRoutes);

if (IS_PRODUCTION) {
  const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`sunsetsail server listening on :${PORT}`);
});
