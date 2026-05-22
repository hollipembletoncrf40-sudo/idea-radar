# AI Paper Radar

面向科技自媒体的 AI 论文雷达：每天抓取 arXiv 最新 AI 论文，并把论文拆成普通人更容易吸收的阅读框架。

## 功能

- 最新热门论文：从 arXiv RSS 获取最新 AI 论文。
- 分类选择：LLM、Agent、多模态、机器人、安全、AI Infra。
- 兴趣推荐：按 LLM、Agent、RAG、Reasoning、AI Safety 等兴趣筛选。
- 论文拆解：大白话总结、实现原理、论文架构、阅读框架、知识扩展。
- 自媒体视角：每篇论文提供选题追问和可传播角度。
- Vercel 可部署：`/api/papers` 是 serverless API。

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
curl 'http://localhost:5173/api/papers?category=agent&interests=Agent&max=5'
```

## 部署

```bash
vercel --prod
```
