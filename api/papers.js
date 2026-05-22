import { getPapers } from '../server/paper-core.js';

export default async function handler(req, res) {
  try {
    const payload = await getPapers(req.query || {});
    res.status(200).json(payload);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}
