import { refreshData } from '../server/radar-core.js';

export default async function handler(req, res) {
  try {
    const topic = req.query?.q || req.query?.topic || req.body?.q || req.body?.topic || '';
    const payload = await refreshData(true, { topic });
    res.status(200).json(payload);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}
