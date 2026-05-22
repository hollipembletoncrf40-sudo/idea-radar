# Idea Radar 创业选题雷达

给独立开发者用的海外创业选题雷达：聚合 Product Hunt、Hacker News、Reddit、GitHub、Dev.to、StackExchange 等信号，并生成“今天值得抄的 10 个产品灵感”。

## 已接入的数据源

| 来源 | 用途 | Key |
|---|---|---|
| Hacker News / Algolia | Show HN、Ask HN、热门技术讨论 | 不需要 |
| Reddit JSON | SaaS、IndieHackers、创业、垂直关键词讨论 | 不需要 |
| GitHub Search API | 开源项目热度、开发者正在做什么 | 不需要，OAuth 可提高限额 |
| Dev.to API | 开发者文章、教程、社区需求 | 不需要 |
| StackExchange API | 开发问题、工具痛点、工作流问题 | 不需要 |
| Product Hunt API | 新产品和热门产品 | 需要 `PRODUCTHUNT_TOKEN` |
| Groq | AI 总结与结构化机会 | 可选 `GROQ_API_KEY` |

> 说明：`public-apis/public-apis` 是免费 API 目录，不是统一接口。本项目已接入其中适合创业信号的免 Key API；需要 token 的源保持可选，不影响页面运行。

## 功能

- 今日 10 个产品灵感排行榜。
- 输入关键词实时抓取海外信号，例如：`马桶`、`invoice`、`chrome extension`。
- 中文关键词会自动扩展英文检索词。
- 来源筛选、搜索、排序、保存灵感。
- 右侧 AI 深挖：MVP、竞品、验证步骤、风险。
- 生成落地页大纲。
- Vercel Serverless API：`/api/ideas`、`/api/signals`、`/api/refresh`。

## 本地启动

```bash
npm install
npm run dev
```

打开：

```text
http://localhost:5173
```

## API 示例

```bash
curl 'http://localhost:5173/api/ideas?q=马桶'
curl 'http://localhost:5173/api/refresh?q=invoice'
```

## 可选环境变量

```bash
GROQ_API_KEY=xxx
PRODUCTHUNT_TOKEN=xxx
```

无 Key 时也能使用，会走免费 API + fallback 结构化生成。
