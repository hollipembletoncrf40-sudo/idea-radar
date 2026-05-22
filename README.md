# Idea Radar 创业选题雷达

一个给独立开发者用的海外创业选题雷达：聚合 Product Hunt、Hacker News、Reddit 等信号，并用 Groq 生成“今天值得抄的 10 个产品灵感”。

## 功能

- 三栏数据终端 UI：来源监控、趋势雷达、机会榜单、AI 深挖面板
- API：`/api/ideas`、`/api/signals`、`/api/refresh`
- 支持 Groq：设置 `GROQ_API_KEY` 后会尝试用 Groq 结构化总结
- 无 API key 或外部抓取失败时自动降级到高质量 demo 数据
- 本地保存灵感到 `localStorage`
- 一键生成落地页大纲

## 本地运行

```bash
npm install
npm run dev
```

默认前端：`http://localhost:5173`  
默认后端：`http://localhost:8788`

可选 `.env`：

```bash
GROQ_API_KEY=your_key
PRODUCTHUNT_TOKEN=your_token
```

## 部署

项目已兼容 Vercel：静态前端由 Vite 构建，API 由 `/api/*.js` serverless functions 提供。
