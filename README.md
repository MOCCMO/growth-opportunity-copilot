# 大学生成长机会推荐与能力路径规划系统 / Growth Opportunity Copilot

Growth Opportunity Copilot 是一个面向大学生的成长机会推荐与能力路径规划系统。它的核心目标是：把分散机会转化为可执行成长路径。

系统把实习、竞赛、项目、学习资源、开源任务、科研助理和社会实践等机会统一纳入推荐链路，并结合学生目标、可用时间、地点偏好、历史行动和能力证据，生成可解释的机会推荐、行动计划和作品集成果路径。

## 项目定位

当前项目从原有的校园活动发现平台升级为“大学生成长机会推荐与能力路径规划系统”。第一阶段 MVP 不重写后端实体、数据库表名和 API 路径，而是在现有闭环上完成产品定位统一：

```text
成长机会发现
-> AI 推荐与能力路径解释
-> 行动计划生成
-> 日程执行
-> 作品集与能力证据沉淀
-> 用户画像刷新
-> 下一轮推荐优化
```

项目面向的核心用户是大学生，尤其是正在寻找实习、竞赛、项目、学习资源、开源任务、科研机会或社会实践机会，并希望把这些机会转化为明确成长路径和可展示成果的学生。

## 核心痛点

- 机会分散：实习、竞赛、课程、项目、开源和科研信息分布在不同平台，学生难以统一比较。
- 匹配困难：同一个机会对不同学生的价值不同，仅靠标题和分类很难判断是否适合当前阶段。
- 行动断层：学生知道“应该参加”，但缺少可执行的时间安排、准备步骤和复盘机制。
- 成果沉淀弱：完成活动后，经历往往没有转化为作品集材料、能力证据或下一轮推荐画像。
- AI 推荐难复盘：推荐理由如果无法追踪候选集、检索过程和模型输出，就难以定位 Badcase。

## 核心功能

- 成长机会发现：学生可以检索、筛选、关注和加入数据库中的真实机会。
- AI 个性化推荐：基于用户需求、画像、上下文和候选机会生成推荐解释。
- 能力路径规划：围绕目标生成可执行行动计划，并检查日程冲突和计划质量。
- 日程与执行管理：把 AI 计划导入日程，支持后续执行和复盘。
- 作品集与能力证据：完成记录、成长标签和能力评分共同沉淀学生成长证据。
- 成长教练：通过 Coach 对话和成长日志维护长期记忆与复盘上下文。
- Agent Trace：记录推荐和规划过程中的 Run、Step、Artifact，便于调试。
- Badcase 归因：接收用户反馈，并结合 Trace 对推荐失败原因进行归类。
- 异步工程闭环：使用 RabbitMQ 和 Outbox Pattern 保障索引、画像、成长标签等派生数据最终一致。

## 技术架构

```text
frontend/  Vue 3 + Vite + TypeScript
backend/   Java 21 + Spring Boot + Spring Data JPA + Flyway
docs/      项目理解、MVP 改造计划和工程文档
```

核心依赖：

- 前端：Vue 3、Vite、TypeScript、Pinia、Vue Router、Lucide Icons
- 后端：Java 21、Spring Boot、Spring Data JPA、Maven、Flyway
- 数据库：MySQL
- 缓存：Redis
- 消息队列：RabbitMQ
- 检索：OpenSearch、BM25、Embedding 向量召回、混合召回评测
- AI：Qwen / OpenAI-compatible API、Embedding API、RAG、Agent Workflow、Critic、规则 fallback

当前后端仍保留 `events` 领域实体和 `/api/events` 等兼容接口。在第一阶段 MVP 中，README 和前端展示层会把它们统一解释为“成长机会”，不做破坏性重命名。

## AI 推荐链路

成长机会推荐入口目前复用现有接口：

```text
前端学生端机会发现页
-> POST /api/ai/event-recommendations
-> AiController.recommendEvents()
-> AiService.recommendEvents()
```

一次推荐的核心流程：

1. 读取用户画像：整合完成记录、挑战、Coach 日志和画像 Snapshot。
2. 获取工具上下文：解析当前时间、浏览器时区和地点文本。
3. Query Rewrite：将自然语言需求改写为检索意图，并判断是否继承上一轮对话上下文。
4. 混合召回：通过 OpenSearch BM25、Embedding 向量召回、MySQL fallback 和本地打分获取候选机会。
5. 候选排序：融合关键词、语义、画像、元数据和召回来源等信号。
6. LLM 推荐解释：模型只能在候选机会内选择，后端再次校验 `eventId` 是否来自候选集合。
7. Critic 审核：过滤证据不足、牵强或低相关的推荐。
8. 规则 fallback：模型不可用或结果为空时，使用本地规则生成可用推荐。
9. Response Build：返回推荐理由、匹配证据、用户画像摘要和工具上下文，并保存 Trace Artifact。

行动计划入口目前复用：

```text
POST /api/ai/action-plans
-> AiService.recommendPlans()
```

计划链路包含 Goal Analysis、候选机会召回、日程读取、Planner、Schedule Checker、Critic 和 fallback，最终可以通过 `/api/schedule/import-ai-plan` 写入日程。

## Agent Trace 与 Badcase 归因

Agent Trace 和 Badcase 是本项目的关键可观测能力。

后端位置：

```text
backend/src/main/java/com/donotmiss/backend/agentlog/
```

核心能力：

- `AgentRun`：记录一次 AI 推荐、计划或归因运行。
- `AgentRunStep`：记录画像读取、Query Rewrite、检索、LLM 推荐、Critic 等步骤。
- `AgentTraceArtifact`：保存候选集、模型输出、最终响应等 JSON 产物。
- `AgentBadCase`：记录用户反馈的推荐失败、路径不可执行、信息过期或能力判断不准等问题。
- `AgentBadCaseIntakeAgent`：结合 Trace 对 Badcase 做自动归因。

前端当前通过全局 Badcase 反馈浮层接收用户反馈，接口仍使用：

```text
/api/ai/agent-runs
/api/ai/bad-cases
```

第一阶段不修改这些接口路径，只统一产品文案和 README 说明。

## 本地运行方式

### 1. 启动中间件

```powershell
cd backend
docker compose up -d
```

默认会启动：

- MySQL: `3306`
- Redis: `6379`
- RabbitMQ: `5672`，管理页面 `15672`
- OpenSearch: `9200`

### 2. 配置后端环境变量

```powershell
cd backend
copy .env.example .env
```

在 `.env` 中填入自己的模型 Key，例如：

```text
DASHSCOPE_API_KEY=your-api-key
```

注意：`.env` 不应该提交到 GitHub。

### 3. 启动后端

```powershell
cd backend
mvn spring-boot:run
```

后端默认地址：

```text
http://localhost:8080
```

### 4. 启动前端

```powershell
cd frontend
npm install
npm run dev
```

前端默认地址：

```text
http://localhost:5173
```

## 第一阶段 MVP 范围

第一阶段只做最小可运行定位改造，目标是让项目对外统一呈现为 Growth Opportunity Copilot。

本阶段包含：

- README 项目定位更新。
- 首页、学生端机会发现页、导航和浏览器标题文案更新。
- 将“活动 / 事件”在展示层统一为“成长机会”。
- 将“AI 助手 / AI 计划”在展示层统一为“Growth Copilot / 能力路径 / 行动计划”。
- 保留现有推荐、计划、日程、作品集、能力评分、Trace 和 Badcase 主链路。

本阶段不包含：

- 不修改后端 Java 代码。
- 不修改数据库迁移脚本。
- 不修改 API 路径。
- 不重命名表名。
- 不调整业务逻辑。
- 不调整 AI 推荐算法。

## 后续改造路线

### 第二阶段：推荐结果结构化

- 增加机会推荐展示字段：匹配分、能力路径影响、能力缺口、预期作品集成果、下一步行动和风险提醒。
- 更新前端推荐卡片，让推荐结果从“理由文本”变成“机会 + 路径 + 行动”。
- 更新 AI 提示词和 fallback 文案，但继续保证推荐结果来自真实候选机会。

### 第三阶段：数据结构增强

- 通过增量迁移新增机会类型、来源渠道、目标能力、作品集产出、申请截止时间等字段。
- 补充未来日期的 MVP 样例数据，避免本地推荐因历史活动过期而为空。
- 建立推荐曝光、点击、收藏、加入和完成的行为闭环。

### 第四阶段：外部机会聚合

- 接入实习、竞赛、开源、课程和科研机会来源。
- 做机会去重、版本管理、审核和质量分析。
- 建立 Opportunity Provider 和外部链接追踪。

### 第五阶段：能力路径与作品集闭环

- 将完成记录、成长标签、能力评分和作品集成果统一展示。
- 基于 Badcase 和真实行为反馈优化推荐策略。
- 增加 Agent Trace 前端详情页，支持推荐过程复盘。

## GitHub 上传前检查

- 不要上传 `backend/.env`。
- 不要上传 `backend/target/`。
- 不要上传 `frontend/node_modules/`。
- 不要上传 `frontend/dist/`。
- 不要上传本地日志、录屏、截图或私有配置。
- 保留 `.env.example`，它用于说明需要配置哪些环境变量。
