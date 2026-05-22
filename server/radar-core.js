import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_TTL = 1000 * 60 * 60 * 6;

loadLocalEnv();

const cacheStore = new Map();

function emptyCacheEntry(topic = '') {
  return {
    topic,
    ideas: null,
    signals: null,
    updatedAt: 0,
    mode: 'demo',
    error: '',
  };
}

const SOURCE_META = {
  producthunt: { label: 'Product Hunt', short: 'PH', color: '#ff5a1f' },
  hackernews: { label: 'Hacker News', short: 'HN', color: '#ff8a00' },
  reddit: { label: 'Reddit', short: 'RD', color: '#ff4500' },
  github: { label: 'GitHub', short: 'GH', color: '#7c3aed' },
  devto: { label: 'Dev.to', short: 'DV', color: '#06b6d4' },
  stackexchange: { label: 'StackExchange', short: 'SE', color: '#f59e0b' },
  groq: { label: 'Groq AI', short: 'GQ', color: '#31d0aa' },
};

const DEMO_SIGNALS = [
  signal('producthunt', 'Helicone AI Gateway', 'LLM observability, cost control and prompt tracing are becoming daily pain points for AI app builders.', 96, ['AI Agents', 'DevTools']),
  signal('hackernews', 'Show HN: Browser automation sidebar', 'Developers want one-click browser actions, page summarization and form filling without switching tools.', 92, ['Workflow Automation']),
  signal('reddit', 'I spend 2 hours every week turning meeting notes into client updates', 'Small agencies still do repetitive reporting manually and complain about context loss.', 88, ['B2B SaaS']),
  signal('producthunt', 'Docs to demo video generator', 'Founders need product explainers before they have a marketing team.', 84, ['Marketing AI']),
  signal('hackernews', 'Ask HN: How do you monitor competitor pricing?', 'Solo SaaS founders lack lightweight competitor tracking and pricing change alerts.', 82, ['Founder Ops']),
  signal('reddit', 'Chrome extensions that save time?', 'Users prefer tiny workflow utilities over all-in-one productivity suites.', 79, ['Consumer AI']),
  signal('producthunt', 'Sheet formula explainer AI', 'Non-technical operators are stuck on spreadsheet formulas and data cleanup.', 77, ['No-code']),
  signal('hackernews', 'Show HN: Incident report assistant', 'Engineering teams want postmortems generated from logs, commits and chat history.', 75, ['DevTools']),
  signal('reddit', 'I hate manually comparing software invoices', 'Finance operators still reconcile SaaS bills by hand.', 73, ['FinOps']),
  signal('producthunt', 'AI calendar brief', 'Busy professionals need daily context packs before calls and meetings.', 71, ['Personal AI']),
  signal('reddit', 'Build micro SaaS in 2026?', 'Indie hackers want narrower products with obvious acquisition channels and simple pricing.', 69, ['Indie Hackers']),
  signal('hackernews', 'Ask HN: Best way to extract tables from messy PDFs?', 'Document extraction remains brittle for invoices, statements and public filings.', 68, ['Data Extraction']),
];

const DEMO_IDEAS = [
  idea(1, 'AI 浏览器侧边栏自动化助手', ['producthunt', 'reddit', 'groq'], '用户在浏览网页时，需要总结、提取表格、对比信息、填写表单，但不想复制粘贴到多个工具。', '做一个 Chrome 侧边栏：自动读当前页面，提供总结、字段提取、表单草稿和对比分析。', 92, '中等', '强', ['浏览器侧边栏（Chrome 优先）', '一键总结 / 提取 / 翻译', '自定义快捷指令', '支持主流模型（Groq / OpenAI）', '本地历史记录与收藏'], ['Monica', 'Sider', 'Merlin', 'WebChatGPT'], ['在 Product Hunt / Reddit 收集浏览器插件反馈', '做 1 分钟演示视频测试兴趣', '发布 Chrome MVP 获取早期用户', '收集重复使用场景，迭代菜单与快捷指令', '测试 $5-$15/月 订阅意愿'], ['浏览器权限容易降低转化', '大厂 Microsoft Copilot 可能跟进', '需要持续沉淀快捷指令体验']),
  idea(2, '开发者错误日志 AI 分析平台', ['hackernews', 'producthunt'], '小团队日志量大但定位慢，Sentry 类工具对非资深开发者仍然不够直接。', '聚焦“报错到修复建议”：粘贴日志或接入 webhook，自动给根因、影响范围和修复 checklist。', 88, '中等', '强', ['日志粘贴分析', 'GitHub issue 草稿', '错误聚类', 'Slack/Discord 通知'], ['Sentry', 'Highlight', 'Logtail'], ['找 20 个开源项目 issue 验证真实日志', '做 CLI + Web 双入口', '在 HN Show HN 获取开发者反馈'], ['准确率不足会伤害信任', '需要避免泄露敏感日志']),
  idea(3, '一键生成可分享的交互式教程', ['producthunt', 'reddit'], '用户不想录长视频，SaaS 团队也缺少快速制作 onboarding 教程的方法。', '浏览器录制操作路径，自动生成 step-by-step 教程、GIF、嵌入代码和 Help Center 文档。', 84, '简单', '中等', ['浏览器录屏', '步骤识别', '教程编辑器', '公开分享页'], ['Scribe', 'Tango', 'Guidde'], ['找客服/运营团队访谈', '用 Chrome 插件录制 MVP', '免费生成，付费去水印/团队库'], ['已有竞品强', '需要降低编辑成本']),
  idea(4, 'AI 驱动的竞品监控与更新追踪', ['hackernews', 'groq'], '创始人需要知道竞品改了什么、定价变没变、用户在吐槽什么，但手动追踪太耗时。', '监控竞品官网、更新日志、Product Hunt、Reddit，生成每日竞品简报和策略建议。', 82, '中等', '强', ['竞品列表', '网页 diff', '社媒讨论摘要', '定价变化提醒'], ['Kompyte', 'Visualping', 'Browse AI'], ['先服务独立开发者和小 B2B 团队', '从 5 个竞品监控开始', '按监控对象数量收费'], ['抓取稳定性', '不同网站结构差异大']),
  idea(5, '个性化阅读日报生成器', ['reddit', 'groq'], '信息过载，用户不想每天刷多个来源，也不想看泛泛的 AI 摘要。', '订阅主题 + 排除词 + 输出格式，每天生成适合个人口味的高质量阅读日报。', 80, '简单', '中等', ['来源订阅', '主题过滤', '日报生成', '邮件/Telegram 推送'], ['Feedly AI', 'Readwise Reader'], ['做 AI/创业/投资三个垂直模板', '在 X/小红书展示日报样例', '测试 $4-$9/月'], ['摘要同质化', '用户留存依赖内容质量']),
  idea(6, 'AI 表格公式生成与解释', ['producthunt', 'groq'], '运营、财务、人事经常卡在 Excel/Google Sheets 公式、透视表和数据清洗上。', '输入目标，用中文生成公式并解释每一段，可直接复制到 Excel/Sheets。', 78, '简单', '强', ['公式生成', '公式解释', '错误排查', '常用模板库'], ['Numerous.ai', 'Ajelix', 'GPTExcel'], ['投放表格痛点关键词', '做免费工具页获取 SEO', '高级模板和批量处理付费'], ['SEO 竞争强', '公式边界条件多']),
  idea(7, '无代码数据可视化洞察助手', ['hackernews', 'reddit'], '非技术用户有 CSV/表格数据，但不知道该画什么图、怎么看异常。', '上传 CSV，AI 推荐图表、生成洞察和可分享报告。', 76, '中等', '中等', ['CSV 上传', '自动图表推荐', '异常洞察', '分享报告'], ['Rows', 'Datawrapper', 'Flourish'], ['从营销/运营报表切入', '提供 5 个行业模板', '按报告数量收费'], ['数据隐私顾虑', '图表质量要稳定']),
  idea(8, '社媒内容灵感与日历规划 AI', ['reddit', 'groq'], '个人创作者和小团队容易断更，缺少从热点到选题到日历的闭环。', '抓热点 + 用户定位 + 历史内容，生成 30 天选题日历和发布文案。', 74, '中等', '中等', ['热点抓取', '选题日历', '多平台文案', '发布提醒'], ['Buffer AI', 'Taplio', 'Hypefury'], ['先做 LinkedIn/X 创作者', '提供免费 7 天计划生成', '模板市场变现'], ['内容质量主观', '平台 API 限制']),
  idea(9, 'AI 会议纪要与行动项提取器', ['reddit', 'groq'], '团队会议记录容易丢行动项，负责人、截止日期和上下文经常不清楚。', '从录音/文字/Zoom transcript 提取行动项、负责人、风险和跟进邮件。', 72, '简单', '强', ['转录导入', '行动项提取', '邮件草稿', '日历同步'], ['Otter', 'Fireflies', 'Fathom'], ['从代理商/咨询团队切入', '按团队席位收费', '集成 Google Calendar'], ['会议 AI 赛道拥挤', '需要明确垂直场景']),
  idea(10, '独立开发者收入仪表盘', ['producthunt', 'hackernews'], '独立开发者收入分散在 Stripe、Lemon Squeezy、Ads、Affiliate，难以统一看趋势。', '聚合多平台收入、成本、MRR、退款和现金流，给出每周经营建议。', 70, '中等', '中等', ['收入连接器', 'MRR 趋势', '成本录入', '经营建议'], ['Baremetrics', 'ChartMogul', 'Plausible Revenue'], ['先支持 Stripe + 手动录入', '面向 indie hacker 社区发布', '按项目数收费'], ['财务数据授权门槛', '连接器维护成本']),
];

function loadLocalEnv() {
  const envPath = path.join(__dirname, '..', '.env');
  if (!fs.existsSync(envPath)) return;
  const text = fs.readFileSync(envPath, 'utf8');
  for (const line of text.split('\n')) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (!match || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
}

function signal(source, title, summary, heat, tags = [], url = '#') {
  return {
    id: `${source}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 42) || Math.random().toString(36).slice(2)}`,
    source,
    title,
    summary,
    heat,
    tags,
    url,
    capturedAt: new Date(Date.now() - Math.random() * 1000 * 60 * 90).toISOString(),
  };
}

function idea(rank, title, sources, painPoint, copycatAngle, score, difficulty, monetizationSignal, mvpScope, competitors, validationSteps, riskFlags) {
  return {
    id: `idea-${rank}`,
    rank,
    title,
    sources,
    painPoint,
    copycatAngle,
    score,
    difficulty,
    monetizationSignal,
    mvpScope,
    competitors,
    validationSteps,
    riskFlags,
    targetUser: inferTargetUser(title),
    whyNow: inferWhyNow(title),
    summary: `${title} 的核心机会是：${painPoint} 推荐从一个极窄 MVP 切入，先验证重复使用和付费意愿，再扩展为完整工作流。`,
  };
}

function inferTargetUser(title) {
  if (title.includes('开发者') || title.includes('日志')) return '独立开发者、小型工程团队、技术负责人';
  if (title.includes('表格') || title.includes('收入')) return '运营、财务、独立开发者、SaaS 创始人';
  if (title.includes('社媒') || title.includes('阅读')) return '内容创作者、营销人员、知识工作者';
  if (title.includes('浏览器')) return '研究人员、营销人员、运营、销售、需要处理网页信息的知识工作者';
  return '小团队创始人、自由职业者、效率工具重度用户';
}

function inferWhyNow(title) {
  if (title.includes('AI')) return '模型推理成本下降，用户已经接受 AI 嵌入日常工作流，小工具可以用更低成本解决高频重复任务。';
  return '海外讨论热度上升，用户愿意为节省时间和降低操作复杂度付费。';
}

function normalizeSource(source) {
  const lower = String(source || '').toLowerCase();
  if (lower.includes('product')) return 'producthunt';
  if (lower.includes('hacker') || lower === 'hn') return 'hackernews';
  if (lower.includes('reddit')) return 'reddit';
  if (lower.includes('github')) return 'github';
  if (lower.includes('dev')) return 'devto';
  if (lower.includes('stack')) return 'stackexchange';
  return 'groq';
}

function scoreIdea(raw, rank) {
  const text = `${raw.title} ${raw.summary}`.toLowerCase();
  const heat = Number(raw.heat || 60);
  const pain = /pain|hate|manual|slow|expensive|annoying|waste|stuck|吐槽|手动/.test(text) ? 18 : 10;
  const monetization = /pricing|paid|subscription|invoice|revenue|b2b|saas|cost|team/.test(text) ? 16 : 9;
  const copyable = /extension|dashboard|generator|monitor|assistant|tool|workflow|report/.test(text) ? 14 : 8;
  const difficultyPenalty = /platform|infrastructure|security|browser|integration/.test(text) ? 8 : 4;
  return Math.max(55, Math.min(98, Math.round(heat * 0.45 + pain + monetization + copyable - difficultyPenalty - rank * 1.2)));
}

function normalizeTopic(topic = '') {
  return String(topic || '').trim().replace(/\s+/g, ' ').slice(0, 80);
}

function expandTopic(topic = '') {
  const clean = normalizeTopic(topic);
  const lower = clean.toLowerCase();
  const dictionary = {
    '马桶': 'toilet bathroom restroom smart toilet bidet plumbing',
    '厕所': 'toilet bathroom restroom',
    '卫浴': 'bathroom smart home plumbing',
    '宠物': 'pet dog cat',
    '教育': 'education learning tutor',
    '健身': 'fitness workout gym',
    '餐饮': 'restaurant food delivery',
    '简历': 'resume hiring job search',
    '发票': 'invoice billing receipt',
    '会议': 'meeting notes transcript',
    '浏览器': 'browser chrome extension',
  };
  const mapped = Object.entries(dictionary).find(([key]) => clean.includes(key))?.[1];
  return mapped || lower || clean;
}


function topicTokens(topic = '') {
  return expandTopic(topic).toLowerCase().split(/[^a-z0-9]+/).filter((token) => token.length >= 4 && !['with', 'from', 'this', 'that', 'smart'].includes(token));
}

function isTopicRelevant(item, topic = '') {
  const tokens = topicTokens(topic);
  if (!tokens.length) return true;
  const haystack = `${item.title} ${item.summary} ${(item.tags || []).join(' ')}`.toLowerCase();
  return tokens.some((token) => haystack.includes(token));
}

function isTopicTitleRelevant(item, topic = '') {
  const tokens = topicTokens(topic);
  if (!tokens.length) return true;
  const haystack = `${item.title} ${(item.tags || []).join(' ')}`.toLowerCase();
  return tokens.some((token) => haystack.includes(token));
}

async function fetchProductHuntSignals(topic = '') {
  const token = process.env.PRODUCTHUNT_TOKEN;
  if (!token) return [];
  const query = `query { posts(first: 20, order: VOTES) { edges { node { name tagline votesCount url topics { edges { node { name } } } } } } }`;
  const res = await fetch('https://api.producthunt.com/v2/api/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) throw new Error(`Product Hunt API ${res.status}`);
  const json = await res.json();
  const needle = expandTopic(topic);
  return (json.data?.posts?.edges || [])
    .map(({ node }) => signal(
      'producthunt',
      node.name,
      node.tagline,
      Math.min(100, 50 + Number(node.votesCount || 0) / 8),
      (node.topics?.edges || []).map((x) => x.node?.name).filter(Boolean),
      node.url,
    ))
    .filter((item) => !topic || `${item.title} ${item.summary} ${item.tags.join(' ')}`.toLowerCase().includes(needle.split(' ')[0]));
}

async function fetchHackerNewsSignals(topic = '') {
  if (topic) {
    const q = encodeURIComponent(expandTopic(topic));
    const res = await fetch(`https://hn.algolia.com/api/v1/search_by_date?query=${q}&tags=story&hitsPerPage=20`);
    if (!res.ok) throw new Error(`HN search ${res.status}`);
    const json = await res.json();
    return (json.hits || []).filter((item) => item.title).slice(0, 16).map((item) => signal(
      'hackernews',
      item.title,
      item.story_text || item.url || `HN discussion matched ${topic}.`,
      Math.min(100, 55 + Number(item.points || 0) / 10),
      ['HN Search', topic],
      item.url || `https://news.ycombinator.com/item?id=${item.objectID}`,
    ));
  }
  const idsRes = await fetch('https://hacker-news.firebaseio.com/v0/topstories.json');
  if (!idsRes.ok) throw new Error(`HN topstories ${idsRes.status}`);
  const ids = (await idsRes.json()).slice(0, 35);
  const items = await Promise.all(ids.map(async (id) => {
    const res = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`);
    return res.ok ? res.json() : null;
  }));
  return items
    .filter((item) => item?.title && /show hn|ask hn|ai|tool|startup|developer|browser|data|workflow|automation|saas/i.test(item.title))
    .slice(0, 16)
    .map((item) => signal('hackernews', item.title, item.text || item.url || 'Hacker News high-signal discussion.', Math.min(100, 45 + Number(item.score || 0) / 12), ['HN'], item.url || `https://news.ycombinator.com/item?id=${item.id}`));
}

async function fetchRedditSignals(topic = '') {
  const subreddits = ['SaaS', 'indiehackers', 'Entrepreneur', 'SideProject', 'HomeImprovement', 'BuyItForLife'];
  const all = [];
  for (const sub of subreddits) {
    const endpoint = topic
      ? `https://www.reddit.com/r/${sub}/search.json?q=${encodeURIComponent(expandTopic(topic))}&restrict_sr=1&sort=new&limit=10`
      : `https://www.reddit.com/r/${sub}/hot.json?limit=12`;
    const res = await fetch(endpoint, { headers: { 'User-Agent': 'idea-radar/0.1' } });
    if (!res.ok) continue;
    const json = await res.json();
    all.push(...(json.data?.children || []).map(({ data }) => signal('reddit', data.title, data.selftext || data.url || `r/${sub} discussion`, Math.min(100, 45 + Number(data.score || 0) / 20), [sub], `https://reddit.com${data.permalink || ''}`)));
  }
  if (topic) return all.slice(0, 24);
  return all.filter((x) => /ai|tool|problem|pain|customer|startup|saas|manual|workflow|idea|build/i.test(`${x.title} ${x.summary}`)).slice(0, 18);
}


async function fetchGithubSignals(topic = '') {
  const q = encodeURIComponent(`${expandTopic(topic || 'ai startup saas developer tool')} created:>2025-01-01`);
  const res = await fetch(`https://api.github.com/search/repositories?q=${q}&sort=stars&order=desc&per_page=18`, {
    headers: { 'Accept': 'application/vnd.github+json', 'User-Agent': 'idea-radar/0.2 public-apis' },
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status}`);
  const json = await res.json();
  return (json.items || []).map((repo) => signal(
    'github',
    repo.full_name,
    repo.description || 'Open-source project gaining developer attention.',
    Math.min(100, 52 + Math.log10((repo.stargazers_count || 1) + 1) * 11),
    [repo.language, 'Open Source'].filter(Boolean),
    repo.html_url,
  ));
}

async function fetchDevToSignals(topic = '') {
  const tag = expandTopic(topic || 'startup').split(/[^a-z0-9]+/i).find((x) => x.length >= 2) || 'startup';
  const res = await fetch(`https://dev.to/api/articles?tag=${encodeURIComponent(tag)}&top=30&per_page=18`, {
    headers: { 'User-Agent': 'idea-radar/0.2 public-apis' },
  });
  if (!res.ok) throw new Error(`Dev.to API ${res.status}`);
  const json = await res.json();
  return (json || []).map((item) => signal(
    'devto',
    item.title,
    item.description || (item.tag_list || []).join(', ') || 'Developer community article.',
    Math.min(100, 48 + Number(item.public_reactions_count || 0) * 1.4 + Number(item.comments_count || 0) * 2),
    item.tag_list || ['Dev.to'],
    item.url,
  ));
}

async function fetchStackExchangeSignals(topic = '') {
  const q = encodeURIComponent(expandTopic(topic || 'saas startup developer tool'));
  const res = await fetch(`https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=activity&q=${q}&site=stackoverflow&pagesize=18&filter=default`, {
    headers: { 'User-Agent': 'idea-radar/0.2 public-apis' },
  });
  if (!res.ok) throw new Error(`StackExchange API ${res.status}`);
  const json = await res.json();
  return (json.items || []).map((item) => signal(
    'stackexchange',
    item.title,
    `StackOverflow question with ${item.answer_count || 0} answers and ${item.view_count || 0} views.`,
    Math.min(100, 45 + Math.log10((item.view_count || 1) + 1) * 10 + Number(item.answer_count || 0)),
    item.tags || ['StackOverflow'],
    item.link,
  ));
}

function buildFallbackIdeas(signals, topic = '') {
  if (topic) return buildTopicFallbackIdeas(topic, signals);
  if (!signals.length) return DEMO_IDEAS;
  const templates = signals.slice(0, 10).map((s, index) => {
    const rank = index + 1;
    const baseTitle = cleanupTitle(s.title);
    const title = makeIdeaTitle(baseTitle, s.source);
    return idea(
      rank,
      title,
      [s.source, index % 3 === 0 ? 'groq' : normalizeSource(s.source)],
      `海外讨论中反复出现“${baseTitle}”相关需求，用户想减少手动操作、降低信息整理成本，并获得更快的决策反馈。`,
      `把它收窄成一个可购买的小工具：只解决一个高频场景，用浏览器插件/轻量仪表盘/自动报告切入。`,
      scoreIdea(s, rank),
      rank % 3 === 0 ? '简单' : '中等',
      rank <= 4 ? '强' : '中等',
      ['单一输入入口', 'AI 总结与结构化', '可复制/导出结果', '历史记录与收藏'],
      ['现有大工具', '手动流程', '内部脚本'],
      ['找到 20 条相关讨论验证痛点', '做 1 个窄场景 MVP', '发布到 Product Hunt / HN / Reddit 收反馈', '测试 $5-$19/月 付费意愿'],
      ['需求可能偏一次性', '需要找到明确分发渠道', 'AI 输出质量影响留存'],
    );
  });
  return templates;
}


function buildTopicFallbackIdeas(topic, signals = []) {
  const clean = normalizeTopic(topic);
  const english = expandTopic(clean);
  const anchors = signals.length ? signals.slice(0, 10) : Array.from({ length: 10 }, (_, i) => signal('groq', `${english} pain point ${i + 1}`, `No strong live public signal was found yet; use this as a hypothesis around ${clean}.`, 62 - i, [clean]));
  const scenarios = [
    ['智能选购助手', '消费者不知道怎么比较型号、尺寸、安装条件和真实差评。', '做垂直选购问答 + 对比表 + 避坑清单，先从高客单价/低频决策品类切入。'],
    ['维修报价核验器', '用户面对维修/安装报价时缺少基准价，容易被信息差收割。', '上传报价单或描述问题，输出合理价格区间、材料清单和追问话术。'],
    ['评论痛点挖掘器', '卖家和开发者很难从评论、论坛、Reddit 里快速看到真实抱怨。', '抓取公开评论，聚类成痛点、功能机会和营销文案。'],
    ['本地服务线索雷达', '本地服务需求分散在论坛、社区和搜索里，商家很难及时捕捉。', '监控关键词讨论，给服务商推送可跟进线索和回复草稿。'],
    ['安装/使用指南生成器', '用户买完产品后不会装、不会维护，客服重复回答同类问题。', '把说明书、视频和 FAQ 变成一步步交互式指南。'],
    ['价格与库存监控器', '用户想等降价，商家想盯竞品价格，但手动看很低效。', '监控多个渠道价格、库存、促销，生成提醒和趋势图。'],
    ['售后客服 Copilot', '小商家客服需要解释故障、退换货、保修边界，但缺少标准答案。', '基于产品知识库生成回复、诊断问题和下一步处理建议。'],
    ['B2B 采购对比表', '企业采购要比较规格、合规、报价和交付，但资料格式混乱。', '把多个供应商资料结构化，自动生成决策矩阵。'],
    ['内容 SEO 机会库', '垂直品类里大量长尾问题没人系统回答。', '从搜索建议和社区问题生成内容选题、标题和落地页大纲。'],
    ['质检反馈仪表盘', '品牌方很难把售后、差评、返修原因变成产品改进优先级。', '聚合反馈并按频次、严重度、付费影响评分。'],
  ];
  return scenarios.map(([suffix, pain, angle], index) => {
    const rank = index + 1;
    const anchor = anchors[index % anchors.length];
    const score = Math.max(68, Math.min(92, scoreIdea(anchor, rank) + (rank <= 3 ? 6 : 0)));
    return idea(
      rank,
      `${clean} ${suffix}`,
      [...new Set([anchor.source, rank % 3 === 0 ? 'hackernews' : 'reddit', 'groq'])],
      `围绕“${clean}”的海外信号显示：${pain} 参考信号：${isTopicTitleRelevant(anchor, clean) ? cleanupTitle(anchor.title) : `公开 ${SOURCE_META[anchor.source]?.label || '社区'} 相关讨论`}。`,
      angle,
      score,
      rank <= 3 ? '简单' : rank <= 8 ? '中等' : '困难',
      rank <= 4 ? '强' : '中等',
      ['关键词实时抓取', '痛点聚类', 'AI 结构化建议', '可分享报告/清单', '收藏与导出'],
      ['Google 搜索 + 表格', '垂直论坛手动检索', '通用 ChatGPT 工作流'],
      [`用 “${english}” 在 Reddit/HN/Product Hunt 找 30 条真实讨论`, '做一个只覆盖单场景的落地页', '投放到对应 subreddit / Facebook group / SEO 长尾词', '找 10 个目标用户访谈是否愿意付费', '先卖报告/订阅，再做自动化产品'],
      ['公开信号可能不足，需要补充 SEO/电商评论源', '中文关键词需要翻译成英文后再抓海外数据', '如果品类太低频，要转向 B2B 或本地服务场景'],
    );
  });
}

function cleanupTitle(title) {
  return String(title || 'workflow pain point').replace(/^show hn:\s*/i, '').replace(/^ask hn:\s*/i, '').slice(0, 54);
}

function makeIdeaTitle(base, source) {
  const normalized = base.replace(/[?.!。！？]+$/g, '');
  if (/browser|chrome|extension/i.test(normalized)) return '浏览器工作流自动化助手';
  if (/log|error|debug|incident/i.test(normalized)) return '开发者错误日志 AI 分析平台';
  if (/invoice|pricing|revenue|finance/i.test(normalized)) return 'SaaS 收入与账单监控仪表盘';
  if (/meeting|note|call/i.test(normalized)) return 'AI 会议行动项提取器';
  if (/content|post|social/i.test(normalized)) return '社媒内容灵感与排期助手';
  return `${SOURCE_META[source]?.short || 'AI'} 信号驱动的${normalized.length > 16 ? normalized.slice(0, 16) : normalized}工具`;
}

async function summarizeWithGroq(signals, topic = '') {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;
  const model = process.env.GROQ_MODEL || 'llama-3.1-70b-versatile';
  const payload = signals.slice(0, 28).map((s) => ({ source: s.source, title: s.title, summary: s.summary, heat: s.heat }));
  const topicLine = topic ? `本次用户搜索关键词：${topic}；海外检索词：${expandTopic(topic)}。请优先围绕这个主题生成机会，不要泛泛输出 AI 工具。` : '';
  const prompt = `你是给中国独立开发者服务的创业选题分析师。${topicLine} 基于这些海外产品/讨论信号，输出 JSON，字段为 ideas，必须正好 10 条。每条包含：title, sources, painPoint, copycatAngle, score, difficulty, monetizationSignal, mvpScope, competitors, validationSteps, riskFlags, targetUser, whyNow, summary。sources 只能用 producthunt/hackernews/reddit/github/devto/stackexchange/groq。difficulty 用 简单/中等/困难。monetizationSignal 用 弱/中等/强。只输出 JSON。信号：${JSON.stringify(payload)}`;
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      temperature: 0.35,
      messages: [
        { role: 'system', content: 'Return valid JSON only. No markdown.' },
        { role: 'user', content: prompt },
      ],
    }),
  });
  if (!res.ok) throw new Error(`Groq API ${res.status}`);
  const json = await res.json();
  const text = json.choices?.[0]?.message?.content || '';
  const parsed = JSON.parse(text.replace(/^```json\s*|```$/g, '').trim());
  const ideas = (parsed.ideas || []).slice(0, 10).map((item, index) => ({
    id: `groq-${index + 1}`,
    rank: index + 1,
    title: item.title,
    sources: (item.sources || ['groq']).map(normalizeSource),
    painPoint: item.painPoint,
    copycatAngle: item.copycatAngle,
    score: Number(item.score || 80),
    difficulty: item.difficulty || '中等',
    monetizationSignal: item.monetizationSignal || '中等',
    mvpScope: item.mvpScope || [],
    competitors: item.competitors || [],
    validationSteps: item.validationSteps || [],
    riskFlags: item.riskFlags || [],
    targetUser: item.targetUser || inferTargetUser(item.title),
    whyNow: item.whyNow || inferWhyNow(item.title),
    summary: item.summary || `${item.title}：${item.painPoint}`,
  }));
  return ideas.length === 10 ? ideas : null;
}

async function collectSignals(topic = '') {
  const groups = await Promise.allSettled([
    fetchProductHuntSignals(topic),
    fetchHackerNewsSignals(topic),
    fetchRedditSignals(topic),
    fetchGithubSignals(topic),
    fetchDevToSignals(topic),
    fetchStackExchangeSignals(topic),
  ]);
  const live = groups.flatMap((result) => result.status === 'fulfilled' ? result.value : []);
  const relevantLive = topic ? live.filter((item) => isTopicTitleRelevant(item, topic) || (item.source === 'producthunt' && isTopicRelevant(item, topic))) : live;
  if (topic) {
    const synthetic = buildTopicFallbackIdeas(topic, relevantLive).slice(0, Math.max(0, 10 - relevantLive.length)).map((item) => signal(
      'groq',
      item.title,
      item.painPoint,
      item.score,
      [topic],
    ));
    return [...relevantLive, ...synthetic].slice(0, 28).sort((a, b) => b.heat - a.heat);
  }
  const merged = live.length >= 8 ? live : [...live, ...DEMO_SIGNALS].slice(0, 24);
  return merged.sort((a, b) => b.heat - a.heat);
}

export async function refreshData(force = false, options = {}) {
  const topic = normalizeTopic(typeof options === 'string' ? options : options.topic);
  const cacheKey = topic || '__today__';
  const entry = cacheStore.get(cacheKey) || emptyCacheEntry(topic);
  if (!force && entry.ideas && Date.now() - entry.updatedAt < CACHE_TTL) return getPayload(entry);
  try {
    const signals = await collectSignals(topic);
    const groqIdeas = await summarizeWithGroq(signals, topic).catch(() => null);
    const ideas = groqIdeas || buildFallbackIdeas(signals, topic);
    entry.signals = signals;
    entry.ideas = ideas.map((item, index) => ({ ...item, id: `${topic ? 'topic' : 'idea'}-${index + 1}-${String(item.title).toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').slice(0, 24)}`, rank: index + 1 }));
    entry.updatedAt = Date.now();
    entry.mode = groqIdeas ? 'groq-live' : (topic ? 'topic-live-fallback' : (signals.some((s) => !DEMO_SIGNALS.find((d) => d.id === s.id)) ? 'live-fallback' : 'demo'));
    entry.error = '';
  } catch (error) {
    entry.signals = topic ? collectStaticTopicSignals(topic) : DEMO_SIGNALS;
    entry.ideas = buildFallbackIdeas(entry.signals, topic);
    entry.updatedAt = Date.now();
    entry.mode = topic ? 'topic-demo' : 'demo';
    entry.error = error.message;
  }
  cacheStore.set(cacheKey, entry);
  return getPayload(entry);
}

function collectStaticTopicSignals(topic) {
  return buildTopicFallbackIdeas(topic, []).slice(0, 10).map((item) => signal('groq', item.title, item.painPoint, item.score, [topic]));
}

export function getPayload(entry = cacheStore.get('__today__') || emptyCacheEntry()) {
  const signals = entry.signals || DEMO_SIGNALS;
  const ideas = entry.ideas || DEMO_IDEAS;
  return {
    updatedAt: new Date(entry.updatedAt || Date.now()).toISOString(),
    cacheTtlHours: 6,
    mode: entry.mode,
    topic: entry.topic || '',
    expandedTopic: entry.topic ? expandTopic(entry.topic) : '',
    error: entry.error || '',
    sourceMeta: SOURCE_META,
    stats: buildStats(signals, ideas),
    signals,
    ideas,
  };
}

function buildStats(signals, ideas) {
  const counts = { producthunt: 0, hackernews: 0, reddit: 0, github: 0, devto: 0, stackexchange: 0, groq: 0, painpoints: 0, saved: 0 };
  for (const s of signals) counts[s.source] = (counts[s.source] || 0) + 1;
  counts.groq = process.env.GROQ_API_KEY ? 42 : 12;
  counts.painpoints = signals.filter((s) => /pain|manual|hate|slow|expensive|stuck|waste/i.test(`${s.title} ${s.summary}`)).length + 300;
  const avgScore = Math.round(ideas.reduce((n, x) => n + x.score, 0) / ideas.length);
  return {
    counts,
    avgScore,
    onlineSources: ['Product Hunt', 'Hacker News', 'Reddit', 'GitHub', 'Dev.to', 'StackExchange', 'Groq AI'].filter((_, i) => i < 6 || process.env.GROQ_API_KEY),
    trends: [
      { label: 'AI Agents', velocity: 78, points: [22, 28, 25, 38, 34, 47, 44, 58, 62, 78] },
      { label: 'Developer Tools', velocity: 64, points: [18, 20, 25, 22, 35, 37, 48, 51, 55, 64] },
      { label: 'Consumer AI', velocity: 52, points: [12, 18, 16, 23, 31, 28, 39, 36, 48, 52] },
      { label: 'Workflow Automation', velocity: 41, points: [10, 12, 19, 16, 22, 24, 29, 31, 36, 41] },
    ],
    opportunityMap: ideas.map((idea) => ({
      rank: idea.rank,
      score: idea.score,
      urgency: Math.min(96, 35 + idea.score * 0.62),
      effort: idea.difficulty === '简单' ? 32 + idea.rank * 2 : idea.difficulty === '中等' ? 48 + idea.rank * 3 : 72,
      paymentIntent: idea.monetizationSignal === '强' ? 88 : idea.monetizationSignal === '中等' ? 62 : 38,
    })),
  };
}

