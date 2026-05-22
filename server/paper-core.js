import { XMLParser } from 'fast-xml-parser';

const ARXIV_API = 'https://export.arxiv.org/api/query';
const OPENALEX_API = 'https://api.openalex.org/works';
const CROSSREF_API = 'https://api.crossref.org/works';
const DEVTO_API = 'https://dev.to/api/articles';
const GITHUB_REPO_SEARCH = 'https://api.github.com/search/repositories';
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
  llm: ['language model', 'large language', 'llm', 'instruction', 'alignment', 'reasoning', 'prompt', 'token', 'transformer', 'rag'],
  agent: ['agent', 'tool use', 'planning', 'workflow', 'autonomous', 'multi-agent', 'environment', 'reflection'],
  multimodal: ['vision-language', 'multimodal', 'image', 'video', 'audio', 'vlm', 'visual', 'diffusion'],
  robotics: ['robot', 'embodied', 'manipulation', 'navigation', 'policy', 'control', 'trajectory'],
  security: ['security', 'attack', 'privacy', 'jailbreak', 'adversarial', 'safety', 'red team', 'toxic'],
  infra: ['efficient', 'serving', 'inference', 'training', 'dataset', 'benchmark', 'compression', 'distillation', 'quantization', 'cache'],
};

const FREE_API_SOURCES = [
  { id: 'arxiv', label: 'arXiv API', auth: 'No key', role: '最新论文' },
  { id: 'openalex', label: 'OpenAlex', auth: 'No key', role: '引用/开放学术图谱' },
  { id: 'crossref', label: 'Crossref', auth: 'No key', role: 'DOI/期刊元数据' },
  { id: 'github', label: 'GitHub Search', auth: 'No key/OAuth optional', role: '代码与项目热度' },
  { id: 'devto', label: 'Dev.to', auth: 'No key', role: '开发者讨论' },
];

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
    source: 'demo',
    sourceLabel: 'Demo',
    hotScore: 92,
    difficulty: 3,
    citationCount: 0,
    externalSignals: [],
  };
}

function asArray(value) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function cleanText(value = '') {
  return String(value).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function detectTags(title, summary) {
  const text = `${title} ${summary}`.toLowerCase();
  return Object.entries(FIELD_KEYWORDS)
    .filter(([, words]) => words.some((word) => text.includes(word)))
    .map(([key]) => key);
}

function difficultyFrom(text, categories = []) {
  return Math.min(5, Math.max(1, 2 + Math.round(String(text || '').length / 950) + (categories.length > 2 ? 1 : 0)));
}

function scorePaper({ title, summary, published, citationCount = 0, source = 'arxiv' }) {
  const ageHours = Math.max(1, (Date.now() - new Date(published || Date.now()).getTime()) / 36e5);
  const keywordHits = Object.values(FIELD_KEYWORDS).flat().reduce((n, word) => n + (`${title} ${summary}`.toLowerCase().includes(word) ? 1 : 0), 0);
  const sourceBonus = source === 'arxiv' ? 8 : source === 'openalex' ? 5 : source === 'crossref' ? 2 : 0;
  return Number(Math.min(99.5, Math.max(48, 52 + Math.max(0, 30 - ageHours / 16) + keywordHits * 2.2 + Math.min(citationCount / 25, 9) + sourceBonus)).toFixed(1));
}

function termsFrom({ category = 'all', interests = '', search = '' }) {
  const interestTerms = String(interests || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 8);
  const searchTerm = String(search || '').trim();
  return [...interestTerms, searchTerm].filter(Boolean);
}

function searchPhrase(terms, category) {
  if (terms.length) return terms.join(' ');
  const fallback = {
    llm: 'large language model reasoning',
    agent: 'AI agent tool use planning',
    multimodal: 'multimodal vision language model',
    robotics: 'robotics embodied AI',
    security: 'AI safety jailbreak privacy',
    infra: 'LLM inference serving quantization',
    all: 'artificial intelligence machine learning',
  };
  return fallback[category] || fallback.all;
}


function relevanceTokens(terms = []) {
  const stop = new Set(['use', 'using', 'with', 'from', 'that', 'this', 'model', 'models', 'artificial', 'intelligence']);
  return terms.flatMap((term) => String(term).toLowerCase().split(/[^a-z0-9]+/)).filter((token) => token.length >= 3 && !stop.has(token)).slice(0, 8);
}

function isRelevantPaper(paper, terms = [], category = 'all') {
  const text = `${paper.title} ${paper.summary} ${paper.categories?.join(' ')} ${paper.tags?.join(' ')}`.toLowerCase();
  const tokens = relevanceTokens(terms);
  const matchesUser = !tokens.length || tokens.some((token) => text.includes(token));
  const aiWords = ['ai', 'artificial intelligence', 'machine learning', 'language model', 'llm', 'agent', 'neural', 'deep learning', 'transformer', 'multimodal', 'robot', 'inference', 'benchmark'];
  const matchesAI = aiWords.some((word) => text.includes(word)) || (paper.tags || []).length > 0 || category !== 'all';
  return matchesUser && matchesAI;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 9000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJson(url, options = {}) {
  const response = await fetchWithTimeout(url, options);
  if (!response.ok) throw new Error(`${url} ${response.status}`);
  return response.json();
}

async function fetchText(url, options = {}) {
  const response = await fetchWithTimeout(url, options);
  if (!response.ok) throw new Error(`${url} ${response.status}`);
  return response.text();
}

function normalizeArxivEntry(entry) {
  const id = String(entry.id || '').trim();
  const arxivId = (id.split('/abs/')[1] || id.split('/').pop() || '').replace(/v\d+$/, '');
  const title = cleanText(entry.title);
  const summary = cleanText(entry.summary);
  const authors = asArray(entry.author).map((a) => cleanText(typeof a === 'string' ? a : a?.name)).filter(Boolean);
  const categories = asArray(entry.category).map((c) => typeof c === 'string' ? c : c?.term || c?.['#text']).filter(Boolean);
  const tags = detectTags(title, summary);
  const published = entry.published || entry.updated || new Date().toISOString();
  return {
    id,
    arxivId,
    title,
    summary,
    authors,
    categories,
    tags,
    published,
    updated: entry.updated || published,
    pdf: `https://arxiv.org/pdf/${arxivId}`,
    url: `https://arxiv.org/abs/${arxivId}`,
    source: 'arxiv',
    sourceLabel: 'arXiv API',
    hotScore: scorePaper({ title, summary, published, source: 'arxiv' }),
    difficulty: difficultyFrom(summary, categories),
    citationCount: 0,
    externalSignals: [],
  };
}

async function fetchArxivPapers({ category, terms, max }) {
  const cats = (CATEGORIES[category] || CATEGORIES.all).slice(0, category === 'all' ? 7 : 4);
  const queryParts = cats.map((cat) => `cat:${cat}`);
  const termTokens = relevanceTokens(terms);
  const termQuery = termTokens.length ? ` AND (${termTokens.map((term) => `all:${term}`).join(' AND ')})` : '';
  const searchQuery = encodeURIComponent(`(${queryParts.join(' OR ')})${termQuery}`);
  const url = `${ARXIV_API}?search_query=${searchQuery}&sortBy=submittedDate&sortOrder=descending&max_results=${Math.min(max, 80)}`;
  const xml = await fetchText(url, { headers: { 'User-Agent': 'ai-paper-radar/0.3 public-apis integration' } });
  const data = parser.parse(xml);
  return asArray(data.feed?.entry).map(normalizeArxivEntry).filter((p) => p.arxivId && p.title && isRelevantPaper(p, terms, category));
}

function openAlexToPaper(work) {
  const title = cleanText(work.title || work.display_name);
  const summary = cleanText(work.abstract_inverted_index ? invertAbstract(work.abstract_inverted_index) : work.primary_location?.source?.display_name || 'OpenAlex indexed AI-related work.');
  const authors = asArray(work.authorships).map((a) => a.author?.display_name).filter(Boolean);
  const categories = asArray(work.concepts).slice(0, 5).map((c) => c.display_name).filter(Boolean);
  const tags = detectTags(title, `${summary} ${categories.join(' ')}`);
  const url = work.primary_location?.landing_page_url || work.doi || work.id;
  const published = work.publication_date || work.created_date || new Date().toISOString();
  return {
    id: work.id,
    arxivId: work.ids?.arxiv?.split('/').pop() || work.doi || work.id,
    title,
    summary,
    authors,
    categories,
    tags,
    published,
    updated: work.updated_date || published,
    pdf: work.primary_location?.pdf_url || url,
    url,
    doi: work.doi,
    venue: work.primary_location?.source?.display_name || '',
    source: 'openalex',
    sourceLabel: 'OpenAlex',
    hotScore: scorePaper({ title, summary, published, citationCount: work.cited_by_count, source: 'openalex' }),
    difficulty: difficultyFrom(summary, categories),
    citationCount: work.cited_by_count || 0,
    externalSignals: [],
  };
}

function invertAbstract(index = {}) {
  const words = [];
  Object.entries(index).forEach(([word, positions]) => asArray(positions).forEach((pos) => { words[pos] = word; }));
  return words.filter(Boolean).join(' ');
}

async function fetchOpenAlexPapers({ category, terms, max }) {
  const phrase = encodeURIComponent(`artificial intelligence ${searchPhrase(terms, category)}`);
  const from = new Date(Date.now() - 1000 * 60 * 60 * 24 * 180).toISOString().slice(0, 10);
  const url = `${OPENALEX_API}?search=${phrase}&filter=from_publication_date:${from},type:article&sort=cited_by_count:desc&per-page=${Math.min(max, 50)}`;
  const json = await fetchJson(url, { headers: { 'User-Agent': 'ai-paper-radar/0.3 (mailto:hello@example.com)' } });
  return asArray(json.results).map(openAlexToPaper).filter((p) => p.title && isRelevantPaper(p, terms, category));
}

function crossrefToPaper(item) {
  const title = cleanText(asArray(item.title)[0]);
  const summary = cleanText(asArray(item.abstract)[0] || `${asArray(item['container-title'])[0] || 'Crossref'} metadata record.`);
  const authors = asArray(item.author).map((a) => `${a.given || ''} ${a.family || ''}`.trim()).filter(Boolean);
  const categories = asArray(item.subject).slice(0, 5);
  const tags = detectTags(title, `${summary} ${categories.join(' ')}`);
  const publishedParts = item.published?.['date-parts']?.[0] || item.created?.['date-parts']?.[0] || [];
  const published = publishedParts.length ? new Date(publishedParts[0], (publishedParts[1] || 1) - 1, publishedParts[2] || 1).toISOString() : new Date().toISOString();
  return {
    id: item.URL || item.DOI,
    arxivId: item.DOI || item.URL,
    title,
    summary,
    authors,
    categories,
    tags,
    published,
    updated: published,
    pdf: item.URL,
    url: item.URL,
    doi: item.DOI,
    venue: asArray(item['container-title'])[0] || '',
    source: 'crossref',
    sourceLabel: 'Crossref',
    hotScore: scorePaper({ title, summary, published, citationCount: item['is-referenced-by-count'], source: 'crossref' }),
    difficulty: difficultyFrom(summary, categories),
    citationCount: item['is-referenced-by-count'] || 0,
    externalSignals: [],
  };
}

async function fetchCrossrefPapers({ category, terms, max }) {
  const phrase = encodeURIComponent(`artificial intelligence ${searchPhrase(terms, category)}`);
  const from = new Date(Date.now() - 1000 * 60 * 60 * 24 * 365).toISOString().slice(0, 10);
  const url = `${CROSSREF_API}?query=${phrase}&filter=from-pub-date:${from},type:journal-article&rows=${Math.min(max, 35)}&sort=published&order=desc`;
  const json = await fetchJson(url, { headers: { 'User-Agent': 'ai-paper-radar/0.3 (mailto:hello@example.com)' } });
  return asArray(json.message?.items).map(crossrefToPaper).filter((p) => p.title && isRelevantPaper(p, terms, category));
}

async function fetchGithubSignals({ category, terms }) {
  const phrase = searchPhrase(terms, category).split(/\s+/).slice(0, 5).join(' ');
  const created = new Date(Date.now() - 1000 * 60 * 60 * 24 * 365).toISOString().slice(0, 10);
  const q = encodeURIComponent(`${phrase} created:>${created}`);
  const json = await fetchJson(`${GITHUB_REPO_SEARCH}?q=${q}&sort=stars&order=desc&per_page=8`, {
    headers: { 'Accept': 'application/vnd.github+json', 'User-Agent': 'ai-paper-radar/0.3' },
  });
  return asArray(json.items).map((repo) => ({
    id: `github-${repo.id}`,
    source: 'github',
    title: repo.full_name,
    summary: repo.description || 'GitHub repository signal',
    url: repo.html_url,
    heat: Math.min(99, 45 + Math.log10((repo.stargazers_count || 1) + 1) * 12),
    meta: `${repo.stargazers_count || 0} stars · ${repo.language || 'code'}`,
  }));
}

async function fetchDevToSignals({ category, terms }) {
  const tag = (terms[0] || category || 'ai').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) || 'ai';
  const url = `${DEVTO_API}?tag=${encodeURIComponent(tag)}&top=7&per_page=8`;
  const json = await fetchJson(url, { headers: { 'User-Agent': 'ai-paper-radar/0.3' } });
  return asArray(json).map((article) => ({
    id: `devto-${article.id}`,
    source: 'devto',
    title: article.title,
    summary: article.description || article.tag_list?.join(', ') || 'Dev.to article signal',
    url: article.url,
    heat: Math.min(99, 45 + (article.public_reactions_count || 0) * 1.5),
    meta: `${article.public_reactions_count || 0} reactions · ${article.readable_publish_date || ''}`,
  }));
}

function mergePapers(groups, max) {
  const seen = new Set();
  return groups
    .flat()
    .filter((paper) => {
      const key = String(paper.arxivId || paper.doi || paper.title).toLowerCase().replace(/\s+/g, ' ').slice(0, 160);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => b.hotScore - a.hotScore)
    .slice(0, Math.min(Number(max) || 60, 100));
}

function buildSourceStatus(results) {
  return FREE_API_SOURCES.map((source, index) => {
    const result = results[index];
    return { ...source, ok: result?.status === 'fulfilled', count: result?.status === 'fulfilled' ? asArray(result.value).length : 0, error: result?.status === 'rejected' ? result.reason?.message : '' };
  });
}

export async function getPapers({ category = 'all', interests = '', search = '', max = 60 } = {}) {
  const terms = termsFrom({ category, interests, search });
  const key = JSON.stringify({ category, terms, max });
  const cached = cache.get(key);
  if (cached && Date.now() - cached.time < CACHE_TTL) return cached.data;

  const request = { category, terms, max: Number(max) || 60 };
  const results = await Promise.allSettled([
    fetchArxivPapers(request),
    fetchOpenAlexPapers(request),
    fetchCrossrefPapers(request),
    fetchGithubSignals(request),
    fetchDevToSignals(request),
  ]);

  const paperGroups = results.slice(0, 3).map((result) => result.status === 'fulfilled' ? result.value : []);
  const signalGroups = results.slice(3).map((result) => result.status === 'fulfilled' ? result.value : []);
  const entries = mergePapers(paperGroups, max);
  const signals = signalGroups.flat().sort((a, b) => b.heat - a.heat).slice(0, 16);
  const sourceStatus = buildSourceStatus(results);

  if (entries.length) {
    const payload = { updated: new Date().toISOString(), total: entries.length, mode: 'multi-api', sourceStatus, signals, entries };
    cache.set(key, { time: Date.now(), data: payload });
    return payload;
  }

  const error = results.find((r) => r.status === 'rejected')?.reason?.message || 'No live API entries';
  const payload = { updated: new Date().toISOString(), total: DEMO_PAPERS.length, mode: 'demo', error, sourceStatus, signals, entries: DEMO_PAPERS };
  cache.set(key, { time: Date.now(), data: payload });
  return payload;
}
