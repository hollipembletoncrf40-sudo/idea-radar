import { refreshData } from '../server/radar-core.js';

export default async function handler(req, res) {
  try {
    const payload = await refreshData(true);
    res.status(200).json(payload);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}
