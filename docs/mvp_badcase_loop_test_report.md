# MVP Badcase 反馈闭环验证报告

生成日期：2026-07-02

验证目标：在不修改代码、数据库迁移脚本和 API 路径的前提下，验证用户能否针对一次 AI 推荐提交 Badcase，并关联最近一次 AI 推荐 Agent Run，且 Intake Agent 能生成归因摘要。

## 1. 验证结论

本次使用当前本地运行环境，通过现有登录、Agent Run 和 Badcase API 创建了 1 条受控 Badcase。验证结论如下：

| 验证项 | 结果 | 证据 |
| --- | --- | --- |
| 获取最近 AI 推荐 Agent Run | 通过 | 选中 `EVENT_RECOMMENDATION` run `id=4` |
| 创建 1 条 Badcase | 通过 | `POST /api/ai/bad-cases` 返回 `id=1` |
| 关联推荐 Agent Run | 通过 | Badcase `agentRunId=4`，`runType=EVENT_RECOMMENDATION` |
| 列表接口读取 | 通过 | `GET /api/ai/bad-cases` 返回 `count=1` |
| Intake Agent 归因 | 通过 | Badcase 状态为 `TRIAGED`，有 `rootCauseSummary` |
| Intake Agent Run | 通过 | 生成 `BAD_CASE_INTAKE` run `id=7`，状态 `SUCCEEDED` |
| 数据库入库确认 | 通过 | `agent_bad_cases` 中 `badcase_rows=1` |

总体判断：Badcase 反馈闭环可用。用户反馈可以关联一次真实推荐 Trace，系统会创建 Intake Agent Run，并将归因摘要写回 Badcase。

## 2. 本地环境与登录

后端健康接口：

```text
GET /api/health -> status=ok
```

学生 demo 账号：

```text
account: demo_student
password: demo123456
```

Token 获取方式：

```bash
TOKEN=$(curl -fsS -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"account":"demo_student","password":"demo123456"}' \
  | jq -r '.token')
```

本报告不回显 token。

## 3. 关联的 Agent Run

本次使用最近一次 AI 推荐 Agent Run：

```json
{
  "id": 4,
  "runType": "EVENT_RECOMMENDATION",
  "status": "SUCCEEDED",
  "goal": "我想找一个适合大学生的 AI 产品方向机会，最好线上可参与，并能沉淀作品集成果",
  "outputSummary": "已按需求、学生画像、活动证据和 MCP 工具上下文完成排序。 recommendationCount=5, eventIds=[6, 14, 12, 9, 10]"
}
```

选择理由：

- `runType` 是 `EVENT_RECOMMENDATION`。
- 状态是 `SUCCEEDED`。
- 它来自上一轮 MVP 成长闭环验证中的真实推荐请求。
- 推荐结果绑定真实 `eventId`，包括 `6, 14, 12, 9, 10`。

## 4. 提交的 Badcase

接口：

```text
POST /api/ai/bad-cases
```

请求体：

```json
{
  "agentRunId": 4,
  "sourceType": "USER_FEEDBACK",
  "issueType": "LOW_RELEVANCE",
  "severity": "LOW",
  "pageUrl": "/student/events",
  "moduleKey": "StudentEventsView",
  "userMessage": "推荐解释不够具体：推荐结果只说明关键词匹配，没有清楚区分数据库事实、模型判断、待确认项和可转化成果。",
  "expectedBehavior": "希望推荐解释能明确列出事实依据、模型判断、待确认项、能力收益和作品集成果，并说明这些内容分别来自哪里。",
  "actualBehavior": "最近一次 AI 推荐返回了真实成长机会，但解释主要是关键词匹配，无法直接判断推荐可信边界。"
}
```

说明：当前枚举中没有“推荐解释不够具体”这一独立类型，因此本次用 `LOW_RELEVANCE` 承载“解释不够具体导致推荐可信度不足”的受控反馈，并在 `userMessage` 中写明真实问题。

## 5. 创建结果

创建接口返回：

```json
{
  "id": 1,
  "caseKey": "c8c02dde-9102-4c6a-83ba-925148973691",
  "agentRunId": 4,
  "runType": "EVENT_RECOMMENDATION",
  "issueType": "LOW_RELEVANCE",
  "severity": "LOW",
  "status": "TRIAGED",
  "rootCauseStep": "LLM_RECOMMENDATION",
  "rootCauseSummary": "根据反馈类型和 trace 结构，优先定位到 LLM_RECOMMENDATION 步骤。",
  "relevantArtifactIds": "[5,6,7,8]",
  "agentMemoryCandidate": true,
  "evalCaseCandidate": true
}
```

结论：

- Badcase 创建成功。
- 已关联推荐 Agent Run `id=4`。
- Intake Agent 已完成归因，状态从创建后的 open 流程推进到 `TRIAGED`。
- 系统给出了归因摘要。

## 6. 列表接口验证

接口：

```text
GET /api/ai/bad-cases
```

返回关键结果：

```json
{
  "count": 1,
  "first": {
    "id": 1,
    "caseKey": "c8c02dde-9102-4c6a-83ba-925148973691",
    "agentRunId": 4,
    "runType": "EVENT_RECOMMENDATION",
    "issueType": "LOW_RELEVANCE",
    "severity": "LOW",
    "status": "TRIAGED",
    "rootCauseStep": "LLM_RECOMMENDATION",
    "rootCauseSummary": "根据反馈类型和 trace 结构，优先定位到 LLM_RECOMMENDATION 步骤。",
    "relevantArtifactIds": "[5, 6, 7, 8]"
  }
}
```

结论：Badcase 列表接口可读取这条记录，前端反馈组件所依赖的读取链路可用。

## 7. Intake Agent 验证

创建 Badcase 后系统生成了新的 Agent Run：

```json
{
  "id": 7,
  "runType": "BAD_CASE_INTAKE",
  "status": "SUCCEEDED",
  "goal": "Triage bad case c8c02dde-9102-4c6a-83ba-925148973691",
  "outputSummary": "根据反馈类型和 trace 结构，优先定位到 LLM_RECOMMENDATION 步骤。"
}
```

结论：

- Intake Agent 被触发。
- Intake Agent 成功读取关联 Trace。
- 归因结果写回 Badcase 的 `rootCauseStep` 和 `rootCauseSummary`。

## 8. 数据库只读确认

只读 SQL 验证结果：

```text
badcase_rows=1
case=1|c8c02dde-9102-4c6a-83ba-925148973691|run=4|status=TRIAGED|root=LLM_RECOMMENDATION|summary=根据反馈类型和 trace 结构，优先定位到 LLM_RECOMMENDATION 步骤。
intake_runs=1
```

结论：Badcase 已成功入库；Intake Agent Run 也已入库。

## 9. 风险与最小建议

1. 当前 issue type 没有“推荐解释不够具体”。
   - 影响：只能临时映射到 `LOW_RELEVANCE` 或 `UI_CONFUSION`。
   - 最小建议：后续可新增 `EXPLANATION_TOO_GENERIC` 或在前端文案中把该问题归入“推荐解释不足”。

2. 本次 Intake 使用的是规则归因。
   - 证据：`rootCauseSummary` 为规则归因文本，定位到 `LLM_RECOMMENDATION`。
   - 影响：足以验证 MVP 闭环；更细粒度的解释质量问题，后续可把 `RULE_FALLBACK`、`RESPONSE_BUILD` 或解释生成纳入更细的归因标签。

3. 本次只创建了 1 条受控 Badcase。
   - 这是按本轮要求执行，避免污染 Badcase 数据集。

## 10. 是否修改代码

本次未修改任何代码：

- 未修改前端代码。
- 未修改后端 Java 代码。
- 未修改数据库迁移脚本。
- 未修改 API 路径。

本次唯一新增文件是本验证报告：

```text
docs/mvp_badcase_loop_test_report.md
```
