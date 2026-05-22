import { refreshData } from '../server/radar-core.js';

export default async function handler(req, res) {
  try {
    const topic = req.query?.q || req.query?.topic || '';
    const payload = await refreshData(false, { topic });
    res.status(200).json({ updatedAt: payload.updatedAt, mode: payload.mode, topic: payload.topic, expandedTopic: payload.expandedTopic, sourceMeta: payload.sourceMeta, signals: payload.signals, stats: payload.stats });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}
