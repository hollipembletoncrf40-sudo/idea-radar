import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BookOpen, Brain, Clock, Compass, ExternalLink, Flame, Layers, Loader2, Network, Search, Settings, Sparkles, Star, Target } from 'lucide-react';
import './styles.css';

const categories = [
  { id: 'all', label: '全部 AI', count: 'Live', icon: Compass },
  { id: 'llm', label: 'LLM 大模型', count: 'cs.CL', icon: Brain },
  { id: 'agent', label: 'Agent 智能体', count: 'cs.AI', icon: Sparkles },
  { id: 'multimodal', label: 'Multimodal 多模态', count: 'cs.CV', icon: Layers },
  { id: 'robotics', label: 'Robotics 机器人', count: 'cs.RO', icon: Target },
  { id: 'security', label: 'Security 安全', count: 'cs.CR', icon: Settings },
  { id: 'infra', label: 'AI Infra 基础设施', count: 'cs.LG', icon: Network },
];
const interestPresets = ['LLM', 'Agent', 'Reasoning', 'RAG', 'Multimodal', 'AI Safety', 'Robotics', 'Inference', 'Benchmark', 'Video generation'];
const tagNames = { llm: 'LLM', agent: 'Agent', multimodal: '多模态', robotics: '机器人', security: '安全', infra: '基础设施' };

function useLocalState(key, initial) {
  const [value, setValue] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) ?? initial; } catch { return initial; }
  });
  useEffect(() => { localStorage.setItem(key, JSON.stringify(value)); }, [key, value]);
  return [value, setValue];
}
function cnDate(date) {
  if (!date) return '';
  return new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(date));
}
function splitSentences(text) {
  return String(text || '').replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/).filter(Boolean);
}
function buildExpansion(paper) {
  const tags = paper.tags || [];
  const base = ['相关 Benchmark', '训练数据与评测集', '开源代码/复现实验', '产业落地场景'];
  if (tags.includes('agent')) return ['ReAct', 'Toolformer', 'Reflexion', 'Memory Agents', ...base];
  if (tags.includes('multimodal')) return ['CLIP', 'VLM', 'Diffusion Transformer', 'Video Understanding', ...base];
  if (tags.includes('security')) return ['Jailbreak', 'Adversarial Attack', 'Model Alignment', 'Red Teaming', ...base];
  if (tags.includes('infra')) return ['Quantization', 'Distillation', 'KV Cache', 'Speculative Decoding', ...base];
  return ['Transformer', 'Instruction Tuning', 'Chain-of-Thought', 'RAG', ...base];
}
function explainPaper(paper) {
  if (!paper) return null;
  const text = `${paper.title}. ${paper.summary}`.toLowerCase();
  const first = splitSentences(paper.summary).slice(0, 2).join(' ');
  const has = (words) => words.some((w) => text.includes(w));
  let problem = '它试图解决 AI 系统从“能回答”走向“能稳定完成任务”的问题。';
  let principle = '核心思路是把输入信息经过模型表示、推理或训练流程处理，再用实验指标验证是否比旧方法更稳定、更准确或更高效。';
  let architecture = ['输入/数据', '模型或方法', '训练/推理流程', '评测指标', '结论与局限'];
  let metaphor = '你可以把它理解成一台新机器：作者不是只说机器更好，而是解释它换了哪个零件、怎么运转、在哪些场景下跑赢旧机器。';
  if (has(['agent', 'tool', 'planning', 'autonomous'])) {
    problem = '它关注的是：AI 不只是回答问题，而是能否规划步骤、调用工具、根据反馈持续完成任务。';
    principle = '实现原理通常是“任务目标 → 计划拆解 → 工具/环境交互 → 观察反馈 → 重新决策”的闭环。重点看它如何减少错误累积和无效行动。';
    architecture = ['用户目标', '规划器', '工具调用', '环境反馈', '记忆/反思模块', '结果验证'];
    metaphor = '像给一个实习生配了任务清单、工具箱和复盘机制，不只看他说得好不好，还看他能不能真的把活干完。';
  } else if (has(['vision-language', 'multimodal', 'image', 'video', 'audio', 'visual'])) {
    problem = '它关注的是：模型能不能把文字、图像、视频或声音放在同一个语义空间里理解。';
    principle = '实现原理通常是把不同模态编码成可比较的向量，再通过对齐训练、交叉注意力或统一生成模型完成理解与生成。';
    architecture = ['图像/视频/音频输入', '模态编码器', '跨模态对齐', '语言模型/生成器', '下游任务评测'];
    metaphor = '像给 AI 装上眼睛和耳朵，再教它把看到、听到的东西翻译成人能理解的语言。';
  } else if (has(['efficient', 'inference', 'serving', 'compression', 'distillation', 'quantization'])) {
    problem = '它关注的是：如何让 AI 模型更便宜、更快、更容易部署，而不是只追求更大参数。';
    principle = '实现原理通常是压缩模型、优化推理路径、减少计算冗余，或者用小模型学习大模型能力。';
    architecture = ['原始模型', '压缩/调度策略', '推理加速', '成本/延迟评测', '质量损失分析'];
    metaphor = '像把一辆很耗油的跑车改造成能日常通勤的车：速度要保留，成本要降下来。';
  } else if (has(['safety', 'jailbreak', 'adversarial', 'privacy', 'attack', 'security'])) {
    problem = '它关注的是：AI 系统在攻击、诱导、隐私泄露或不安全输出下是否可靠。';
    principle = '实现原理通常是设计攻击/防御评测，找出模型脆弱点，再用训练、过滤、验证或约束机制降低风险。';
    architecture = ['威胁模型', '攻击/测试样本', '模型响应', '防御策略', '安全评估'];
    metaphor = '像给 AI 做压力测试：不是看正常情况下多聪明，而是看被诱导、欺骗、攻击时会不会失控。';
  }
  return { oneLine: `这篇论文大概率在讲：${first || paper.title}`, problem, principle, architecture, metaphor, reading: ['先看 Abstract：只抓“解决什么问题”和“比谁更好”。', '再看 Method 图：把模块按输入、处理、输出画出来。', '然后看 Experiments：确认它在哪些任务上真的有效。', '最后看 Limitation：判断它适不适合写成自媒体选题。'], questions: ['它解决的是新问题，还是旧问题的新包装？', '方法真正创新点在哪个模块？', '它的实验场景离真实产品有多远？', '普通读者最容易听懂的类比是什么？'], expansion: buildExpansion(paper) };
}

function App() {
  const [category, setCategory] = useLocalState('apr.category', 'all');
  const [interests, setInterests] = useLocalState('apr.interests', ['LLM', 'Agent', 'Reasoning']);
  const [onlyMine, setOnlyMine] = useLocalState('apr.onlyMine', false);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [papers, setPapers] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('live');
  const [sourceStatus, setSourceStatus] = useState([]);
  const [signals, setSignals] = useState([]);

  useEffect(() => { const timer = setTimeout(() => setSearch(searchInput.trim()), 450); return () => clearTimeout(timer); }, [searchInput]);
  const query = useMemo(() => ({ category, interests: onlyMine ? interests.join(',') : '', search }), [category, interests, onlyMine, search]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError('');
    const params = new URLSearchParams({ category: query.category, interests: query.interests, search: query.search, max: '60' });
    fetch(`/api/papers?${params}`, { signal: controller.signal })
      .then(async (r) => { const data = await r.json(); if (!r.ok) throw new Error(data.error || '加载失败'); return data; })
      .then((data) => { setMode(data.mode || 'live'); setSourceStatus(data.sourceStatus || []); setSignals(data.signals || []); setPapers(data.entries || []); setSelectedId((old) => old && data.entries?.some((p) => p.arxivId === old) ? old : data.entries?.[0]?.arxivId); })
      .catch((e) => { if (e.name !== 'AbortError') setError(e.message || '加载失败'); })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [query]);

  const selected = papers.find((p) => p.arxivId === selectedId) || papers[0];
  const explanation = explainPaper(selected);
  const trends = useMemo(() => {
    const map = new Map();
    papers.forEach((p) => p.tags.forEach((t) => map.set(t, (map.get(t) || 0) + p.hotScore / 100)));
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [papers]);
  const recommended = useMemo(() => papers.filter((p) => p.arxivId !== selected?.arxivId && (p.tags.some((t) => interests.join(' ').toLowerCase().includes(t)) || p.hotScore > 85)).slice(0, 4), [papers, interests, selected]);
  function toggleInterest(item) { setInterests((list) => list.includes(item) ? list.filter((x) => x !== item) : [...list, item].slice(0, 8)); }

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Brain size={24}/></div><div><h1>AI Paper Radar</h1><p>为科技自媒体读懂 AI 前沿</p></div></div>
      <nav className="nav-list">{categories.map((item) => { const Icon = item.icon; return <button key={item.id} className={`nav-item ${category === item.id ? 'active' : ''}`} onClick={() => setCategory(item.id)}><Icon size={18}/><span>{item.label}</span><em>{item.count}</em></button>; })}</nav>
      <div className="daily-map"><p>每日一图</p><h3>论文阅读路线</h3><div className="mini-chart"><span/><span/><span/><span/><span/><span/></div><button onClick={() => setOnlyMine(true)}>按我的兴趣推荐</button></div>
    </aside>
    <main className="main">
      <header className="topbar"><form className="search" onSubmit={(e) => e.preventDefault()}><Search size={18}/><input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="搜索论文标题、关键词、作者或 arXiv ID" /></form><button className={`mine ${onlyMine ? 'active' : ''}`} onClick={() => setOnlyMine(!onlyMine)}><Star size={17}/>我的兴趣</button></header>
      <section className="interest-row">{interestPresets.map((item) => <button key={item} className={interests.includes(item) ? 'picked' : ''} onClick={() => toggleInterest(item)}>{item}</button>)}</section>
      <div className="content-grid">
        <section className="paper-list panel"><div className="panel-head"><div><h2>最新热门论文</h2><p>{loading ? '正在同步 public-apis 免费数据源' : `已获取 ${papers.length} 篇，${mode === 'demo' ? '当前为备用演示数据' : 'arXiv + OpenAlex + Crossref 多源排序'}`}</p></div>{loading && <Loader2 className="spin"/>}</div>{error && <div className="error">{error}</div>}{papers.map((paper) => <PaperCard key={paper.arxivId} paper={paper} selected={paper.arxivId === selected?.arxivId} onClick={() => setSelectedId(paper.arxivId)} />)}</section>
        <section className="detail panel">{selected && explanation ? <PaperDetail paper={selected} explanation={explanation}/> : <div className="empty">暂无论文</div>}</section>
        <aside className="right-rail"><ApiPanel sources={sourceStatus}/><SignalPanel signals={signals}/><div className="panel trend"><h3>今日趋势</h3>{trends.map(([key, score], idx) => <div className="trend-row" key={key}><b>{idx + 1}</b><span>{tagNames[key]}</span><em>热度 {(score * 10).toFixed(1)}</em><i/></div>)}</div><div className="panel recommend"><h3>为你推荐</h3>{recommended.map((p) => <button key={p.arxivId} onClick={() => setSelectedId(p.arxivId)}><strong>{p.title}</strong><span><Flame size={14}/>{p.hotScore} ｜ {cnDate(p.published)}</span></button>)}</div></aside>
        <FooterSummary papers={papers} sources={sourceStatus} signals={signals}/>
      </div>
    </main>
  </div>;
}

function FooterSummary({ papers = [], sources = [], signals = [] }) {
  const liveSources = sources.filter((s) => s.ok).length;
  const citations = papers.reduce((sum, paper) => sum + Number(paper.citationCount || 0), 0);
  return <section className="app-footer">
    <div><h3>到底了，但信息流没有断。</h3><p>这里汇总当前筛选下的论文、免费 API 和外部代码/社区信号，方便你判断今天哪些方向值得继续深挖。</p></div>
    <div className="footer-stat"><b>{papers.length}</b><span>候选论文</span></div>
    <div className="footer-stat"><b>{liveSources}</b><span>可用免费 API</span></div>
    <div className="footer-stat"><b>{signals.length}</b><span>代码/社区信号 · 引用 {citations}</span></div>
  </section>;
}

function PaperCard({ paper, selected, onClick }) { return <button className={`paper-card ${selected ? 'selected' : ''}`} onClick={onClick}><div><h3>{paper.title}</h3><p>{paper.sourceLabel || 'API'} ｜ {paper.arxivId} ｜ {cnDate(paper.published)}{paper.citationCount ? ` ｜ ${paper.citationCount} citations` : ''}</p><div className="tags">{paper.tags.slice(0, 3).map((t) => <span key={t}>{tagNames[t] || t}</span>)}</div></div><aside><b><Flame size={14}/>{paper.hotScore}</b><span>{paper.difficulty}/5<br/>难度</span></aside></button>; }
function ApiPanel({ sources = [] }) { return <div className="panel api-panel"><h3>免费 API 接入</h3>{sources.map((s) => <div className="api-row" key={s.id}><b className={s.ok ? 'ok' : 'bad'}>{s.ok ? '●' : '×'}</b><span>{s.label}</span><em>{s.count}</em><small>{s.auth}</small></div>)}</div>; }
function SignalPanel({ signals = [] }) { return <div className="panel signal-panel"><h3>代码/社区信号</h3>{signals.slice(0, 6).map((s) => <a key={s.id} href={s.url} target="_blank" rel="noreferrer"><strong>{s.title}</strong><span>{s.source} · {s.meta}</span></a>)}</div>; }
function Metric({ icon, label, value }) { return <div className="metric">{React.cloneElement(icon, { size: 18 })}<strong>{value}</strong><span>{label}</span></div>; }
function PaperDetail({ paper, explanation }) { return <><div className="paper-title"><div className="tags">{paper.tags.slice(0, 3).map((t) => <span key={t}>{tagNames[t] || t}</span>)}</div><h2>{paper.title}</h2><p>{paper.sourceLabel || 'API'} ｜ {paper.arxivId} ｜ {cnDate(paper.published)} ｜ 作者：{paper.authors.slice(0, 3).join(', ') || 'Unknown'}{paper.venue ? ` ｜ ${paper.venue}` : ''}</p></div><div className="metrics"><Metric icon={<Flame/>} label="热度指数" value={paper.hotScore}/><Metric icon={<BookOpen/>} label="阅读难度" value={`${paper.difficulty}/5`}/><Metric icon={<Network/>} label="引用数" value={paper.citationCount || 0}/><a href={paper.pdf || paper.url} target="_blank" rel="noreferrer"><ExternalLink size={18}/>PDF/来源</a><a href={paper.url} target="_blank" rel="noreferrer"><ExternalLink size={18}/>{paper.sourceLabel || 'Source'}</a></div><Tabs explanation={explanation} paper={paper}/></>; }
function Tabs({ explanation, paper }) { const [tab, setTab] = useState('overview'); const tabs = [['overview', '概览'], ['method', '实现原理'], ['read', '阅读框架'], ['expand', '知识扩展']]; return <div className="tabs"><div className="tab-head">{tabs.map(([id, label]) => <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>{label}</button>)}</div>{tab === 'overview' && <div className="tab-body"><Block title="一、用大白话总结" text={explanation.oneLine}/><Block title="二、它解决什么问题" text={explanation.problem}/><Block title="三、普通人类比" text={explanation.metaphor}/></div>}{tab === 'method' && <div className="tab-body"><Block title="核心实现原理" text={explanation.principle}/><h4>论文架构拆解</h4><div className="flow">{explanation.architecture.map((x, i) => <React.Fragment key={x}><span>{x}</span>{i < explanation.architecture.length - 1 && <i>→</i>}</React.Fragment>)}</div><Block title="原始摘要" text={paper.summary}/></div>}{tab === 'read' && <div className="tab-body"><h4>阅读顺序</h4><div className="steps">{explanation.reading.map((x, i) => <div key={x}><b>{i + 1}</b><span>{x}</span></div>)}</div><h4>自媒体选题追问</h4><ul>{explanation.questions.map((q) => <li key={q}>{q}</li>)}</ul></div>}{tab === 'expand' && <div className="tab-body"><h4>知识扩展图谱</h4><div className="knowledge"><strong>{paper.title.split(':')[0].slice(0, 38)}</strong>{explanation.expansion.map((x) => <span key={x}>{x}</span>)}</div></div>}</div>; }
function Block({ title, text }) { return <article className="block"><h4>{title}</h4><p>{text}</p></article>; }

createRoot(document.getElementById('root')).render(<App />);
