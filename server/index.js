import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getPapers } from './paper-core.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 8787);

app.use(express.json());

app.get('/api/papers', async (req, res) => {
  try {
    const payload = await getPapers(req.query);
    res.json(payload);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

if (process.env.NODE_ENV === 'production') {
  const dist = path.join(__dirname, '..', 'dist');
  app.use(express.static(dist));
  app.get('*', (_, res) => res.sendFile(path.join(dist, 'index.html')));
}

const server = app.listen(PORT, () => console.log(`AI Paper Radar server: http://localhost:${PORT}`));
server.on('error', (error) => {
  console.error(`AI Paper Radar server failed: ${error.message}`);
  process.exitCode = 1;
});
server.ref();
