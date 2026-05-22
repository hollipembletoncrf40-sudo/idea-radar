import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { refreshData } from './radar-core.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 8788);

app.use(express.json());

app.get('/api/ideas', async (req, res) => {
  const payload = await refreshData(false, { topic: req.query.q || req.query.topic || '' });
  res.json(payload);
});

app.get('/api/signals', async (req, res) => {
  const payload = await refreshData(false, { topic: req.query.q || req.query.topic || '' });
  res.json({ updatedAt: payload.updatedAt, mode: payload.mode, topic: payload.topic, expandedTopic: payload.expandedTopic, sourceMeta: payload.sourceMeta, signals: payload.signals, stats: payload.stats });
});

app.post('/api/refresh', async (req, res) => {
  const payload = await refreshData(true, { topic: req.query.q || req.query.topic || req.body?.q || req.body?.topic || '' });
  res.json(payload);
});

app.get('/api/refresh', async (req, res) => {
  const payload = await refreshData(true, { topic: req.query.q || req.query.topic || '' });
  res.json(payload);
});

if (process.env.NODE_ENV === 'production') {
  const dist = path.join(__dirname, '..', 'dist');
  app.use(express.static(dist));
  app.get('*', (_, res) => res.sendFile(path.join(dist, 'index.html')));
}

const server = app.listen(PORT, () => console.log(`Idea Radar server: http://localhost:${PORT}`));
server.on('error', (error) => {
  console.error(`Idea Radar server failed: ${error.message}`);
  process.exitCode = 1;
});
server.ref();
