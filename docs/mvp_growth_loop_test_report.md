# MVP 成长闭环验证报告

生成日期：2026-07-02

验证目标：在不修改前端代码、后端代码、数据库迁移脚本和 API 路径的前提下，验证“成长机会推荐 -> 加入计划 -> 签到或完成 -> 作品集证据 -> 能力档案”的 MVP 闭环是否可用。

## 1. 验证结论

本次使用当前本地运行环境和现有 API 完成闭环验证。结论如下：

| 验证项 | 结果 | 证据 |
| --- | --- | --- |
| 成长机会推荐 | 通过 | `POST /api/ai/event-recommendations` 返回 5 个推荐候选 |
| 加入计划 | 通过 | `POST /api/reservations` 为推荐机会 `eventId=6` 创建 `RESERVED` 记录 |
| 签到完成 | 通过 | `POST /api/reservations/scan-complete` 将预约记录改为 `COMPLETED` |
| 作品集证据 | 通过 | `GET /api/achievements/summary` 从 3 变为 4；最新记录为 `AI 产品实习生 4 周项目制体验` |
| 成长标签 | 通过 | `GET /api/achievements/growth-tags` 从 0 变为 2 |
| 能力档案 | 通过 | `GET /api/ability-scoring/states` 从 0 变为 1 |
| Agent Trace | 通过 | 推荐、成长标签、能力评估均生成 Agent Run |
| Badcase | 可访问 | `GET /api/ai/bad-cases` 返回 200，当前列表为空；未制造虚假 badcase 写入 |

总体判断：核心闭环可用。完成成长机会后，系统可以生成作品集证据，并异步触发成长标签和能力评分。

## 2. 本地环境状态

Docker Compose 文件位置：

```text
backend/docker-compose.yml
```

本次验证时依赖容器状态：

| 服务 | 状态 |
| --- | --- |
| MySQL | running, healthy |
| Redis | running, healthy |
| RabbitMQ | running, healthy |
| OpenSearch | running, healthy |

后端健康接口：

```text
GET http://localhost:8080/api/health
```

返回：

```json
{"service":"do-not-miss-backend","status":"ok"}
```

Flyway 与样例数据确认：

```text
flyway_v20=20|seed growth opportunity mvp data|success=1
seed_growth_events=10
```

`GET /api/events` 已返回 V20 中的 10 条未来日期、`expired=false`、`reviewStatus=APPROVED` 的成长机会。

## 3. 登录 Token 获取方式

学生 demo 账号：

```text
account: demo_student
password: demo123456
```

获取 token：

```bash
TOKEN=$(curl -fsS -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"account":"demo_student","password":"demo123456"}' \
  | jq -r '.token')
```

后续请求带：

```bash
-H "Authorization: Bearer $TOKEN"
```

本次验证未在报告中回显 token。

## 4. 闭环前状态

学生账号验证：

```json
{
  "userId": "demo-student",
  "username": "demo_student",
  "role": "STUDENT"
}
```

闭环前数据：

| 指标 | 数量 |
| --- | ---: |
| 已加入成长机会 | 0 |
| 作品集证据 / 成就记录 | 3 |
| 成长标签 | 0 |
| 能力状态 | 0 |
| 能力评分结果 | 0 |
| Agent Run | 0 |
| Badcase | 0 |

说明：当前学生账号一开始没有已加入的成长机会。本次验证通过推荐结果新加入了一个成长机会。

## 5. 推荐验证

请求：

```text
POST /api/ai/event-recommendations
```

需求文本：

```text
我想找一个适合大学生的 AI 产品方向机会，最好线上可参与，并能沉淀作品集成果
```

返回结果：

| 字段 | 值 |
| --- | --- |
| 推荐数量 | 5 |
| 首位推荐 | `AI 产品实习生 4 周项目制体验` |
| 首位推荐 `eventId` | 6 |
| 首位推荐分数 | 92 |

推荐候选包括：

1. `AI 产品实习生 4 周项目制体验`
2. `两页式求职作品集项目冲刺`
3. `中文语料数据标注与质检协作`
4. `21 天个人知识库搭建课程项目`
5. `LLM 论文复现实验小组`

注意：后端推荐响应中的 `message` 仍是旧文案：

```text
已按需求、学生画像、活动证据和 MCP 工具上下文完成排序。
```

这不影响闭环运行。前端展示层已在上一轮 UI 打磨中改为新文案，但后端响应本身尚未改造。

## 6. 加入计划验证

请求：

```text
POST /api/reservations
```

请求体：

```json
{"eventId":6}
```

返回关键结果：

```json
{
  "reservationId": 2,
  "status": "RESERVED",
  "eventId": 6,
  "title": "AI 产品实习生 4 周项目制体验",
  "hasQrToken": true
}
```

加入后：

```text
activeReservations=1
```

结论：可以通过推荐结果加入计划，并生成签到凭证 `qrToken`。

## 7. 签到完成验证

请求：

```text
POST /api/reservations/scan-complete
```

请求体：

```json
{"qrToken":"<从 /api/reservations 返回的 qrToken>"}
```

返回关键结果：

```json
{
  "reservationId": 2,
  "status": "COMPLETED",
  "eventId": 6,
  "title": "AI 产品实习生 4 周项目制体验"
}
```

完成后：

```text
activeReservations=0
summary.completedCount=4
```

说明：完成后该预约不再出现在“已加入”列表，因为 `/api/reservations` 只返回 `RESERVED` 状态；完成记录进入作品集证据/成长记录。

## 8. 作品集证据验证

闭环前：

```text
achievement totalElements=3
```

签到完成后：

```text
achievement totalElements=4
```

最新作品集证据：

```json
{
  "id": 5,
  "title": "AI 产品实习生 4 周项目制体验",
  "sourceType": "EVENT",
  "category": "企业",
  "completedAt": "2026-07-02T06:01:39.999760Z"
}
```

数据库确认：

```text
completed_event_6_records=1
```

结论：作品集证据页不是从 0 到 1，因为 demo 学生已有 3 条种子成就；本次验证确认它从 3 到 4，且新增记录就是本轮完成的成长机会。

## 9. 成长标签与能力档案验证

异步任务在第一次轮询时已经完成：

```text
poll=1 tags=2 states=1 results=1
```

成长标签：

```json
[
  {
    "name": "AI Agent 学习",
    "score": 5,
    "evidenceCount": 1
  },
  {
    "name": "调研分析",
    "score": 5,
    "evidenceCount": 1
  }
]
```

能力状态：

```json
[
  {
    "dimension": "调研分析",
    "abilityScore": 0.6617,
    "experienceScore": 1.8974,
    "rank": "UNRATED"
  }
]
```

能力评分结果：

```json
[
  {
    "achievementRecordId": 5,
    "dimension": "调研分析",
    "status": "REVIEW_REQUIRED",
    "verifiedExperienceGain": 1.8974,
    "newAbilityScore": 0.6617
  }
]
```

数据库确认：

```text
ability_results_record_5=1
```

结论：完成成长机会后，成长标签和能力档案均发生变化。能力评分结果状态为 `REVIEW_REQUIRED`，表示后续可以进入 Judge 验证，不阻断 MVP 闭环。

## 10. Agent Trace 与 Badcase 验证

本次闭环产生 3 个 Agent Run：

| Run ID | 类型 | 状态 | 目标 |
| --- | --- | --- | --- |
| 4 | `EVENT_RECOMMENDATION` | `SUCCEEDED` | AI 产品方向成长机会推荐 |
| 5 | `GROWTH_TAG_EXTRACTION` | `SUCCEEDED` | `AI 产品实习生 4 周项目制体验` |
| 6 | `ABILITY_EVIDENCE_ASSESSMENT` | `SUCCEEDED` | 评估成长证据 |

推荐 Trace 详情：

| 指标 | 值 |
| --- | --- |
| Step 数 | 8 |
| Artifact 数 | 4 |

推荐 Trace 步骤：

1. `PROFILE_MEMORY`
2. `MCP_CONTEXT`
3. `QUERY_REWRITE`
4. `RETRIEVAL`
5. `HISTORY_LOAD`
6. `LLM_RECOMMENDATION`
7. `RULE_FALLBACK`
8. `RESPONSE_BUILD`

能力评估 Trace 步骤：

1. `EVIDENCE_SNAPSHOT`
2. `EVIDENCE_EXTRACTION`
3. `EVIDENCE_VALIDATION`
4. `DETERMINISTIC_SCORING`

Badcase：

```text
GET /api/ai/bad-cases -> 200
count=0
```

本次未调用 `POST /api/ai/bad-cases` 创建测试 badcase，原因是当前没有真实推荐失败样本，避免污染 badcase 语料。列表接口和前端所需读取路径可用。

## 11. 中断点与风险

本次核心闭环没有中断，但发现以下风险：

1. 后端推荐 `message` 仍残留旧文案“活动证据”和“MCP 工具上下文”。
   - 影响：API 直出时仍有旧术语；前端展示层已做新文案覆盖。
   - 最小修复建议：后续在后端 `AiService` 的响应文案中统一为“已根据你的目标、当前能力、时间地点和机会证据完成排序”。

2. demo 学生已有 3 条历史成就，因此作品集证据不是从 0 到 1。
   - 影响：演示“从 0 到 1”时需要新学生账号或清洁数据库。
   - 最小修复建议：新增一个专用于闭环演示的空白学生种子账号，或在测试报告中使用“从 N 到 N+1”作为验收口径。

3. 能力评分结果为 `REVIEW_REQUIRED`。
   - 影响：能力状态已生成，但更完整的“能力等级确认”需要 Judge 流程继续验证。
   - 最小修复建议：把 MVP 演示分为“完成后生成能力状态”和“Judge 进一步确认等级”两个层级，不把 Judge 作为第一阶段必经路径。

4. Badcase 未做写入测试。
   - 影响：已确认列表接口可用，但未验证创建新 badcase。
   - 最小修复建议：等出现真实推荐失败样本后，用前端反馈按钮或 `POST /api/ai/bad-cases` 写入真实 badcase，避免人为制造无效样本。

## 12. 最终判断

MVP 主闭环可用：

```text
成长机会推荐
-> 加入计划
-> 签到完成
-> 作品集证据新增
-> 成长标签生成
-> 能力状态更新
-> Agent Trace 可追踪
```

当前不需要修改代码即可完成本地演示。后续最小改造重点不是闭环修复，而是统一后端推荐响应文案、准备空白演示账号，以及补一条真实 Badcase 写入验证样本。
