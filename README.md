# AI Paper Radar

面向科技自媒体的 AI 论文雷达：用 `public-apis/public-apis` 里可免费调用的数据源，聚合 AI 论文、引用元数据、代码项目和开发者讨论，把论文拆成普通人更容易吸收的阅读框架。

## 已接入的免费 API

| 来源 | 用途 | Key |
|---|---|---|
| arXiv API | 最新 AI 论文 | 不需要 |
| OpenAlex | 开放学术图谱、引用数、期刊/会议信息 | 不需要 |
| Crossref Metadata Search | DOI、期刊、引用元数据补充 | 不需要 |
| GitHub Search API | 相关开源项目与代码热度 | 不需要，OAuth 可提高限额 |
| Dev.to API | 开发者文章与社区讨论信号 | 不需要 |

> 说明：这些 API 来自 public-apis 目录或其同类无 Key 免费公开接口。若某个源临时限流，系统会自动降级到其它源，不影响页面可用。

## 功能

- 多源论文雷达：arXiv + OpenAlex + Crossref 聚合排序。
- 外部信号：GitHub 项目热度、Dev.to 开发者讨论。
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
curl 'http://localhost:5173/api/papers?category=agent&search=tool%20use&max=20'
```

返回中包含：

- `entries`：论文列表
- `sourceStatus`：每个免费 API 的可用状态和抓取数量
- `signals`：GitHub / Dev.to 外部信号
- `mode`：`multi-api` 或 `demo`

## 部署

```bash
vercel --prod
```
