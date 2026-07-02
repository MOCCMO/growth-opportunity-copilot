# 第一阶段 MVP 改造方案

项目名称：大学生成长机会推荐与能力路径规划系统

英文名：Growth Opportunity Copilot

一句话介绍：把分散的实习、竞赛、项目、学习资源和开源机会，转化为适合大学生个人目标的成长路径、行动计划和作品集成果。

本文基于 `docs/project_understanding_report.md` 制定第一阶段 MVP 改造计划。本文只描述计划，不直接修改前端代码、后端代码、数据库结构或 README。

## 0. 第一阶段定位

第一阶段不建议重写系统，而是把当前 Do Not Miss 的“活动发现 -> AI 推荐 / 规划 -> 预约与日程 -> 完成记录 -> 能力评分 -> 画像”的闭环，收敛为 Growth Opportunity Copilot 的“成长机会发现 -> 能力路径推荐 -> 行动计划 -> 作品集证据 -> 能力画像”的 MVP 闭环。

MVP 的核心目标是让项目在本地可演示以下主链路：

1. 学生输入目标、兴趣、能力基础或求职/升学方向。
2. 系统从真实库内机会中推荐实习、竞赛、项目、课程、开源或科研机会。
3. 推荐结果解释“为什么适合我”“能提升什么能力”“下一步做什么”“最终能沉淀什么作品集成果”。
4. 用户把行动计划导入日程，后续用完成记录、成长标签和能力评分形成反馈。
5. Agent Trace 和 Badcase 继续保留，用于解释 AI 推荐和收集推荐失败样本。

第一阶段的技术策略：

- 保留现有后端包名、表名和主 API 路径，优先用展示层命名、DTO 扩展、提示词调整和样例数据更新完成产品转向。
- 数据库只做增量字段建议，不做破坏性重命名。
- 推荐链路继续复用 `AiService`、`HybridEventRetrievalService`、`EventQualityService`、`UserMemoryService`、`AbilityScoringService` 和 Agent Trace。
- 前端优先改学生端核心页面和导航文案，管理端/社团端只做必要语义对齐。

## 1. 当前项目可保留模块清单

### 1.1 可直接保留的基础模块

- 用户认证与角色模块：`backend/src/main/java/com/donotmiss/backend/auth`。
- 通用 API、异常、分页和健康检查：`backend/src/main/java/com/donotmiss/backend/common`。
- 前端 API 客户端、路由框架、布局框架和登录态管理：`frontend/src/api/client.ts`、`frontend/src/router/index.ts`、`frontend/src/stores`、`frontend/src/views/*Layout.vue`。
- Docker Compose 中间件组合：MySQL、Redis、RabbitMQ、OpenSearch。
- Flyway 迁移体系：`backend/src/main/resources/db/migration`。

### 1.2 可保留并改名呈现的机会模块

- 活动实体与活动列表：`backend/src/main/java/com/donotmiss/backend/event`、`frontend/src/api/events.ts`、`frontend/src/types/events.ts`。
- 学生机会发现页：`frontend/src/views/StudentEventsView.vue`。
- 活动卡片和行动计划弹窗：`frontend/src/components/events/EventCard.vue`、`frontend/src/components/events/PlanDialog.vue`。
- 发布端和组织端：`frontend/src/views/SocialPublishView.vue`、`frontend/src/views/SocialEventsView.vue`、`frontend/src/views/SocialOrganizationView.vue`。

建议第一阶段将“Event”在产品语义上解释为“Opportunity”，但暂不重命名后端实体、表名和已有 API 路径。

### 1.3 可保留并强化的 AI 推荐与路径规划模块

- AI 控制器和服务：`backend/src/main/java/com/donotmiss/backend/ai/AiController.java`、`AiService.java`、`AiDtos.java`。
- Query Rewrite、混合召回、重排、检索评估和 Redis 会话上下文：`backend/src/main/java/com/donotmiss/backend/retrieval`。
- 活动质量分析：`backend/src/main/java/com/donotmiss/backend/eventquality`。
- 用户画像和长期记忆：`backend/src/main/java/com/donotmiss/backend/memory`。
- MCP 上下文：`backend/src/main/java/com/donotmiss/backend/mcp`。

这些模块已经构成推荐链路的骨架，适合改造成“成长机会推荐 + 能力路径解释”。

### 1.4 可保留并产品化的能力与作品集模块

- 成就记录、成长标签和证据抽取：`backend/src/main/java/com/donotmiss/backend/achievement`、`frontend/src/api/achievements.ts`、`frontend/src/types/achievements.ts`、`frontend/src/views/StudentAchievementsView.vue`。
- 能力评分、证据评估、多评审、申诉、公平性和动态锚点：`backend/src/main/java/com/donotmiss/backend/abilityscore`。
- 学生日程与计划导入：`backend/src/main/java/com/donotmiss/backend/schedule`、`frontend/src/views/StudentScheduleView.vue`。
- 挑战模块：`backend/src/main/java/com/donotmiss/backend/challenge`、`frontend/src/views/StudentChallengesView.vue`。
- Coach 对话和记忆复盘：`backend/src/main/java/com/donotmiss/backend/coach`、`frontend/src/views/StudentCoachView.vue`。

第一阶段可将这些模块统一包装为“作品集证据、能力路径、行动计划、成长任务、成长教练”。

### 1.5 必须保留的可观测与反馈模块

- Agent Trace：`backend/src/main/java/com/donotmiss/backend/agentlog`。
- Agent Run API：`/api/ai/agent-runs`。
- Badcase API：`/api/ai/bad-cases`。
- 前端反馈组件：`frontend/src/components/BadCaseFeedback.vue`。
- 前端 Trace/Badcase API：`frontend/src/api/agent.ts`。

推荐系统转型后，这部分反而更重要。它可以用来解释“为什么推荐了这个机会”，也可以收集“推荐不相关、路径不可执行、能力评估不准”等失败样本。

## 2. 需要重命名的实体、接口、页面和字段

### 2.1 品牌与系统级命名

| 当前命名 | 第一阶段展示命名 | 第一阶段处理建议 |
| --- | --- | --- |
| Do Not Miss | 大学生成长机会推荐与能力路径规划系统 | README、页面标题、导航、产品说明中改名 |
| Do Not Miss | Growth Opportunity Copilot | 英文名用于 README、浏览器标题、文档和配置项 |
| 活动发现平台 | 成长机会推荐与能力路径规划系统 | 产品定位整体替换 |
| AI 助手 | Growth Copilot / 成长教练 | 学生端入口和文案调整 |

暂不建议第一阶段修改 `com.donotmiss.backend` 包名、后端启动类名和 Maven 坐标。包名改动范围大，收益低，适合第二阶段统一处理。

### 2.2 领域实体命名

| 当前实体 | 目标语义 | 第一阶段建议 |
| --- | --- | --- |
| Event | Opportunity / Growth Opportunity | 后端实体和表名保留，前端类型可增加展示别名 |
| EventRecommendation | OpportunityRecommendation | DTO 可增量新增字段，接口路径先保持兼容 |
| PlanRecommendation | GrowthPathPlan / ActionPlan | UI 文案改为“能力路径计划 / 行动计划” |
| Achievement | Portfolio Evidence / Growth Evidence | 页面改为“作品集与能力证据” |
| GrowthTag | Ability Tag / Growth Signal | 展示为“能力标签 / 成长信号” |
| Challenge | Growth Task | 展示为“成长任务” |
| Organization | Opportunity Provider | 展示为“机会发布方 / 资源提供方” |
| Reservation | Signup / Commitment | 学生端展示为“报名 / 加入计划 / 已加入” |
| Coach | Growth Coach / Copilot | 展示为“成长教练 / 路径教练” |

### 2.3 API 命名

第一阶段建议保持已有 API 路径兼容，避免前后端同时大面积重命名。

| 当前接口 | 第一阶段语义 | 处理建议 |
| --- | --- | --- |
| `GET /api/events` | 查询成长机会 | 路径保留，文档中说明 events 即 opportunities |
| `POST /api/events` | 发布成长机会 | 路径保留，前端发布页改文案 |
| `POST /api/ai/event-recommendations` | 生成成长机会推荐 | 路径保留，响应 DTO 增加路径字段 |
| `POST /api/ai/action-plans` | 生成成长路径行动计划 | 路径保留，提示词和返回字段改语义 |
| `GET /api/achievements` | 查询作品集证据 | 路径保留，前端展示改名 |
| `/api/schedule/*` | 行动计划与日程 | 路径保留，导入 AI 计划能力复用 |
| `/api/ai/agent-runs` | 推荐 Trace | 路径保留，后续可新增前端 Trace 页面 |
| `/api/ai/bad-cases` | 推荐 Badcase | 路径保留，问题类型文案调整 |

如果需要在前端形成新语义，可先在 `frontend/src/api/events.ts` 内封装别名函数，例如 `recommendOpportunities()` 调用旧的 `/api/ai/event-recommendations`。

### 2.4 页面命名

| 当前页面文件 | 当前页面语义 | 第一阶段展示命名 |
| --- | --- | --- |
| `StudentEventsView.vue` | 学生活动发现 | 成长机会 |
| `EventCard.vue` | 活动卡片 | 成长机会卡片 |
| `PlanDialog.vue` | AI 计划弹窗 | 能力路径行动计划 |
| `StudentAchievementsView.vue` | 个人成就 | 作品集与能力证据 |
| `StudentScheduleView.vue` | 日程 | 行动计划 |
| `StudentChallengesView.vue` | 挑战 | 成长任务 |
| `StudentCoachView.vue` | AI Coach | 成长教练 |
| `SocialPublishView.vue` | 发布活动 | 发布成长机会 |
| `SocialEventsView.vue` | 管理活动 | 管理成长机会 |
| `SocialOrganizationView.vue` | 组织资料 | 机会发布方资料 |

### 2.5 字段命名

第一阶段字段重命名应以 DTO 展示字段、前端类型别名和文案替换为主，不建议直接重命名数据库列。

| 当前字段 | 目标展示字段 | 说明 |
| --- | --- | --- |
| `event.title` | `opportunityTitle` | 成长机会标题 |
| `event.category` | `opportunityType` | 机会类型，如实习、竞赛、开源、课程、项目、科研 |
| `event.benefitType` | `outcomeType` | 机会收益类型，如能力提升、作品集、证书、奖金、经历 |
| `event.skill` | `targetSkills` / `targetAbilityTags` | 目标技能和能力标签 |
| `event.content` | `description` | 机会描述 |
| `event.startTime` | `startAt` | 开始时间 |
| `event.endTime` | `endAt` | 结束时间 |
| `event.moneyAmount` | `rewardAmount` / `stipendAmount` | 奖励、补贴或实习津贴 |
| `organizationName` | `providerName` | 机会发布方 |
| `RecommendedEvent.reason` | `matchReason` | 匹配原因 |
| `RecommendedEvent.evidence` | `matchEvidence` | 推荐证据 |
| `EventQualityReport.abilityImpacts` | `abilityPathImpact` | 对能力路径的影响 |

建议新增的推荐展示字段：

- `fitScore`：个人匹配分。
- `fitLevel`：高匹配、中匹配、探索型。
- `targetAbilityTags`：目标能力标签。
- `abilityPathImpact`：能力路径影响。
- `abilityGaps`：当前能力缺口。
- `expectedPortfolioOutputs`：预期作品集成果。
- `suggestedNextAction`：下一步行动。
- `riskNotes`：风险提醒。
- `sourceType`：机会来源类型。
- `trace.agentRunId`：推荐 Trace 入口。

## 3. 第一阶段需要修改的文件清单

本节是实施阶段的建议修改清单。本次只写计划，不修改这些文件。

### 3.1 文档文件

- `README.md`：按新项目定位重写结构和快速启动说明。
- `docs/mvp_refactor_plan.md`：本计划文档。
- `docs/project_understanding_report.md`：保留作为现状基线，不建议覆盖。

### 3.2 前端核心文件

- `frontend/src/router/index.ts`：路由标题和导航目标语义。
- `frontend/src/navigation/student.ts`：学生端导航命名。
- `frontend/src/views/StudentEventsView.vue`：主推荐页改为“成长机会 + 路径规划”。
- `frontend/src/components/events/EventCard.vue`：卡片字段改为机会、能力、作品集和下一步行动。
- `frontend/src/components/events/PlanDialog.vue`：计划弹窗改为能力路径行动计划。
- `frontend/src/api/events.ts`：增加机会语义的封装函数和新推荐字段类型适配。
- `frontend/src/types/events.ts`：增加 `OpportunityRecommendation`、`AbilityPathImpact`、`PortfolioOutput` 等类型。
- `frontend/src/views/StudentAchievementsView.vue`：改为作品集与能力证据视角。
- `frontend/src/api/achievements.ts`：必要时增加作品集语义封装。
- `frontend/src/types/achievements.ts`：补充作品集证据展示字段别名。
- `frontend/src/views/StudentScheduleView.vue`：日程展示改为行动计划。
- `frontend/src/views/StudentChallengesView.vue`：挑战展示改为成长任务。
- `frontend/src/views/StudentCoachView.vue`：Coach 展示改为成长路径教练。
- `frontend/src/views/SocialPublishView.vue`：发布活动改为发布成长机会。
- `frontend/src/views/SocialEventsView.vue`：发布方活动管理改为机会管理。
- `frontend/src/types/workspace.ts`、`frontend/src/api/workspace.ts`：若工作台中展示事件、成就或计划，需要同步语义。
- `frontend/src/components/BadCaseFeedback.vue`：反馈问题类型改为推荐不准、路径不可执行、能力判断不准、机会信息过期等。
- `frontend/src/api/agent.ts`：如增加前端 Trace 入口，只需扩展展示字段，不改接口路径。

### 3.3 后端核心文件

- `backend/src/main/java/com/donotmiss/backend/ai/AiDtos.java`：增加推荐结果页新字段。
- `backend/src/main/java/com/donotmiss/backend/ai/AiService.java`：更新推荐和行动计划提示词，填充能力路径、作品集成果和下一步行动字段。
- `backend/src/main/java/com/donotmiss/backend/ai/AiController.java`：原则上保持接口路径不变，只在必要时更新 DTO。
- `backend/src/main/java/com/donotmiss/backend/retrieval/QueryRewriteService.java`：把“活动”意图扩展为实习、竞赛、项目、课程、开源、科研、志愿服务等机会意图。
- `backend/src/main/java/com/donotmiss/backend/retrieval/HybridEventRetrievalService.java`：召回排序中加入机会类型、目标能力、作品集产出和申请截止等信号。
- `backend/src/main/java/com/donotmiss/backend/retrieval/RetrievalEvalService.java`：更新评估指标命名和样例。
- `backend/src/main/resources/retrieval-eval-set.json`：补充成长机会查询样例。
- `backend/src/main/java/com/donotmiss/backend/event/EventDtos.java`：必要时增加机会展示字段，不破坏旧字段。
- `backend/src/main/java/com/donotmiss/backend/event/EventCategory.java`：补充或映射机会类型。
- `backend/src/main/java/com/donotmiss/backend/event/BenefitType.java`：补充作品集、能力成长、证书、实习经历等收益类型。
- `backend/src/main/java/com/donotmiss/backend/eventquality/EventQualityDtos.java`：增加路径价值、作品集价值、能力影响字段。
- `backend/src/main/java/com/donotmiss/backend/eventquality/EventQualityService.java`：提示词从活动质量改为机会质量和成长价值分析。
- `backend/src/main/java/com/donotmiss/backend/memory/UserMemoryService.java`：画像摘要中强化职业目标、能力基础、作品集状态和偏好。
- `backend/src/main/java/com/donotmiss/backend/abilityscore/EvidenceAssessmentAgentService.java`：能力证据评估语境改为作品集成果和成长机会完成记录。
- `backend/src/main/java/com/donotmiss/backend/agentlog/AgentBadCaseIssueType.java`：如需要，增加机会推荐相关 issue type。
- `backend/src/main/java/com/donotmiss/backend/agentlog/AgentBadCaseIntakeAgent.java`：归因提示词增加“机会不匹配、路径不可执行、信息过期、能力差距过大”。
- `backend/src/main/resources/db/migration/V20__add_growth_opportunity_mvp_fields.sql`：如采用增量字段方案，新增而非重命名。

### 3.4 配置与样例数据文件

- `backend/src/main/resources/application.yml`：必要时更新应用名称和默认时区说明。
- `backend/.env.example`：如新增 AI 或检索开关说明，同步补充。
- `frontend/.env.example`：如新增 `VITE_APP_NAME`，同步补充。
- `backend/src/main/resources/db/migration/V1__init_schema.sql` 之后的新增迁移：补充未来日期的机会样例，避免本地推荐为空。

### 3.5 测试与验证文件

- `backend/src/test/java/.../ai/*`：补充推荐 DTO 和 fallback 测试。
- `backend/src/test/java/.../retrieval/*`：补充成长机会查询召回测试。
- `backend/src/test/java/.../eventquality/*`：补充机会质量分析字段测试。
- `frontend` 类型检查和构建配置：确保新增类型不会破坏 Vite 构建。

## 4. 数据库字段调整建议

### 4.1 第一阶段原则

- 不重命名 `events` 表。
- 不重命名 `event_quality_reports`、`achievement_records`、`growth_tags`、`schedule_items` 等既有表。
- 不修改已有主键和外键关系。
- 优先新增 nullable 字段，保证旧数据可继续运行。
- 若时间有限，可以先不调表，只通过现有 `category`、`benefit_type`、`skill`、`content` 和 `event_quality_reports` 的 JSON 字段承载机会语义。

### 4.2 最小可运行方案：不改表，仅更新样例数据和语义

如果第一阶段目标是尽快演示，可暂不新增字段：

- 用 `events.category` 表示机会类型。
- 用 `events.benefit_type` 表示收益类型。
- 用 `events.skill` 表示目标能力或技能。
- 用 `events.content` 写入申请条件、时间投入、产出成果和风险提示。
- 用 `event_quality_reports.ability_impacts_json` 表示能力路径影响。

该方案开发量最小，但结构化程度不足，后续聚合外部机会源时会吃力。

### 4.3 推荐方案：新增 Growth Opportunity MVP 字段

建议新增一个 V20 迁移，只做 additive 字段：

| 表 | 建议字段 | 类型 | 用途 |
| --- | --- | --- | --- |
| `events` | `opportunity_type` | `VARCHAR(48)` | 实习、竞赛、项目、课程、开源、科研、志愿服务等 |
| `events` | `source_channel` | `VARCHAR(48)` | 校内、校外、企业、开源社区、课程平台、科研团队等 |
| `events` | `target_abilities_json` | `JSON` | 目标能力标签 |
| `events` | `portfolio_outputs_json` | `JSON` | 可沉淀的作品集成果 |
| `events` | `difficulty_level` | `VARCHAR(32)` | 入门、进阶、挑战型 |
| `events` | `application_deadline` | `DATETIME(6)` | 报名或申请截止时间 |
| `events` | `remote_type` | `VARCHAR(32)` | 线上、线下、混合 |
| `events` | `external_url` | `VARCHAR(500)` | 外部报名或详情链接 |
| `events` | `time_commitment` | `VARCHAR(120)` | 每周时间投入 |
| `events` | `selection_method` | `VARCHAR(120)` | 报名、筛选、面试、提交作品等 |
| `event_quality_reports` | `path_value_score` | `INT` | 能力路径价值评分 |
| `event_quality_reports` | `portfolio_value_score` | `INT` | 作品集价值评分 |
| `event_quality_reports` | `path_fit_notes_json` | `JSON` | 对不同学生目标的适配说明 |

字段命名保留 `events` 表，避免第一阶段做 `events -> opportunities` 的表迁移。

### 4.4 可延后到第二阶段的数据库工作

- 独立 `opportunities` 表。
- 独立 `opportunity_sources`、`opportunity_providers`、`opportunity_applications` 表。
- 结构化的 `student_goals`、`student_skill_profiles`、`portfolio_items` 表。
- 推荐曝光、点击、收藏、报名、完成的完整行为日志表。
- 外部机会爬取、去重、版本管理和审核流。

### 4.5 必须处理的本地数据问题

现有种子活动日期集中在 2026-06-05 到 2026-06-29。当前日期晚于这些活动结束时间时，`expired=false` 过滤会导致学生端和推荐召回可能为空。

第一阶段实施时必须新增或更新一批未来日期、`review_status=APPROVED`、`expired=false` 的成长机会样例，覆盖：

- 实习。
- 竞赛。
- 校内项目。
- 开源任务。
- 学习资源或课程。
- 科研助理或实验室项目。
- 志愿服务或社会实践。

## 5. 推荐结果页的新字段结构

### 5.1 页面信息架构

推荐结果页建议从“活动卡片列表”改为“机会 + 路径 + 行动”的结构：

1. 机会摘要：标题、类型、发布方、时间、地点、截止日期、投入强度。
2. 匹配解释：为什么适合当前学生，引用哪些画像、目标、历史行为或检索证据。
3. 能力路径：能提升哪些能力，属于基础、实践、作品集还是验证阶段。
4. 能力缺口：学生当前还缺什么，是否需要先补课或先做小任务。
5. 作品集成果：完成后可形成什么项目、报告、证书、PR、竞赛成果或实习证明。
6. 下一步行动：报名、加入计划、导入日程、先学习、收藏、反馈。
7. 风险提醒：截止时间、筛选门槛、时间投入、地点限制、信息不完整。
8. Trace 入口：展示推荐来自哪次 Agent Run，便于调试和 Badcase 归因。

### 5.2 推荐结果 DTO 建议

```ts
interface OpportunityRecommendation {
  opportunity: OpportunityCard;
  fitScore: number;
  fitLevel: "high" | "medium" | "explore";
  matchReason: string;
  matchEvidence: string[];
  targetAbilityTags: string[];
  abilityPathImpact: AbilityPathImpact[];
  abilityGaps: AbilityGap[];
  expectedPortfolioOutputs: PortfolioOutput[];
  suggestedNextAction: SuggestedNextAction;
  riskNotes: string[];
  trace: RecommendationTrace;
}

interface OpportunityCard {
  id: number;
  title: string;
  opportunityType: string;
  providerName: string;
  startAt: string;
  endAt: string;
  applicationDeadline?: string;
  location?: string;
  remoteType?: "online" | "offline" | "hybrid";
  timeCommitment?: string;
  rewardSummary?: string;
  description: string;
}

interface AbilityPathImpact {
  ability: string;
  impactStage: "foundation" | "practice" | "portfolio" | "verification";
  currentLevel?: string;
  targetLevel?: string;
  evidence: string;
}

interface AbilityGap {
  ability: string;
  gap: string;
  bridgeAction: string;
}

interface PortfolioOutput {
  type:
    | "project"
    | "certificate"
    | "report"
    | "reflection"
    | "open_source_pr"
    | "competition_result"
    | "internship_evidence";
  title: string;
  evidenceHint: string;
}

interface SuggestedNextAction {
  type: "reserve" | "import_plan" | "create_task" | "learn_first" | "save";
  label: string;
  payload?: Record<string, unknown>;
}

interface RecommendationTrace {
  agentRunId?: number;
  retrievalScore?: number;
  source: "bm25" | "vector" | "hybrid" | "rule_fallback" | "llm_rerank";
  candidateEventId: number;
}
```

### 5.3 与现有字段的兼容关系

- `opportunity.id` 继续使用现有 `eventId`。
- `opportunity.title` 继续来自 `EventEntity.title`。
- `opportunity.description` 继续来自 `EventEntity.content`。
- `matchReason` 可由现有 `RecommendedEvent.reason` 承接。
- `matchEvidence` 可由现有 `RecommendedEvent.evidence` 承接。
- `abilityPathImpact` 可先从 `event_quality_reports.ability_impacts_json`、`skill` 和 AI 解释中生成。
- `expectedPortfolioOutputs` 第一阶段可由 AI 根据机会描述生成，后续再结构化入库。
- `trace.agentRunId` 继续使用 Agent Trace 中的 run id。

## 6. README 新结构

README 第一阶段建议按以下结构重写。实施时只改 README，不掺杂业务代码重构。

1. `# 大学生成长机会推荐与能力路径规划系统 / Growth Opportunity Copilot`
2. 一句话介绍。
3. 项目定位：面向大学生的成长机会推荐、能力路径规划和作品集沉淀系统。
4. MVP 演示链路：
   - 输入成长目标。
   - 推荐成长机会。
   - 展示能力路径和作品集产出。
   - 生成行动计划。
   - 导入日程。
   - 完成后形成能力证据。
   - Badcase 反馈和 Trace 复盘。
5. 核心功能：
   - 成长机会发现。
   - AI 个性化推荐。
   - 能力路径规划。
   - 行动计划与日程。
   - 作品集与成长证据。
   - 能力评分。
   - Agent Trace 与 Badcase。
6. 技术架构：
   - 前端 Vue 3 + Vite + TypeScript。
   - 后端 Spring Boot + Java 21。
   - MySQL、Redis、RabbitMQ、OpenSearch。
   - RAG、Query Rewrite、Agent Workflow、LLM Critic、规则 fallback。
7. 目录结构。
8. 本地运行：
   - 启动中间件。
   - 配置后端环境变量。
   - 启动后端。
   - 启动前端。
   - 登录演示账号。
9. 环境变量说明：
   - 数据库。
   - Redis。
   - RabbitMQ。
   - LLM。
   - Embedding。
   - OpenSearch。
10. 推荐链路说明：
    - 用户画像。
    - MCP 上下文。
    - Query Rewrite。
    - 混合召回。
    - LLM 推荐。
    - Critic。
    - Trace。
11. 数据与样例：
    - 未来日期机会样例。
    - 机会类型覆盖。
    - 数据过期风险。
12. API 概览：
    - 保留 `/api/events` 的兼容说明。
    - 说明 events 在 MVP 中代表 opportunities。
13. 测试与验证。
14. 已知风险与限制。
15. Roadmap：
    - 第一阶段 MVP。
    - 第二阶段外部机会聚合。
    - 第三阶段推荐反馈闭环和真实画像优化。

## 7. 最小可运行版本实施步骤

### Step 1：建立当前可运行基线

目标：先确认现有项目能否启动、构建和通过核心测试，避免语义改造时混入原有环境问题。

建议动作：

- 记录 `git status`。
- 启动 Docker Compose 中间件。
- 后端运行单元测试或最小 Spring Boot 启动验证。
- 前端运行 `npm install`、类型检查和构建。
- 记录当前失败项，不在第一阶段顺手大修无关问题。

验收标准：

- 明确当前可运行命令。
- 明确哪些依赖是必须的。
- 明确现有失败是否阻塞 MVP。

### Step 2：更新产品命名和文档入口

目标：把项目入口从 Do Not Miss 切换为 Growth Opportunity Copilot。

建议动作：

- 按第 6 节结构更新 README。
- 更新页面标题、导航标题、浏览器标题和系统说明。
- 暂不修改 Java 包名、数据库表名和接口路径。

验收标准：

- README 第一屏能说清楚新项目是什么。
- 学生端导航不再以“活动平台”为核心，而是以“成长机会、路径计划、作品集证据”为核心。

### Step 3：补充未来日期成长机会样例

目标：解决当前种子活动过期导致推荐为空的本地演示风险。

建议动作：

- 新增 Flyway 迁移，插入或更新未来日期、审核通过、未过期的机会样例。
- 样例覆盖实习、竞赛、项目、课程、开源、科研、志愿服务。
- 每条机会包含目标能力、适合人群、时间投入、预期成果和风险说明。

验收标准：

- 学生端列表能稳定看到机会。
- 推荐召回至少能返回 3 条候选。
- 本地演示不依赖手工改数据库。

### Step 4：改造学生端核心推荐页

目标：把 `StudentEventsView.vue` 从活动列表改为成长机会推荐页。

建议动作：

- 更新页面标题和筛选项。
- 将活动卡片字段改为机会类型、能力标签、截止时间、作品集产出和下一步行动。
- 保留原有报名、计划、收藏或反馈入口。

验收标准：

- 用户能从第一屏理解“这是成长机会推荐系统”。
- 卡片能解释机会与能力成长的关系。

### Step 5：扩展推荐 DTO 和结果展示

目标：让推荐结果页具备“适配度、能力路径、作品集成果、风险和下一步行动”的结构。

建议动作：

- 在 `AiDtos.java` 中增加新字段。
- 在 `frontend/src/types/events.ts` 中增加对应类型。
- 在 `EventCard.vue` 或推荐结果区域展示新字段。
- 对旧字段提供 fallback，避免老数据空白。

验收标准：

- 推荐结果不只是理由文本，而是有结构化路径信息。
- 老接口字段仍可兼容。

### Step 6：调整 AI 推荐和行动计划提示词

目标：让 LLM 生成符合 Growth Opportunity Copilot 的推荐解释和行动计划。

建议动作：

- 更新 `AiService.java` 中推荐、计划、critic 和 fallback 的提示词。
- 更新 `QueryRewriteService.java` 中意图扩展和同义词。
- 更新 `EventQualityService.java` 中机会质量分析提示词。
- 强制推荐结果仍来自候选 eventId，避免编造机会。

验收标准：

- 推荐解释包含个人目标、能力路径、作品集产出和下一步行动。
- 行动计划能导入日程。
- fallback 结果也符合新字段结构。

### Step 7：打通作品集证据和能力路径表达

目标：把完成记录、成长标签和能力评分包装成“作品集与能力证据”。

建议动作：

- 更新 `StudentAchievementsView.vue` 页面命名和信息架构。
- 在推荐结果中链接“完成后可沉淀的证据”。
- 能力评分模块文案从评分展示转向“能力状态和下一步成长建议”。

验收标准：

- 用户能看到机会、行动和作品集成果之间的关系。
- 作品集证据能反哺后续推荐画像。

### Step 8：调整 Badcase 和 Trace 的产品语义

目标：让推荐系统可复盘，保留当前 Agent Trace 价值。

建议动作：

- 更新 `BadCaseFeedback.vue` 的反馈选项。
- 后端 Badcase issue type 可增加“机会不匹配、路径不可执行、信息过期、能力差距判断错误”等类型。
- 在推荐结果中保留 `agentRunId` 或调试入口。

验收标准：

- 用户可以对推荐结果直接反馈。
- 后端能追溯一次推荐的 Query Rewrite、召回、LLM 和 Critic 过程。

### Step 9：完成 MVP 验证

目标：确认第一阶段改造可以稳定演示。

建议动作：

- 后端运行核心测试。
- 前端运行类型检查和构建。
- 手工验证主链路：登录 -> 机会列表 -> AI 推荐 -> 行动计划 -> 导入日程 -> 作品集证据 -> Badcase 反馈。
- 记录剩余风险。

验收标准：

- 本地能跑通最小闭环。
- README 中的启动步骤可复现。
- 没有因为命名改造破坏核心功能。

## 8. 每一步对应的 Git commit 建议

| 步骤 | 建议 commit message | 说明 |
| --- | --- | --- |
| Step 1 | `chore: verify current mvp baseline` | 只提交必要的验证脚本或记录；如果没有文件变化，可不提交 |
| Step 2 | `docs: reposition project as growth opportunity copilot` | 更新 README 和产品定位文档 |
| Step 2 | `refactor(frontend): align app shell with growth opportunity copilot` | 更新页面标题、导航和入口文案 |
| Step 3 | `chore(data): seed future growth opportunities` | 新增未来日期、审核通过的机会样例 |
| Step 4 | `refactor(frontend): rename student event discovery to opportunities` | 学生端核心推荐页语义改造 |
| Step 5 | `feat(api): add opportunity recommendation path metadata` | 后端推荐 DTO 增加能力路径、作品集和风险字段 |
| Step 5 | `feat(frontend): show path metadata in opportunity recommendations` | 前端展示推荐结果新字段 |
| Step 6 | `refactor(ai): align recommendation prompts with growth paths` | AI 推荐、计划、critic 和 fallback 提示词改造 |
| Step 6 | `refactor(retrieval): expand queries for growth opportunities` | Query Rewrite 和召回意图扩展 |
| Step 7 | `refactor(frontend): present achievements as portfolio evidence` | 成就页改为作品集证据 |
| Step 7 | `refactor(ability): align evidence assessment with portfolio outcomes` | 能力评估语义对齐作品集成果 |
| Step 8 | `feat(agentlog): classify opportunity recommendation bad cases` | Badcase 类型和归因提示词扩展 |
| Step 8 | `refactor(frontend): align badcase feedback with recommendation failures` | 前端反馈组件语义调整 |
| Step 9 | `test: cover growth opportunity mvp flow` | 增加或更新后端测试、前端构建验证记录 |
| 收尾 | `docs: document growth opportunity mvp runbook` | README 或 docs 中记录最终运行方式和已知风险 |

建议每个 commit 保持单一主题。不要把 README 重写、数据库迁移、前端页面改造和 AI 提示词改造混在一个 commit 里，否则后续回滚和评审都会变难。

## 9. 第一阶段不建议做的事

- 不建议把 `events` 表直接重命名为 `opportunities`。
- 不建议第一阶段修改 Java 根包名 `com.donotmiss.backend`。
- 不建议一次性重构所有前端文件名。
- 不建议把外部机会聚合、爬虫、去重审核作为第一阶段阻塞项。
- 不建议在推荐链路尚未稳定前引入复杂的多目标排序模型。
- 不建议移除 Agent Trace、Badcase、能力评分和作品集证据模块；这些是新系统的差异化资产。
