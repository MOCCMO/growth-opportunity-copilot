# 第一阶段 MVP 本地运行与数据可见性验证报告

生成日期：2026-07-02

验证目标：确认新增的 `V20` 成长机会样例数据可以被后端迁移、学生端列表、搜索接口和 AI 推荐链路读取。

本次验证遵循约束：不修改后端 Java 业务逻辑、不修改前端业务逻辑、不修改 API 路径、不修改数据库迁移脚本。由于当前本机 shell 环境缺少 Docker、Java Runtime 和 Maven，运行时验证未能完成；本报告记录已完成的静态检查、实际启动错误和最小修复方案。

## 1. Docker Compose 位置

已确认 Compose 文件位于：

```text
backend/docker-compose.yml
```

该 Compose 文件定义了以下服务：

- MySQL 8.4：`localhost:3306`
- Redis 7.4：`localhost:6379`
- RabbitMQ 3.13 Management：`localhost:5672`，管理端口 `15672`
- OpenSearch 2.15：`localhost:9200`

执行命令：

```bash
find . -name 'docker-compose.yml' -o -name 'compose.yml' -o -name 'docker-compose.yaml' -o -name 'compose.yaml'
```

结果：

```text
./backend/docker-compose.yml
```

## 2. 后端启动命令与环境变量要求

后端目录：

```text
backend/
```

推荐本地启动命令：

```bash
cd backend
AI_PROVIDER=mock \
SEARCH_ENABLED=false \
SEARCH_VECTOR_ENABLED=false \
SEARCH_RERANK_ENABLED=false \
mvn spring-boot:run
```

`application.yml` 中的关键默认值：

- `server.port=${SERVER_PORT:8080}`
- `DB_URL=jdbc:mysql://localhost:3306/do_not_miss?...`
- `DB_USERNAME=donotmiss`
- `DB_PASSWORD=donotmiss123`
- `REDIS_HOST=localhost`
- `REDIS_PORT=6379`
- `RABBITMQ_HOST=localhost`
- `RABBITMQ_PORT=5672`
- `RABBITMQ_USERNAME=donotmiss`
- `RABBITMQ_PASSWORD=donotmiss123`
- `AI_PROVIDER=mock`
- `SEARCH_ENABLED=false`
- `SEARCH_VECTOR_ENABLED=false`

因此第一阶段 MVP smoke test 不需要真实 API Key，优先使用 mock AI 与 MySQL fallback 检索。

## 3. V20 迁移脚本静态检查

新增迁移脚本：

```text
backend/src/main/resources/db/migration/V20__seed_growth_opportunity_mvp_data.sql
```

检查结果：

- 当前迁移版本序列已存在 `V1` 到 `V20`，`V20` 是新增成长机会种子数据脚本。
- `V20` 只执行 `INSERT INTO events (...) VALUES ...`，没有新增列、删列、改表名或改约束。
- `V20` 插入 10 条成长机会记录。
- 10 条记录的 `start_time` 和 `end_time` 均晚于当前日期 `2026-07-02`。
- 10 条记录均显式设置 `expired = FALSE`。
- 10 条记录均显式设置 `review_status = 'APPROVED'`。
- 字段覆盖包括：`title`、`content`、`location`、`start_time`、`end_time`、`category`、`skill`、`benefit_type`、容量说明。
- 当前 `events` 表没有独立 `capacity` 列，因此容量写入 `content`，例如 `容量：12 人`。

样例类型覆盖：

| 类型 | 样例标题 |
| --- | --- |
| 实习机会 | AI 产品实习生 4 周项目制体验 |
| 竞赛机会 | 全国大学生数据应用挑战赛组队营 |
| 开源项目 | 开源校园助手 Issue 修复 Sprint |
| 课程项目 | 21 天个人知识库搭建课程项目 |
| 论文复现实验 | LLM 论文复现实验小组 |
| 技能训练任务 | SQL 与数据清洗技能训练任务 |
| 数据标注与质检任务 | 中文语料数据标注与质检协作 |
| AI 工具实践任务 | AI 工具自动化实践工作坊 |
| 作品集项目 | 两页式求职作品集项目冲刺 |
| 校园讲座或训练营 | 校园 AI 职业路径训练营 |

## 4. 本地启动结果

### 4.1 Docker Compose 启动

执行命令：

```bash
cd backend
docker compose up -d
```

结果：

```text
zsh:1: command not found: docker
```

结论：当前 shell 环境没有可用的 Docker CLI，因此无法启动 MySQL、Redis、RabbitMQ 和 OpenSearch。

### 4.2 Java 与 Maven 预检

执行命令：

```bash
java -version
```

结果：

```text
The operation couldn’t be completed. Unable to locate a Java Runtime.
Please visit http://www.java.com for information on installing Java.
```

执行命令：

```bash
command -v mvn
```

结果为空，说明当前 shell 未找到 Maven。

项目内也未发现 Maven Wrapper：

```bash
find backend -maxdepth 2 -name 'mvnw' -o -name 'mvnw.cmd'
```

结果为空。

### 4.3 端口检查

执行命令：

```bash
for port in 3306 6379 5672 9200 8080; do
  nc -z localhost $port >/dev/null 2>&1 && echo "$port open" || echo "$port closed"
done
```

结果：

```text
3306 closed
6379 closed
5672 closed
9200 closed
8080 closed
```

结论：当前没有检测到 MySQL、Redis、RabbitMQ、OpenSearch 或后端服务正在监听。

### 4.4 后端接口探测

执行命令：

```bash
curl -fsS http://localhost:8080/api/events
```

结果：

```text
curl: (7) Failed to connect to localhost port 8080 after 0 ms: Could not connect to server
```

结论：后端未启动，接口验证无法执行。

## 5. Flyway V20 执行验证

运行时验证结果：未完成。

原因：Docker、Java Runtime 和 Maven 均不可用，中间件与 Spring Boot 后端无法启动，因此无法让 Flyway 实际连接数据库并执行到 `V20`。

本次已完成的静态确认：

- `V20__seed_growth_opportunity_mvp_data.sql` 位于 Flyway 默认扫描目录 `backend/src/main/resources/db/migration/`。
- 后端配置 `spring.flyway.locations=classpath:db/migration`。
- 因此在具备 MySQL、Java 21 和 Maven 的环境中启动后端时，Flyway 应按版本顺序执行到 `V20`。

运行环境修复后，建议用以下 SQL 验证：

```sql
SELECT version, description, success
FROM flyway_schema_history
WHERE version = '20';
```

预期结果：

```text
version=20
description=seed growth opportunity mvp data
success=1
```

## 6. /api/events 数据可见性验证

运行时验证结果：未完成。

原因：后端未启动，`http://localhost:8080/api/events` 无法连接。

运行环境修复后，建议执行：

```bash
curl -fsS "http://localhost:8080/api/events?keyword=作品集"
curl -fsS "http://localhost:8080/api/events?keyword=AI"
curl -fsS "http://localhost:8080/api/events?location=线上"
```

预期：

- 返回列表不为空。
- 可以看到 `V20` 中的成长机会，例如：
  - `AI 产品实习生 4 周项目制体验`
  - `开源校园助手 Issue 修复 Sprint`
  - `两页式求职作品集项目冲刺`
- 返回字段中应包含：
  - `expired: false`
  - `reviewStatus: "APPROVED"`

## 7. expired=false 与 review_status=APPROVED 验证

运行时验证结果：未完成。

原因：MySQL 未启动，无法查询数据库。

运行环境修复后，建议执行：

```sql
SELECT title, start_time, end_time, expired, review_status
FROM events
WHERE created_by_user_id = 'seed-growth'
ORDER BY start_time;
```

预期：

- 返回 10 条记录。
- 每条 `expired = 0`。
- 每条 `review_status = 'APPROVED'`。
- 每条 `start_time` 和 `end_time` 均晚于 `2026-07-02`。

## 8. AI 推荐候选验证

运行时验证结果：未完成。

原因：后端未启动，无法登录和调用 `/api/ai/event-recommendations`。

已确认接口和认证方式：

- 登录接口：`POST /api/auth/login`
- demo 学生账号：`demo_student`
- demo 密码：`demo123456`
- 推荐接口：`POST /api/ai/event-recommendations`
- 请求需带：`Authorization: Bearer <token>`

运行环境修复后，建议执行：

```bash
TOKEN=$(curl -fsS \
  -H "Content-Type: application/json" \
  -d '{"account":"demo_student","password":"demo123456"}' \
  http://localhost:8080/api/auth/login \
  | jq -r '.token')

curl -fsS \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -d '{
    "need": "我想找一个能提升 AI 产品能力并沉淀作品集的线上机会",
    "category": "",
    "benefitType": "",
    "location": "线上",
    "toolContext": {
      "timezone": "Asia/Shanghai",
      "clientNow": "2026-07-02T12:00:00+08:00",
      "locationText": "线上"
    }
  }' \
  http://localhost:8080/api/ai/event-recommendations
```

预期：

- `recommendations` 不为空。
- 推荐结果中的 `event.id` 来自真实数据库候选。
- 推荐结果应能命中 `V20` 中的 AI 工具、作品集、开源或课程相关机会。
- 在 mock AI 模式下，不需要真实 API Key。

## 9. 启动失败原因

本次启动失败不是业务代码或 `V20` 迁移脚本错误导致，而是本机运行环境缺少必要工具：

- `docker` 不存在，无法启动 Compose 中间件。
- Java Runtime 不存在，无法运行 Spring Boot。
- `mvn` 不存在，且项目没有 Maven Wrapper。
- 关键端口 `3306/6379/5672/9200/8080` 均未监听。

## 10. 最小修复方案

建议按以下最小顺序修复环境后重跑 smoke test：

1. 安装并启动 Docker Desktop，确认 `docker compose version` 可用。
2. 安装 Java 21，确认 `java -version` 输出 21.x。
3. 安装 Maven，或为项目补充 Maven Wrapper，确认 `mvn -v` 可用。
4. 在 `backend/` 执行：

```bash
docker compose up -d
AI_PROVIDER=mock SEARCH_ENABLED=false SEARCH_VECTOR_ENABLED=false SEARCH_RERANK_ENABLED=false mvn spring-boot:run
```

5. 后端启动后验证：

```bash
curl -fsS http://localhost:8080/api/events?keyword=AI
```

6. 登录 demo 学生账号后调用 `/api/ai/event-recommendations`，验证推荐候选不为空。

## 11. 本次结论

本次完成了配置检查、迁移脚本静态检查和运行环境预检，但未完成 Flyway、`/api/events` 和 AI 推荐接口的运行时验证。

当前可确认：

- `V20` 迁移脚本存在且位于正确 Flyway 目录。
- `V20` 静态内容满足 10 条未来日期、`expired=false`、`review_status=APPROVED` 的成长机会数据要求。
- 本轮没有修改后端 Java 代码、前端业务逻辑、API 路径或数据库迁移脚本。

当前阻塞：

- 当前 shell 环境缺少 Docker、Java Runtime 和 Maven，无法启动依赖与后端服务。
