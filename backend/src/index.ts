import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import profilesRouter from './routes/profiles.js';
import competitionsRouter from './routes/competitions.js';
import teamPostsRouter from './routes/teamPosts.js';
import applicationsRouter from './routes/applications.js';
import uploadsRouter from './routes/uploads.js';
import skillsRouter from './routes/skills.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.frontendUrl.split(',').map((s) => s.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'TimLomba API',
    cognitoConfigured: env.isCognitoConfigured,
    s3Configured: env.isS3Configured,
    devAuthEnabled: env.allowDevAuth,
  });
});

app.use('/api/profiles', profilesRouter);
app.use('/api/competitions', competitionsRouter);
app.use('/api/team-posts', teamPostsRouter);
app.use('/api/applications', applicationsRouter);
app.use('/api/uploads', uploadsRouter);
app.use('/api/skills', skillsRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
});

app.use(errorHandler);

app.listen(env.port, () => {
  console.log(`TimLomba backend berjalan di http://localhost:${env.port}`);
});
