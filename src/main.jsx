import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity, AlertTriangle, ArrowDownToLine, Bookmark, Bot, CalendarDays, Check,
  ChevronDown, CircleDot, Cpu, Database, ExternalLink, Filter, Gauge, Globe2,
  Layers3, Loader2, Radar, RefreshCw, Search, ShieldAlert, Sparkles, Terminal,
  Zap,
} from 'lucide-react';
import './styles.css';

const SOURCE_META = {
  producthunt: { label: 'Product Hunt', short: 'PH', color: '#ff5a1f' },
  hackernews: { label: 'Hacker News', short: 'HN', color: '#ff8a00' },
  reddit: { label: 'Reddit', short: 'RD', color: '#ff4500' },
  github: { label: 'GitHub', short: 'GH', color: '#7c3aed' },
  devto: { label: 'Dev.to', short: 'DV', color: '#06b6d4' },
  stackexchange: { label: 'StackExchange', short: 'SE', color: '#f59e0b' },
  groq: { label: 'Groq AI', short: 'GQ', color: '#31d0aa' },
};

const sourceFilters = [
  { id: 'all', label: '全部信号', icon: Radar },
  { id: 'producthunt', label: 'Product Hunt', icon: Globe2 },
  { id: 'hackernews', label: 'Hacker News', icon: Terminal },
  { id: 'reddit', label: 'Reddit', icon: CircleDot },
  { id: 'github', label: 'GitHub', icon: Database },
  { id: 'devto', label: 'Dev.to', icon: Layers3 },
  { id: 'stackexchange', label: 'StackExchange', icon: Gauge },
  { id: 'groq', label: 'Groq AI', icon: Bot },
  { id: 'painpoints', label: 'Pain Points', icon: AlertTriangle },
  { id: 'saved', label: 'Saved Ideas', icon: Bookmark },
];

function useLocalState(key, initial) {
  const [value, setValue] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) ?? initial; } catch { return initial; }
  });
  useEffect(() => { localStorage.setItem(key, JSON.stringify(value)); }, [key, value]);
  return [value, setValue];
}

function timeLabel(date) {
  if (!date) return '--:--';
  return new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit' }).format(new Date(date));
}

function dateLabel(date = new Date()) {
  return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short' }).format(date);
}

function sourceBadges(sources = []) {
  return [...new Set(sources)].map((source, index) => {
    const meta = SOURCE_META[source] || SOURCE_META.groq;
    return <span className="source-badge" style={{ '--badge': meta.color }} key={`${source}-${index}`}>{meta.short}</span>;
  });
}

function Sparkline({ points = [], amber = false }) {
  const path = points.map((p, i) => {
    const x = (i / Math.max(1, points.length - 1)) * 100;
    const y = 42 - (p / 100) * 34;
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  return <svg className={`sparkline ${amber ? 'amber' : ''}`} viewBox="0 0 100 44" preserveAspectRatio="none"><path d={path}/></svg>;
}

function RadarChart({ stats }) {
  const values = [86, 91, 81, 62, 89, 56];
  const labels = ['市场潜力', '趋势热度', '变现潜力', '竞争强度', '需求强度', '落地难度'];
  const points = values.map((v, i) => {
    const angle = -Math.PI / 2 + i * (Math.PI * 2 / values.length);
    const r = (v / 100) * 78;
    return [100 + Math.cos(angle) * r, 100 + Math.sin(angle) * r];
  });
  return <div className="radar-card">
    <svg viewBox="0 0 200 200" className="radar-svg">
      {[30, 52, 74].map((r) => <polygon key={r} points={Array.from({ length: 6 }, (_, i) => {
        const a = -Math.PI / 2 + i * Math.PI * 2 / 6;
        return `${100 + Math.cos(a) * r},${100 + Math.sin(a) * r}`;
      }).join(' ')} />)}
      {Array.from({ length: 6 }, (_, i) => {
        const a = -Math.PI / 2 + i * Math.PI * 2 / 6;
        return <line key={i} x1="100" y1="100" x2={100 + Math.cos(a) * 82} y2={100 + Math.sin(a) * 82}/>;
      })}
      <polygon className="radar-fill" points={points.map(([x, y]) => `${x},${y}`).join(' ')} />
      {points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4"/>)}
    </svg>
    {labels.map((label, i) => <span key={label} className={`radar-label l${i}`}>{label} <b>{values[i] / 10}</b></span>)}
    <div className="scan-line" />
  </div>;
}

function App() {
  const [payload, setPayload] = useState(null);
  const [selectedId, setSelectedId] = useState(() => localStorage.getItem('idea.selected') || null);
  const [filter, setFilter] = useLocalState('idea.filter', 'all');
  const [saved, setSaved] = useLocalState('idea.saved', []);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('score');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [outline, setOutline] = useState(null);
  const requestSeq = useRef(0);

  useEffect(() => {
    const term = query.trim();
    if (term.length === 1) return;
    const timer = setTimeout(() => loadIdeas(false, term), term ? 650 : 0);
    return () => clearTimeout(timer);
  }, [query]);

  async function loadIdeas(force = false, term = query.trim()) {
    try {
      const seq = ++requestSeq.current;
      force || payload ? setRefreshing(true) : setLoading(true);
      setError('');
      const qs = term ? `?q=${encodeURIComponent(term)}` : '';
      const res = await fetch(`${force ? '/api/refresh' : '/api/ideas'}${qs}`, { method: force ? 'POST' : 'GET' });
      const data = await res.json();
      if (seq !== requestSeq.current) return;
      if (!res.ok) throw new Error(data.error || '加载失败');
      setPayload(data);
      setSelectedId((old) => old && data.ideas.some((x) => x.id === old) ? old : data.ideas[0]?.id);
    } catch (e) {
      setError(e.message || '加载失败');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  const ideas = payload?.ideas || [];
  const stats = payload?.stats || {};
  const signals = payload?.signals || [];
  const sourceCounts = stats.counts || {};

  const filteredIdeas = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = ideas.filter((idea) => {
      if (filter === 'saved') return saved.includes(idea.id);
      if (filter === 'painpoints') return /手动|痛|慢|成本|重复|信息|效率|manual|pain/i.test(`${idea.painPoint} ${idea.summary}`);
      if (filter !== 'all') return idea.sources.includes(filter);
      return true;
    });
    if (q && !payload?.topic) list = list.filter((idea) => `${idea.title} ${idea.painPoint} ${idea.copycatAngle} ${idea.competitors?.join(' ')}`.toLowerCase().includes(q));
    return [...list].sort((a, b) => sort === 'difficulty'
      ? difficultyWeight(a.difficulty) - difficultyWeight(b.difficulty)
      : sort === 'money'
        ? moneyWeight(b.monetizationSignal) - moneyWeight(a.monetizationSignal)
        : b.score - a.score);
  }, [ideas, filter, query, saved, sort, payload?.topic]);

  const selected = ideas.find((x) => x.id === selectedId) || filteredIdeas[0] || ideas[0];

  useEffect(() => {
    if (selected?.id) localStorage.setItem('idea.selected', selected.id);
  }, [selected?.id]);

  function toggleSave(idea) {
    setSaved((list) => list.includes(idea.id) ? list.filter((id) => id !== idea.id) : [...list, idea.id]);
  }

  function generateOutline(idea) {
    setOutline({
      title: `${idea.title} - 落地页大纲`,
      sections: [
        `Hero：一句话打中痛点 —— ${idea.painPoint}`,
        `Problem：展示现在的手动流程为什么低效`,
        `Solution：突出可抄角度 —— ${idea.copycatAngle}`,
        `How it works：输入 → AI 处理 → 可导出结果`,
        `Pricing：免费试用 + ${idea.monetizationSignal === '强' ? '$9-$19/月' : '$5-$12/月'} 订阅`,
      ],
    });
  }

  if (loading && !payload) return <div className="boot"><Radar className="boot-icon"/><b>Idea Radar booting...</b><span>正在同步海外创业信号</span></div>;

  return <div className="terminal-shell">
    <aside className="command-sidebar">
      <div className="brand-block">
        <div className="brand-radar"><Radar size={30}/><span /></div>
        <div><h1>Idea Radar</h1><p>创业选题雷达</p></div>
      </div>

      <section className="status-card">
        <div className="section-title">系统状态 <em>● LIVE</em></div>
        <div className="status-grid"><span>数据源</span><b>{stats.onlineSources?.length || 6}/7 在线</b><span>最后同步</span><b>{timeLabel(payload?.updatedAt)}</b><span>AI 模式</span><b>{payload?.mode || 'demo'}</b></div>
      </section>

      <nav className="source-nav">
        <div className="nav-title">命令面板</div>
        {sourceFilters.map((item) => {
          const Icon = item.icon;
          const count = item.id === 'all' ? ideas.length : item.id === 'saved' ? saved.length : sourceCounts[item.id] || 0;
          return <button key={item.id} className={filter === item.id ? 'active' : ''} onClick={() => setFilter(item.id)}>
            <Icon size={18}/><span>{item.label}</span><b>{count}</b><i style={{ '--level': `${Math.min(100, 25 + count / 3)}%` }} />
          </button>;
        })}
      </nav>

      <section className="event-stream">
        <div className="section-title">实时事件流 <em>● LIVE</em></div>
        {signals.slice(0, 7).map((item) => <div className="event-row" key={item.id}>
          <span className="source-badge" style={{ '--badge': SOURCE_META[item.source]?.color }}>{SOURCE_META[item.source]?.short}</span>
          <p>{item.title}</p><time>{Math.max(1, Math.round((Date.now() - new Date(item.capturedAt).getTime()) / 60000))}m</time>
        </div>)}
      </section>

      <div className="profile-card"><div className="avatar">🤓</div><div><b>Indie Hacker</b><span>年度计划 · 2026</span></div><ShieldAlert size={17}/></div>
    </aside>

    <main className="center-stage">
      <header className="top-command">
        <div className="today-chip"><b>TODAY</b><CalendarDays size={16}/><span>{dateLabel()}</span></div>
        <div className="clock-chip"><span>LOCAL</span>{new Date().toLocaleTimeString('zh-CN', { hour12: false })}</div>
        <label className="search-box"><Search size={18}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="输入关键词实时抓取，如：马桶 / invoice / chrome extension"/></label>
        <button className="ghost-btn" onClick={() => loadIdeas(true, query.trim())} disabled={refreshing}>{refreshing ? <Loader2 className="spin" size={17}/> : <RefreshCw size={17}/>}刷新同步</button>
        <button className="ghost-btn"><ArrowDownToLine size={17}/>导出<ChevronDown size={14}/></button>
        <div className="system-bars"><span>SYSTEM<br/><b>ONLINE</b></span><span>AI<br/><b>ACTIVE</b></span><span>DATA<br/><b>LIVE</b></span><i/></div>
      </header>

      {error && <div className="error-banner"><AlertTriangle size={16}/>{error}</div>}
      {payload?.topic && <div className="query-banner"><Search size={15}/> 实时搜索：<b>{payload.topic}</b><span>海外检索词：{payload.expandedTopic}</span><em>{payload.mode}</em></div>}

      <section className="overview-panel terminal-panel">
        <div className="panel-caption"><b>情报总览</b><span>/ INTELLIGENCE OVERVIEW</span></div>
        <RadarChart stats={stats}/>
        <div className="ingestion">
          <h3>数据摄取 <span>/ INGESTION 24H</span></h3>
          {['producthunt', 'hackernews', 'reddit', 'github', 'devto', 'stackexchange', 'groq'].map((source) => <div className="ingest-row" key={source}>
            <span className="source-badge" style={{ '--badge': SOURCE_META[source].color }}>{SOURCE_META[source].short}</span>
            <b>{SOURCE_META[source].label}</b>
            <i><em style={{ width: `${Math.min(100, 35 + (sourceCounts[source] || 20) / 2)}%` }}/></i>
            <strong>{sourceCounts[source] || (source === 'groq' ? 42 : 86)}</strong>
          </div>)}
        </div>
        <div className="velocity-grid">
          {(stats.trends || []).map((trend, i) => <div className="velocity-card" key={trend.label}>
            {i === 0 ? <Radar/> : i === 1 ? <Cpu/> : i === 2 ? <Sparkles/> : <Zap/>}
            <p>{trend.label}</p><b>↑ {trend.velocity}%</b><Sparkline points={trend.points} amber={i === 3}/>
          </div>)}
        </div>
        <div className="signal-ticker"><b>信号流</b><span>SIGNAL STREAM LIVE</span><marquee>{signals.slice(0, 8).map((s) => `${SOURCE_META[s.source]?.short} ${s.title}`).join('  ·  ')}</marquee></div>
      </section>

      <section className="ideas-panel terminal-panel">
        <div className="table-head"><div><h2>{payload?.topic ? `“${payload.topic}”相关产品灵感` : '今天值得抄的 10 个产品灵感'}</h2><span>显示 {filteredIdeas.length} / {ideas.length} 个机会 · {payload?.mode || 'demo'}</span></div><div className="table-actions"><label>排序：<select value={sort} onChange={(e) => setSort(e.target.value)}><option value="score">综合评分</option><option value="money">变现信号</option><option value="difficulty">落地难度</option></select></label><button><Filter size={16}/>筛选</button></div></div>
        <div className="idea-table">
          <div className="table-row table-header"><span>#</span><span>产品灵感</span><span>来源</span><span>核心痛点</span><span>可抄角度</span><span>综合评分</span><span>落地难度</span><span>变现信号</span></div>
          {filteredIdeas.map((idea) => <button className={`table-row ${selected?.id === idea.id ? 'selected' : ''}`} key={idea.id} onClick={() => { setSelectedId(idea.id); setOutline(null); }}>
            <span className="rank">{idea.rank}</span>
            <strong>{idea.title}</strong>
            <span className="source-cell">{sourceBadges(idea.sources)}</span>
            <span>{idea.painPoint}</span>
            <span>{idea.copycatAngle}</span>
            <b className="score">{idea.score}</b>
            <em className={idea.difficulty === '简单' ? 'easy' : 'medium'}>{idea.difficulty}</em>
            <i className={`signal ${idea.monetizationSignal === '强' ? 'strong' : ''}`}><span/><span/><span/><span/><span/></i>
          </button>)}
        </div>
      </section>

      <section className="map-panel terminal-panel">
        <div className="panel-caption"><b>今日机会地图</b><span>/ OPPORTUNITY MAP</span></div>
        <div className="opportunity-map">
          <div className="axis y">紧急度 / URGENCY</div><div className="axis x">落地难度 / BUILD EFFORT</div>
          {(stats.opportunityMap || []).map((point) => <button key={point.rank} style={{ left: `${point.effort}%`, bottom: `${point.urgency - 25}%`, '--intent': point.paymentIntent }} onClick={() => setSelectedId(ideas.find((x) => x.rank === point.rank)?.id)}>{point.rank}</button>)}
          <div className="legend"><span>变现信号</span><i/></div>
        </div>
      </section>
    </main>

    <aside className="inspector terminal-panel">
      {selected && <>
        <div className="inspector-head"><div><span className="big-rank">{selected.rank}</span><h2>{selected.title}</h2></div><button>×</button></div>
        <div className="score-line"><div>{sourceBadges(selected.sources)}<span className="more-chip">更多来源 12</span></div><strong>{selected.score}<small>/100</small></strong></div>
        <div className="tabs"><button className="active">AI 总结</button><button>用户画像</button><button>验证与落地</button><button>相关讨论</button></div>
        <section className="inspect-section"><h3>AI 总结</h3><p>{selected.summary}</p></section>
        <section className="inspect-section"><h3>目标用户</h3><p>{selected.targetUser}</p></section>
        <section className="inspect-section"><h3>MVP 范围</h3>{selected.mvpScope.map((item) => <p className="check" key={item}><Check size={15}/>{item}</p>)}</section>
        <section className="inspect-section"><h3>竞品参考</h3><div className="competitors">{selected.competitors.map((item) => <span key={item}>{item}</span>)}</div></section>
        <section className="inspect-section"><h3>验证步骤</h3><ol>{selected.validationSteps.map((item) => <li key={item}>{item}</li>)}</ol></section>
        <section className="inspect-section risk"><h3>风险提示</h3>{selected.riskFlags.map((item) => <p key={item}><AlertTriangle size={14}/>{item}</p>)}</section>
        {outline && <section className="inspect-section outline"><h3>{outline.title}</h3>{outline.sections.map((item) => <p key={item}>{item}</p>)}</section>}
        <div className="inspector-actions"><button onClick={() => toggleSave(selected)}><Bookmark size={18}/>{saved.includes(selected.id) ? '已保存' : '保存灵感'}</button><button className="primary" onClick={() => generateOutline(selected)}><Zap size={18}/>生成落地页大纲</button></div>
      </>}
    </aside>
  </div>;
}

function difficultyWeight(value) {
  return value === '简单' ? 1 : value === '中等' ? 2 : 3;
}

function moneyWeight(value) {
  return value === '强' ? 3 : value === '中等' ? 2 : 1;
}

createRoot(document.getElementById('root')).render(<App />);
