import { XMLParser } from 'fast-xml-parser';

const ARXIV_RSS = 'https://rss.arxiv.org/rss';
const CACHE_TTL = 1000 * 60 * 20;
const cache = new Map();
const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '', textNodeName: '#text' });

export const CATEGORIES = {
  all: ['cs.AI', 'cs.CL', 'cs.CV', 'cs.LG', 'cs.MA', 'cs.RO', 'cs.CR'],
  llm: ['cs.CL', 'cs.AI', 'cs.LG'],
  agent: ['cs.AI', 'cs.MA', 'cs.CL'],
  multimodal: ['cs.CV', 'cs.CL', 'cs.AI'],
  robotics: ['cs.RO', 'cs.AI', 'cs.LG'],
  security: ['cs.CR', 'cs.AI', 'cs.LG'],
  infra: ['cs.LG', 'cs.DC', 'cs.SE', 'cs.AI'],
};

const FIELD_KEYWORDS = {
  llm: ['language model', 'large language', 'llm', 'instruction', 'alignment', 'reasoning', 'prompt', 'token', 'transformer'],
  agent: ['agent', 'tool use', 'planning', 'workflow', 'autonomous', 'multi-agent', 'environment', 'reflection'],
  multimodal: ['vision-language', 'multimodal', 'image', 'video', 'audio', 'vlm', 'visual', 'diffusion'],
  robotics: ['robot', 'embodied', 'manipulation', 'navigation', 'policy', 'control', 'trajectory'],
  security: ['security', 'attack', 'privacy', 'jailbreak', 'adversarial', 'safety', 'red team', 'toxic'],
  infra: ['efficient', 'serving', 'inference', 'training', 'dataset', 'benchmark', 'compression', 'distillation', 'quantization', 'cache'],
};

const DEMO_PAPERS = [
  demoPaper('2605.20189', 'SOLAR: A Self-Optimizing Open-Ended Autonomous Agent for Lifelong Learning and Continual Adaptation', 'This paper proposes an autonomous agent that can adapt over time using meta-learning and reinforcement learning. It treats model weights as an environment to explore, keeps an evolving memory of valid adaptation strategies, and targets real-world settings where data distribution changes continuously.', ['cs.AI', 'cs.LG'], ['llm', 'agent', 'infra']),
  demoPaper('2605.20190', 'Tool-Augmented Agent for Closed-loop Optimization, Simulation, and Modeling Orchestration', 'This paper introduces COSMO-Agent, a tool-augmented reinforcement learning framework that lets LLMs orchestrate CAD generation, simulation, result parsing, and geometry revision in a closed loop. It aims to bridge the gap between design feedback and valid engineering changes.', ['cs.AI', 'cs.GR'], ['agent', 'infra']),
  demoPaper('2605.20423', 'OSCToM: RL-Guided Adversarial Generation for High-Order Theory of Mind', 'This paper studies whether language models can reason about nested beliefs in complex social situations. It uses reinforcement learning and data synthesis to create harder Theory-of-Mind examples, helping smaller models improve multi-layer social reasoning.', ['cs.AI'], ['llm', 'agent', 'security']),
];

function demoPaper(arxivId, title, summary, categories, tags) {
  return {
    id: `https://arxiv.org/abs/${arxivId}`,
    arxivId,
    title,
    summary,
    authors: ['arXiv authors'],
    categories,
    tags,
    published: new Date().toUTCString(),
    updated: new Date().toUTCString(),
    pdf: `https://arxiv.org/pdf/${arxivId}`,
    url: `https://arxiv.org/abs/${arxivId}`,
    hotScore: 92,
    difficulty: 3,
  };
}

function asArray(value) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function stripDescription(description = '') {
  return String(description)
    .replace(/\s+/g, ' ')
    .replace(/^arXiv:[^A]+Announce Type:[^A]+Abstract:\s*/i, '')
    .replace(/^.*?Abstract:\s*/i, '')
    .trim();
}

function detectTags(title, summary) {
  const text = `${title} ${summary}`.toLowerCase();
  return Object.entries(FIELD_KEYWORDS)
    .filter(([, words]) => words.some((word) => text.includes(word)))
    .map(([key]) => key);
}

function normalizeItem(item) {
  const link = String(item.link || '').trim();
  const arxivId = (link.split('/abs/')[1] || String(item.guid?.['#text'] || item.guid || '').split(':').pop() || link.split('/').pop() || '').replace(/v\d+$/, '');
  const title = String(item.title || '').replace(/\s+/g, ' ').trim();
  const summary = stripDescription(item.description);
  const authors = String(item['dc:creator'] || '').split(',').map((x) => x.trim()).filter(Boolean);
  const categories = asArray(item.category).map((c) => typeof c === 'string' ? c : c?.['#text']).filter(Boolean);
  const tags = detectTags(title, summary);
  const publishedDate = new Date(item.pubDate || Date.now());
  const ageHours = Math.max(1, (Date.now() - publishedDate.getTime()) / 36e5);
  const keywordHits = Object.values(FIELD_KEYWORDS).flat().reduce((n, word) => n + (`${title} ${summary}`.toLowerCase().includes(word) ? 1 : 0), 0);
  const hotScore = Math.min(99.5, Math.max(50, 58 + Math.max(0, 26 - ageHours / 10) + keywordHits * 2.4 + Math.min(summary.length / 500, 7)));
  const difficulty = Math.min(5, Math.max(1, 2 + Math.round(summary.length / 950) + (categories.length > 2 ? 1 : 0)));
  return {
    id: link,
    arxivId,
    title,
    summary,
    authors,
    categories,
    tags,
    published: item.pubDate,
    updated: item.pubDate,
    pdf: link.replace('/abs/', '/pdf/'),
    url: link,
    hotScore: Number(hotScore.toFixed(1)),
    difficulty,
  };
}

function matchTerms(paper, terms) {
  if (!terms.length) return true;
  const text = `${paper.title} ${paper.summary} ${paper.categories.join(' ')} ${paper.tags.join(' ')}`.toLowerCase();
  return terms.some((term) => text.includes(term.toLowerCase()));
}

export async function getPapers({ category = 'all', interests = '', search = '', max = 60 } = {}) {
  const interestTerms = String(interests || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 8);
  const searchTerm = String(search || '').trim();
  const terms = [...interestTerms, searchTerm].filter(Boolean);
  const cats = (CATEGORIES[category] || CATEGORIES.all).slice(0, category === 'all' ? 7 : 4);
  const key = JSON.stringify({ category, terms, max });
  const cached = cache.get(key);
  if (cached && Date.now() - cached.time < CACHE_TTL) return cached.data;

  try {
    const all = [];
    for (const cat of cats) {
      const response = await fetch(`${ARXIV_RSS}/${cat}`, { headers: { 'User-Agent': 'ai-paper-radar/0.2' } });
      if (!response.ok) continue;
      const xml = await response.text();
      const data = parser.parse(xml);
      all.push(...asArray(data.rss?.channel?.item).map(normalizeItem));
    }
    const seen = new Set();
    let entries = all.filter((paper) => paper.arxivId && !seen.has(paper.arxivId) && seen.add(paper.arxivId));
    entries = entries.filter((paper) => matchTerms(paper, terms));
    entries = entries.sort((a, b) => b.hotScore - a.hotScore).slice(0, Math.min(Number(max) || 60, 100));
    if (!entries.length && terms.length) {
      entries = all.filter((paper) => paper.arxivId && !seen.has(`fallback-${paper.arxivId}`)).slice(0, Math.min(Number(max) || 60, 100));
    }
    const payload = { updated: new Date().toISOString(), total: entries.length, mode: 'live', entries };
    cache.set(key, { time: Date.now(), data: payload });
    return payload;
  } catch (error) {
    const payload = { updated: new Date().toISOString(), total: DEMO_PAPERS.length, mode: 'demo', error: error.message, entries: DEMO_PAPERS };
    cache.set(key, { time: Date.now(), data: payload });
    return payload;
  }
}
