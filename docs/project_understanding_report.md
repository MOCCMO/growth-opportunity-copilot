# 项目理解报告

生成日期：2026-07-01

本报告基于当前仓库文件实读整理，范围只包括项目理解和改造判断，不涉及 README、前端代码、后端代码或数据库结构修改。

## 1. 当前项目定位

当前项目名为 `Do Not Miss`，定位是面向大学生的成长机会发现与成长档案平台。它不是单纯的活动报名系统，而是围绕以下闭环设计：

```text
活动发现
-> AI 推荐 / 计划生成
-> 预约与日程
-> 完成记录
-> 成长标签 / 能力评分
-> 用户画像
-> 下一轮推荐更贴近用户
```

当前项目已经具备“大学生成长机会推荐与能力路径规划系统”的雏形：事件可以视为成长机会，推荐链路已经有 RAG/混合召回、Query Rewrite、用户画像、Agent Trace 和 Badcase；能力侧已经有成长标签、确定性能力评分、Judge 验证、动态能力 Anchor 和能力证据时间线。

更准确地说，当前项目是：

- 学生端：发现活动、AI 推荐活动、生成行动计划、预约、日程、挑战、Coach、个人成就和能力地图。
- 社会端：组织发布活动，活动进入质量分析和审核流程。
- AI 工程侧：推荐、计划、画像、Coach、活动质量、成长标签、能力评分、Trace、Badcase。
- 数据闭环侧：完成活动/挑战后生成成就记录，并异步触发成长标签、能力评分和用户画像刷新。

## 2. 目录与模块位置

### 前端目录

前端主目录在：

```text
frontend/
```

当前主前端是 Vue 3 + Vite + TypeScript：

```text
frontend/src/
├── api/            后端接口封装
├── components/     通用组件、事件卡片、计划弹窗、Badcase 反馈浮层
├── navigation/     学生端导航配置
├── router/         Vue Router 路由与权限跳转
├── stores/         Pinia 登录态
├── styles/         全局样式
├── types/          前端类型
└── views/          学生端、社会端、登录页等页面
```

关键前端文件：

- `frontend/src/views/StudentEventsView.vue`：学生端事件发现、AI 推荐事件、AI 生成计划入口。
- `frontend/src/views/StudentAchievementsView.vue`：个人成就、成长标签、能力地图、Judge 入口。
- `frontend/src/views/StudentScheduleView.vue`：日程与 AI 计划导入后的展示。
- `frontend/src/views/StudentCoachView.vue`：Coach 对话与成长日志。
- `frontend/src/views/SocialPublishView.vue`：社会端发布活动。
- `frontend/src/views/SocialEventsView.vue`：社会端查看活动与质量报告。
- `frontend/src/components/BadCaseFeedback.vue`：全局 Badcase 反馈浮层。
- `frontend/src/api/events.ts`：事件、推荐、计划、预约等 API。
- `frontend/src/api/agent.ts`：Agent Run 与 Badcase API。
- `frontend/src/api/achievements.ts`：成就、成长标签、能力评分、Judge API。
- `frontend/src/router/index.ts`：学生端和社会端路由。

此外，`frontend/app.js`、`frontend/legacy-index.html`、`frontend/styles.css` 是旧版静态原型残留；当前 Vite 入口是 `frontend/index.html` 和 `frontend/src/main.ts`。

### 后端目录

后端主目录在：

```text
backend/
```

核心代码在：

```text
backend/src/main/java/com/donotmiss/backend/
```

主要包结构：

- `auth`：注册、登录、Token、用户角色。
- `event`：活动发布、搜索、审核状态、过期处理。
- `eventquality`：Event Quality Agent，活动质量报告、审核建议、能力影响标签。
- `retrieval`：Query Rewrite、混合召回、OpenSearch 索引、Reranker、评测、Trace。
- `ai`：AI 推荐事件、AI 行动计划、自我分析、OpenAI-compatible LLM 客户端。
- `agentlog`：Agent Run、Step、Artifact、Badcase、Badcase Intake Agent。
- `achievement`：成就记录、成长标签、成长曲线。
- `abilityscore`：能力证据抽取、Java 确定性评分、Judge、申诉、公平性、动态 Anchor。
- `memory`：用户画像 Snapshot、画像刷新任务。
- `coach`：Coach 对话、成长日志、长期记忆复习。
- `schedule`：日程、预约同步日程、AI 计划导入。
- `reservation`：预约、二维码 token、扫码完成。
- `challenge`：学生自定义挑战。
- `organization`：组织信息。
- `follow`：关注组织。
- `mq`：RabbitMQ、Outbox Pattern、异步事件。
- `mcp`：时间和位置工具上下文。
- `common`：统一异常、当前用户、健康检查、分页结构。

### 数据库迁移目录

数据库迁移在：

```text
backend/src/main/resources/db/migration/
```

当前迁移从 `V1` 到 `V19`：

- `V1__init_schema.sql`：组织、事件、关注、预约、成就记录和基础种子数据。
- `V2__add_challenges.sql`：挑战和成就记录来源字段。
- `V3__add_users.sql`：用户表和 demo 账号。
- `V4__add_schedule_items.sql`：日程表。
- `V5__add_coach_logs.sql`：Coach 消息和日志。
- `V7__add_agent_run_logs.sql`：Agent Run / Step。
- `V8__add_coach_memory_reviews.sql`：Coach 长期记忆复习。
- `V9__add_user_profile_snapshots.sql`：用户画像 Snapshot。
- `V10__add_growth_tags.sql`：成长标签和标签证据。
- `V11__add_domain_event_outbox.sql`：Outbox 可靠消息表。
- `V12__add_event_expired_flag.sql`：活动过期标记。
- `V13__add_event_quality_reports.sql`：活动质量报告和审核状态。
- `V14__add_ability_scoring_v2.sql`：能力评分主表、证据评估、结果、Judge。
- `V15__add_ability_scoring_fairness.sql`：重复证据、防刷分、申诉。
- `V16__complete_ability_judge_workflow.sql`：Judge 工作流版本字段。
- `V17__add_dynamic_ability_anchors.sql`：动态能力 Anchor。
- `V18__add_agent_trace_artifacts.sql`：Agent Trace Artifact。
- `V19__add_agent_bad_cases.sql`：Badcase 反馈与归因表。

### AI 模块位置

AI 不是单独一个目录，而是分布在多个业务包中：

- 主推荐与计划：`backend/src/main/java/com/donotmiss/backend/ai/`
- LLM 客户端：`backend/src/main/java/com/donotmiss/backend/ai/OpenAiCompatibleLlmClient.java`
- 检索/RAG：`backend/src/main/java/com/donotmiss/backend/retrieval/`
- Agent Trace / Badcase：`backend/src/main/java/com/donotmiss/backend/agentlog/`
- 活动质量 Agent：`backend/src/main/java/com/donotmiss/backend/eventquality/`
- 能力证据 Agent / Judge：`backend/src/main/java/com/donotmiss/backend/abilityscore/`
- 用户画像 Agent：`backend/src/main/java/com/donotmiss/backend/memory/`
- Coach / 日志 Agent：`backend/src/main/java/com/donotmiss/backend/coach/`
- MCP 工具上下文：`backend/src/main/java/com/donotmiss/backend/mcp/`

## 3. 推荐链路如何工作

### 事件推荐入口

前端入口：

```text
frontend/src/views/StudentEventsView.vue
-> frontend/src/api/events.ts
-> POST /api/ai/event-recommendations
```

后端入口：

```text
AiController.recommendEvents()
-> AiService.recommendEvents()
```

### 一次事件推荐的实际步骤

`AiService.recommendEvents()` 会先创建一条 Agent Run，然后按步骤记录 Trace：

1. `PROFILE_MEMORY`：读取用户画像。
   - 由 `UserMemoryService.profile()` 提供。
   - 画像来自成就记录、挑战、Coach 日志和 Snapshot。

2. `MCP_CONTEXT`：解析时间和位置上下文。
   - 由 `McpToolContextService.resolve()` 提供。
   - 前端会传浏览器时区、当前时间、地点文本。

3. `QUERY_REWRITE`：理解用户自然语言需求。
   - 由 `QueryRewriteService.rewrite()` 完成。
   - 支持 LLM 改写，也有规则兜底。
   - 会判断是否继承上一轮检索上下文：`MERGE`、`KEEP`、`CLEAR`。
   - 上一轮检索上下文存在 Redis，服务是 `SearchSessionContextService`。

4. `RETRIEVAL`：混合召回候选活动。
   - 由 `HybridEventRetrievalService.retrieve()` 完成。
   - 如果 `SEARCH_ENABLED=true`，优先用 OpenSearch BM25。
   - 如果 `SEARCH_VECTOR_ENABLED=true` 且 LLM/Embedding 可用，会追加向量召回。
   - BM25 和向量结果通过 rank fusion 合并。
   - 如果搜索引擎不可用，会回退到 MySQL/JPA 查询和本地 Java 打分。

5. 候选活动打分。
   - 分数融合字段包括：关键词分、BM25 分、向量语义分、意图分、用户画像分、元数据分、召回融合分。
   - 过期活动最终分置为 0。
   - 明确需求会降低历史画像权重，模糊需求会保留画像权重。

6. `HISTORY_LOAD`：读取用户历史成就记录。

7. `LLM_RECOMMENDATION`：让模型在候选活动中重排并生成推荐理由。
   - Prompt 明确要求模型只能使用 `candidateEvents`。
   - 后端 `normalizeModelRecommendations()` 会再次校验 `eventId` 是否来自候选集合。
   - 候选外 ID、低分、无证据结果会被丢弃。

8. 推荐 Critic。
   - `critiqueRecommendations()` 会过滤明显牵强、低分或缺证据的推荐。

9. `RULE_FALLBACK`。
   - 如果模型不可用或返回空结果，使用本地规则推荐。
   - `AI_PROVIDER=mock` 时默认就是本地模拟模式。

10. `RESPONSE_BUILD`。
    - 返回推荐结果、理由、证据、用户画像、工具上下文。
    - 同时写入 Trace Artifact：Query Rewrite 结果、候选集、模型输出、最终响应等。

### 计划推荐链路

计划推荐入口：

```text
frontend/src/views/StudentEventsView.vue
-> eventsApi.recommendPlans()
-> POST /api/ai/action-plans
-> AiService.recommendPlans()
```

计划链路与事件推荐共享画像、MCP 和混合召回，但多了规划 Agent：

1. `GOAL_ANALYSIS`：理解计划目标。
2. `RETRIEVAL`：召回可用于计划的活动证据。
3. `SCHEDULE_LOAD`：读取当前日程，供冲突检查使用。
4. `PLANNER_STABLE`：稳妥型 Planner。
5. `PLANNER_SPRINT`：集中突破型 Planner。
6. `PLANNER_EXPLORE`：探索型 Planner。
7. `SCHEDULE_CHECK`：Java 侧校验活动 ID、过期活动、日程冲突、复盘步骤。
8. `CRITIC_REVIEW`：Critic Agent 审核计划质量。
9. fallback：模型不可用时使用本地规则生成三类计划。

AI 计划导入日程的入口是：

```text
POST /api/schedule/import-ai-plan
-> ScheduleService.importAiPlan()
```

## 4. Agent Trace 和 Badcase 模块在哪里

### 后端位置

Agent Trace 和 Badcase 后端都在：

```text
backend/src/main/java/com/donotmiss/backend/agentlog/
```

核心文件：

- `AgentRunEntity.java`：一次 Agent 运行。
- `AgentRunStepEntity.java`：一次运行中的步骤。
- `AgentTraceArtifactEntity.java`：步骤产物 JSON、摘要、hash。
- `AgentRunService.java`：开始/结束 run 和 step，查询详情。
- `AgentTraceArtifactService.java`：记录 artifact。
- `AgentRunController.java`：`GET /api/ai/agent-runs`、`GET /api/ai/agent-runs/{runId}`。
- `AgentBadCaseEntity.java`：Badcase 反馈与归因结果。
- `AgentBadCaseService.java`：创建和查询 Badcase。
- `AgentBadCaseController.java`：`POST /api/ai/bad-cases`、`GET /api/ai/bad-cases`。
- `AgentBadCaseIntakeAgent.java`：读取关联 Trace，规则/LLM 归因根因步骤。
- `AgentStepName.java`：Trace 步骤枚举。

对应迁移：

- `V7__add_agent_run_logs.sql`
- `V18__add_agent_trace_artifacts.sql`
- `V19__add_agent_bad_cases.sql`

### 前端位置

前端 Badcase 入口：

```text
frontend/src/components/BadCaseFeedback.vue
```

这个组件在：

```text
frontend/src/App.vue
```

中全局挂载。登录后的页面都会显示反馈浮层。

前端 API：

```text
frontend/src/api/agent.ts
```

当前前端能力：

- 能加载最近的 Agent Run。
- 能选择一个 Agent Run 与反馈关联。
- 能提交问题类型、严重程度、期望结果、实际结果。
- 能展示 Badcase 编号和 Intake Agent 的初步归因摘要。

当前缺口：

- 已有后端 Trace 详情 API，但前端没有专门的 Agent Trace 可视化详情页。
- Badcase 列表 API 已有，但前端未看到独立 Badcase 管理页面。

## 5. 本地运行依赖

### 后端依赖

- JDK 21。
- Maven。
- Docker / Docker Compose。
- MySQL 8.4。
- Redis 7.4。
- RabbitMQ 3.13 management。
- OpenSearch 2.15.0，可选但 docker-compose 会启动。

后端启动路径：

```text
backend/
```

常用命令：

```bash
docker compose up -d
mvn spring-boot:run
```

后端默认端口：

```text
http://localhost:8080
```

健康检查：

```text
GET /api/health
```

### 前端依赖

- Node.js。
- npm。
- Vite。

前端启动路径：

```text
frontend/
```

常用命令：

```bash
npm install
npm run dev
```

前端默认端口：

```text
http://localhost:5173
```

Vite 开发服务器会把 `/api` 代理到：

```text
http://localhost:8080
```

### AI 与检索配置

后端默认可以不配置真实模型：

```text
AI_PROVIDER=mock
```

如接入 DashScope / Qwen / OpenAI-compatible API，需要配置：

```text
AI_PROVIDER=qwen
AI_MODEL=qwen-plus
AI_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
DASHSCOPE_API_KEY=...
AI_EMBEDDING_MODEL=text-embedding-v4
AI_EMBEDDING_DIMENSIONS=1024
```

搜索增强默认关闭：

```text
SEARCH_ENABLED=false
SEARCH_VECTOR_ENABLED=false
SEARCH_RERANK_ENABLED=false
```

如果启用 OpenSearch，需要先启动容器，并执行：

```text
POST /api/ai/retrieval/reindex
```

## 6. 可以保留的模块

可以保留并作为目标系统底座的模块：

1. `auth`
   - 登录、注册、学生/社会端角色可继续用。

2. `event`
   - 可以把 event 语义改造成 opportunity，但第一阶段无需改表。
   - 事件的标题、组织、类别、时间、地点、内容、技能、收益，已经能覆盖成长机会的基本字段。

3. `eventquality`
   - 活动质量 Agent 很适合作为“机会质量 / 风险 / 适合人群 / 学习产出”的预处理模块。

4. `retrieval`
   - Query Rewrite、混合召回、评测和 Trace 都应保留。
   - 这是推荐系统最核心的工程资产。

5. `ai`
   - 推荐事件和计划生成可以直接改造为“成长机会推荐”和“能力路径规划”。

6. `agentlog`
   - Agent Trace 和 Badcase 是后续调 prompt、做评测集、展示工程能力的核心模块，应保留。

7. `achievement`
   - 完成记录、成长标签、证据时间线可以保留。
   - 适合作为能力路径的事实来源。

8. `abilityscore`
   - Java 确定性能力评分、Judge、申诉、公平性、防刷分、动态 Anchor 都值得保留。
   - 这是“能力路径规划系统”区别于普通推荐系统的关键资产。

9. `memory`
   - 用户画像 Snapshot、脏标记、异步刷新可保留。

10. `coach`
    - 可以保留为成长路径解释、复盘和下一步建议模块。

11. `schedule` 和 `reservation`
    - 能把推荐结果转成行动安排，适合保留。

12. `mq`
    - Outbox + RabbitMQ 异步派生数据链路应保留。

13. 前端 Vue 主结构
    - 学生端 / 社会端 / 事件 / 日程 / 成就 / Coach / Badcase 的基础页面都可保留。

可以暂时保留但不作为 MVP 主线的内容：

- `frontend/app.js`
- `frontend/legacy-index.html`
- `frontend/styles.css`

这些更像旧版静态原型，当前 Vite/Vue 主线不依赖它们。

## 7. 适合改造成“大学生成长机会推荐与能力路径规划系统”的模块

### event -> opportunity

当前 `event` 可以改名或语义扩展为“成长机会”：

- 社会实践。
- 校内活动。
- 竞赛。
- 实习/项目。
- 课程/训练营。
- 研究助理。
- 志愿服务。
- 证书/考试准备。
- 线上学习任务。

第一阶段不建议马上改表名，可以先在 UI、文案、分类和 Prompt 层把 event 解释为 opportunity。

### eventquality -> opportunity quality

`EventQualityService` 已经能抽取：

- 质量分。
- 审核建议。
- 难度。
- 适合人群。
- 前置要求。
- 学习产出。
- 标签。
- 能力影响。
- 风险点。

这些字段可以直接成为“机会质量评估”和“机会-能力映射”的输入。

### retrieval + ai -> opportunity recommender

当前推荐链路已经包含：

- Query Rewrite。
- 用户画像。
- 活动质量报告。
- BM25 / 向量 / 本地规则混合召回。
- LLM 重排。
- Critic。
- 白名单校验。

改造方向是把推荐目标从“找活动”升级为：

```text
用户目标 / 当前能力 / 可用时间 / 偏好
-> 推荐最适合的成长机会
-> 解释为什么适合
-> 说明能力收益和风险
-> 给出下一步行动
```

### abilityscore -> ability path engine

`abilityscore` 适合变成“能力路径规划”的核心：

- `user_ability_states`：当前能力状态。
- `ability_score_results`：能力变化历史。
- `ability_evidence_assessments`：每条经历的证据评估。
- `judge_assessments`：高风险能力声明验证。
- `ability_dynamic_anchors`：把零散能力归并成稳定能力方向。

路径规划可以读取这些能力状态，给用户推荐：

- 该补哪个能力。
- 该选哪个机会。
- 哪个机会适合当前能力阶段。
- 完成后可能带来什么能力证据。

### achievement + growth tags -> growth portfolio

当前成就记录和成长标签可以改造成：

- 成长经历库。
- 能力证据库。
- 个人能力档案。
- 智能简历/作品集素材。

### coach -> growth planning coach

Coach 可以从“学习教练”升级为：

- 目标澄清。
- 机会选择解释。
- 完成后复盘。
- 能力路径调整建议。

### schedule + reservation -> action execution

推荐系统如果只返回机会，会停留在“建议”。当前日程和预约模块可以把建议转为行动：

- 预约机会。
- 导入 AI 计划。
- 创建学习/挑战时间块。
- 完成后沉淀为成就记录。

### agentlog + badcase -> recommendation QA loop

Trace 和 Badcase 适合做推荐质量闭环：

```text
用户反馈 badcase
-> 关联 Agent Run
-> 定位 Query Rewrite / Retrieval / LLM / Schedule Check
-> 标记 evalCaseCandidate
-> 回流评测集
-> 下次改造可回归测试
```

## 8. 第一阶段 MVP 最小改造范围

第一阶段不建议重写系统，也不建议改数据库结构。当前代码已经很接近目标，MVP 应该围绕“换业务叙事 + 收敛推荐主链路 + 展示能力路径”做最小改造。

### MVP 目标

把现有系统包装并收敛为：

```text
大学生成长机会推荐与能力路径规划系统
```

让用户完成三件事：

1. 输入成长目标。
2. 获得有证据的成长机会推荐。
3. 看到推荐机会如何服务自己的能力路径，并能导入计划/完成后沉淀为能力证据。

### MVP 最小范围

1. 保留现有前后端架构。
   - 不重做技术栈。
   - 不新建大模块。
   - 不改数据库表名。

2. 统一业务命名。
   - 前端把“事件”主叙事改成“成长机会”。
   - 后端 API 路径可以暂时不改，减少破坏面。
   - Prompt 和返回文案从“活动推荐”调整为“成长机会推荐”。

3. 修正种子数据和示例机会。
   - 当前种子活动在 2026-07-01 已全部过期，MVP 必须准备未来日期的机会数据。
   - 建议覆盖：科研、竞赛、实习、志愿服务、语言提升、AI/编程项目、职业探索。

4. 收敛学生端第一屏。
   - 以 `StudentEventsView.vue` 为核心，突出“目标输入 + 推荐机会 + 匹配证据 + 能力收益”。
   - 暂时不扩张新的大页面。

5. 推荐结果增加能力路径解释。
   - 基于现有 `RecommendedEvent.evidence` 和 `event_quality_reports.ability_impacts_json`。
   - 第一阶段可先在推荐理由里呈现“对应能力 / 当前匹配证据 / 建议行动”。

6. 保留 AI 计划导入日程。
   - 使用现有 `/api/ai/action-plans` 和 `/api/schedule/import-ai-plan`。
   - 把“计划”解释为能力路径中的短周期行动路线。

7. 保留能力地图。
   - 使用现有 `StudentAchievementsView.vue`、`/api/ability-scoring/states`、`/api/ability-scoring/clusters`。
   - 第一阶段不用重做评分公式，只需要让页面文案和能力维度更贴合“能力路径”。

8. 保留 Badcase 反馈。
   - 用于收集“推荐不相关、漏召回、路径不合理、能力解释不可信”等问题。

### MVP 暂不做

- 不做简历上传和面试官 Agent。
- 不做全新数据库模型。
- 不做多租户/权限后台。
- 不做完整运营后台。
- 不做复杂 A/B 实验平台。
- 不把所有 event 命名一次性重构为 opportunity。
- 不引入新的向量数据库。

## 9. 运行项目可能遇到的风险

### 1. 当前种子活动已经过期

当前日期是 2026-07-01。迁移里的种子活动主要在 2026-06-05 到 2026-06-29，`V12__add_event_expired_flag.sql` 和 `EventExpirationService` 会把已结束活动标记为过期。

结果：

- `/api/events` 可能返回空列表。
- AI 推荐候选可能为空。
- 学生端看起来像“没有数据”。

MVP 前需要准备未来日期的机会数据，或在本地演示前重新发布并审核活动。

### 2. 活动必须审核通过才会被学生端和推荐读取

`EventService.searchEntities()` 只返回：

```text
expired = false
review_status = APPROVED
```

社会端发布的新活动默认是 `PENDING_REVIEW`，需要 Event Quality Agent 分析后变成 `APPROVED`，或手动调用审核接口。

### 3. RabbitMQ / Outbox 影响派生数据

成就记录后续的成长标签、能力评分、画像刷新都依赖 Outbox 和 RabbitMQ：

- `growth-tag.extract`
- `ability-evidence.assess`
- `user-profile.refresh`
- `event.quality`
- `event.index`

如果 RabbitMQ 没启动，主业务可能能写入，但派生数据不会及时生成。

### 4. OpenSearch 默认关闭

默认配置：

```text
SEARCH_ENABLED=false
SEARCH_VECTOR_ENABLED=false
SEARCH_RERANK_ENABLED=false
```

此时推荐会走本地 Java 召回和规则打分，不代表完整 RAG 效果。启用 OpenSearch 后还需要重建索引。

### 5. 向量召回依赖真实 Embedding API

`SEARCH_VECTOR_ENABLED=true` 还要求：

- LLM 客户端启用。
- API Key 可用。
- Embedding 维度与 `AI_EMBEDDING_DIMENSIONS` 一致。

否则向量召回会被跳过。

### 6. AI JSON 输出有失败回退

多个 Agent 都要求模型返回严格 JSON。模型不可用、JSON 不合规或字段不合规时，会进入 rule/mock fallback。

这对本地运行是优点，但对演示有风险：如果没有说明 mode，用户可能以为调用了真实模型。

### 7. 评测集和种子数据可能不一致

`backend/src/main/resources/retrieval-eval-set.json` 是 30 条召回评测集，里面引用了大量高编号 `eventId`。当前迁移脚本中只看到基础种子活动，未看到这些高编号活动的完整导入脚本。

如果数据库没有额外导入评测活动，`/api/ai/retrieval/evaluation` 的结果可能主要反映“缺少数据”，而不是检索算法质量。

### 8. 端口冲突

默认端口：

- 后端：8080。
- 前端：5173。
- MySQL：3306。
- Redis：6379。
- RabbitMQ：5672 / 15672。
- OpenSearch：9200。

本机已有服务时会启动失败或连接到错误实例。

### 9. 时区与默认地点需要注意

后端默认：

```text
MCP_DEFAULT_TIMEZONE=Asia/Tokyo
MCP_DEFAULT_LOCATION=日本 大阪
```

当前运行环境是 Asia/Shanghai。前端会传浏览器时区和地点文本，但没有地点授权或没有输入 location 时，会使用默认配置。

### 10. 前端存在旧版静态原型残留

`frontend/app.js`、`frontend/legacy-index.html`、`frontend/styles.css` 与当前 Vue/Vite 主线并存。它们不一定影响运行，但容易让读代码的人误以为有两套前端主线。

### 11. 权限和安全仍偏本地原型

需要注意：

- 前端 token 存在 localStorage。
- 开发 CORS 配置包含 `*`。
- 部分审核/重分析接口没有看到细粒度角色校验。
- 当前更像作品集/MVP 项目，不是生产安全版本。

### 12. 自动化测试覆盖不完整

后端已有 retrieval 和 abilityscore 相关单元测试，但当前没有看到完整的端到端测试覆盖：

- 登录到推荐全链路。
- 社会端发布到审核到索引。
- 预约完成到能力评分。
- Badcase 归因闭环。

MVP 演示前建议至少跑一次后端测试、前端 typecheck，并手工验证关键链路。

## 结论

当前仓库已经具备目标系统的大部分工程底座。最小改造不应从重写开始，而应从“机会推荐”叙事收敛、未来机会数据补齐、推荐解释加入能力路径、能力地图文案对齐开始。

第一阶段最小可交付形态可以是：

```text
学生输入成长目标
-> 系统基于画像、机会质量和检索证据推荐成长机会
-> 展示每个机会对应的能力收益和风险
-> 生成 21 天能力路径计划
-> 导入日程
-> 完成后沉淀成就记录和能力证据
-> Badcase 反馈回流推荐质量改进
```
