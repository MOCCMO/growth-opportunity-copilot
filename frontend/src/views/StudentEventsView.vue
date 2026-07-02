<script setup lang="ts">
import {
  Bot,
  ChevronLeft,
  ChevronRight,
  Filter,
  LayoutList,
  LoaderCircle,
  MapPin,
  MessageSquareText,
  RefreshCw,
  Route,
  Search,
  Send,
  Sparkles,
  WandSparkles,
  X
} from "@lucide/vue";
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";

import { eventsApi } from "@/api/events";
import EventCard from "@/components/events/EventCard.vue";
import PlanDialog from "@/components/events/PlanDialog.vue";
import { ApiError } from "@/api/client";
import type {
  EventItem,
  RecommendedEvent,
  RecommendedPlan,
  ToolContextRequest
} from "@/types/events";

type AiMode = "events" | "plans";
type MobilePane = "browse" | "assistant";

interface AiMessage {
  id: number;
  role: "user" | "assistant";
  text: string;
}

interface RecommendationFact {
  label: string;
  value: string;
}

const router = useRouter();
const categories = ["全部", "公益", "企业", "校内", "线上", "研究", "文化"];
const quickNeeds = ["想找适合大二的实习准备机会", "想提升 Agent 项目能力", "想把竞赛经历转成作品集成果"];
const pageSize = 6;

const events = ref<EventItem[]>([]);
const keyword = ref("");
const appliedKeyword = ref("");
const category = ref("全部");
const benefitType = ref("");
const location = ref("");
const filtersOpen = ref(false);
const loadingEvents = ref(true);
const eventError = ref("");
const currentPage = ref(1);

const followedOrganizations = ref<string[]>([]);
const reservedEventIds = ref<number[]>([]);
const followingOrganization = ref("");
const reservingEventId = ref<number | null>(null);
const actionNotice = ref("");

const mobilePane = ref<MobilePane>("browse");
const aiMode = ref<AiMode>("events");
const aiNeed = ref("");
const aiLoading = ref(false);
const aiError = ref("");
const aiMessage = ref("");
const aiMessages = ref<AiMessage[]>([
  {
    id: 1,
    role: "assistant",
    text: "告诉我你的目标、可用时间、地点偏好或当前能力基础。我会把分散机会转化为可执行成长路径。"
  }
]);
const recommendedEvents = ref<RecommendedEvent[]>([]);
const recommendedPlans = ref<RecommendedPlan[]>([]);
const planDialogOpen = ref(false);
const importingPlan = ref(false);
const importMessage = ref("");
let messageSequence = 2;
let noticeTimer: ReturnType<typeof setTimeout> | undefined;
const sortedRecommendationMessage = "已根据你的目标、当前能力、时间地点和机会证据完成排序。";

const totalPages = computed(() => Math.max(1, Math.ceil(events.value.length / pageSize)));
const pagedEvents = computed(() => {
  const start = (currentPage.value - 1) * pageSize;
  return events.value.slice(start, start + pageSize);
});
const resultRange = computed(() => {
  if (!events.value.length) {
    return "0 个结果";
  }
  const start = (currentPage.value - 1) * pageSize + 1;
  const end = Math.min(currentPage.value * pageSize, events.value.length);
  return `${start}-${end} / ${events.value.length}`;
});
const hasActiveFilters = computed(
  () => Boolean(appliedKeyword.value || category.value !== "全部" || benefitType.value || location.value)
);

onMounted(async () => {
  await Promise.all([loadEvents(), loadRelationshipState()]);
});

async function loadEvents() {
  loadingEvents.value = true;
  eventError.value = "";
  try {
    events.value = await eventsApi.search({
      keyword: appliedKeyword.value,
      category: category.value === "全部" ? "" : category.value,
      benefitType: benefitType.value,
      location: location.value
    });
    currentPage.value = 1;
  } catch (error) {
    eventError.value = errorMessage(error, "成长机会加载失败");
  } finally {
    loadingEvents.value = false;
  }
}

async function loadRelationshipState() {
  try {
    const [follows, reservations] = await Promise.all([
      eventsApi.follows(),
      eventsApi.reservations()
    ]);
    followedOrganizations.value = follows.map((item) => item.organizationName);
    reservedEventIds.value = reservations.map((item) => item.event.id);
  } catch {
    showNotice("关注与加入状态暂时未能同步");
  }
}

async function applySearch() {
  appliedKeyword.value = keyword.value.trim();
  await loadEvents();
}

async function selectCategory(nextCategory: string) {
  category.value = nextCategory;
  await loadEvents();
}

async function clearFilters() {
  keyword.value = "";
  appliedKeyword.value = "";
  category.value = "全部";
  benefitType.value = "";
  location.value = "";
  await loadEvents();
}

function changePage(nextPage: number) {
  currentPage.value = Math.min(Math.max(nextPage, 1), totalPages.value);
  document.querySelector(".events-search-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function isFollowed(event: EventItem) {
  return followedOrganizations.value.includes(event.organizationName);
}

function isReserved(event: EventItem) {
  return reservedEventIds.value.includes(event.id);
}

async function toggleFollow(event: EventItem) {
  if (followingOrganization.value) {
    return;
  }
  followingOrganization.value = event.organizationName;
  try {
    if (isFollowed(event)) {
      await eventsApi.unfollow(event.organizationName);
      followedOrganizations.value = followedOrganizations.value.filter(
        (item) => item !== event.organizationName
      );
      showNotice(`已取消关注 ${event.organizationName}`);
    } else {
      await eventsApi.follow(event.organizationName);
      followedOrganizations.value = [...followedOrganizations.value, event.organizationName];
      showNotice(`已关注 ${event.organizationName}`);
    }
  } catch (error) {
    showNotice(errorMessage(error, "关注操作失败"));
  } finally {
    followingOrganization.value = "";
  }
}

async function reserve(event: EventItem) {
  if (isReserved(event) || reservingEventId.value !== null) {
    return;
  }
  reservingEventId.value = event.id;
  try {
    await eventsApi.reserve(event.id);
    reservedEventIds.value = [...reservedEventIds.value, event.id];
    showNotice(`已加入「${event.title}」的行动计划`);
  } catch (error) {
    showNotice(errorMessage(error, "加入计划失败"));
  } finally {
    reservingEventId.value = null;
  }
}

function setQuickNeed(text: string) {
  aiNeed.value = text;
}

async function submitAi() {
  const need = aiNeed.value.trim();
  if (!need || aiLoading.value) {
    return;
  }

  aiMessages.value.push({ id: messageSequence++, role: "user", text: need });
  aiNeed.value = "";
  aiLoading.value = true;
  aiError.value = "";
  aiMessage.value = "";
  importMessage.value = "";

  try {
    if (aiMode.value === "events") {
      const response = await eventsApi.recommendEvents({
        need,
        category: category.value === "全部" ? "" : category.value,
        benefitType: benefitType.value,
        location: location.value,
        toolContext: buildToolContext()
      });
      recommendedEvents.value = response.recommendations ?? [];
      aiMessage.value = recommendedEvents.value.length
        ? sortedRecommendationMessage
        : response.message || `找到 ${recommendedEvents.value.length} 个匹配机会`;
      aiMessages.value.push({
        id: messageSequence++,
        role: "assistant",
        text:
          recommendedEvents.value.length > 0
            ? `我筛出了 ${recommendedEvents.value.length} 个高相关成长机会，${sortedRecommendationMessage}`
            : "这一轮没有足够匹配的成长机会。你可以补充时间、地点或能力方向，我会继续沿用当前对话。"
      });
    } else {
      const response = await eventsApi.recommendPlans({
        goal: need,
        horizonDays: 21,
        intensity: "normal",
        location: location.value,
        toolContext: buildToolContext()
      });
      recommendedPlans.value = response.plans ?? [];
      aiMessage.value = response.message || `生成 ${recommendedPlans.value.length} 份成长路径`;
      aiMessages.value.push({
        id: messageSequence++,
        role: "assistant",
        text:
          recommendedPlans.value.length > 0
            ? `我让规划、日程检查和 Critic 协作生成了 ${recommendedPlans.value.length} 份成长路径，你可以比较后选择一份写入日程。`
            : "这次没有生成可执行成长路径，请把目标、周期或能力基础描述得更具体一些。"
      });
      planDialogOpen.value = recommendedPlans.value.length > 0;
    }
  } catch (error) {
    aiError.value = errorMessage(error, "AI 服务暂时不可用");
    aiMessages.value.push({
      id: messageSequence++,
      role: "assistant",
      text: aiError.value
    });
  } finally {
    aiLoading.value = false;
  }
}

async function importPlan(plan: RecommendedPlan) {
  importingPlan.value = true;
  importMessage.value = "";
  try {
    const response = await eventsApi.importPlan(
      plan,
      aiMessages.value.filter((item) => item.role === "user").at(-1)?.text ?? plan.summary
    );
    importMessage.value = `已写入 ${response.importedCount} 个日程${
      response.skippedCount ? `，跳过 ${response.skippedCount} 个` : ""
    }`;
  } catch (error) {
    importMessage.value = errorMessage(error, "写入日程失败");
  } finally {
    importingPlan.value = false;
  }
}

function buildToolContext(): ToolContextRequest {
  return {
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Tokyo",
    clientNow: new Date().toISOString(),
    locationText: location.value.trim()
  };
}

function formatOpportunityCopy(text: string) {
  return text
    .replace(/活动证据/g, "机会证据")
    .replace(/活动/g, "机会")
    .replace(/事件/g, "机会")
    .trim();
}

function formatRecommendationEvidence(evidence: string) {
  const normalized = formatOpportunityCopy(evidence)
    .replace(/^匹配(?:点|证据|依据)[：:]\s*/, "")
    .replace(/^evidence[：:]\s*/i, "")
    .replace(/[;；]\s*/g, "、")
    .replace(/\s*,\s*/g, "、")
    .trim();
  return normalized ? `匹配依据：${normalized}` : "匹配依据：与当前目标和机会条件匹配";
}

function skillItems(event: EventItem) {
  return (event.skill ?? "")
    .split(/[,，、/]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function extractContentField(content: string, label: string) {
  const pattern = new RegExp(`${label}[：:]\\s*([^。；;\\n]+)`);
  return pattern.exec(content)?.[1]?.trim() ?? "";
}

function dateRangeLabel(event: EventItem) {
  const formatter = new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  });
  return `${formatter.format(new Date(event.startTime))} - ${formatter.format(new Date(event.endTime))}`;
}

function cycleLabel(event: EventItem) {
  const minutes = Math.max(0, Math.round(
    (new Date(event.endTime).getTime() - new Date(event.startTime).getTime()) / 60000
  ));
  if (minutes >= 24 * 60) {
    const days = Math.ceil(minutes / (24 * 60));
    if (days >= 7) {
      return `项目周期：${Math.max(1, Math.round(days / 7))} 周`;
    }
    return `项目周期：${days} 天`;
  }
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return rest ? `项目时长：${hours} 小时 ${rest} 分钟` : `项目时长：${hours} 小时`;
  }
  return `项目时长：${minutes} 分钟`;
}

function moneyLabel(event: EventItem) {
  if (event.moneyAmount === null || event.moneyAmount === undefined) {
    return "";
  }
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "CNY",
    maximumFractionDigits: 0
  }).format(event.moneyAmount);
}

function recommendationFacts(event: EventItem): RecommendationFact[] {
  const skills = skillItems(event);
  const growthPath = extractContentField(event.content, "成长路径");
  const capacity = extractContentField(event.content, "容量");
  const reward = moneyLabel(event);
  return [
    { label: "机会名称", value: event.title },
    { label: "发布方", value: event.organizationName },
    { label: "时间", value: dateRangeLabel(event) },
    { label: "地点", value: event.location },
    { label: "类型", value: event.category },
    { label: "成长收益", value: event.benefitType },
    { label: "技能标签", value: skills.length ? skills.join("、") : "未标注" },
    { label: "成长路径", value: growthPath || "机会描述中未单独标注" },
    { label: "容量", value: capacity || "未明确" },
    { label: "报酬", value: reward || "未标注" }
  ];
}

function confirmationItems(event: EventItem) {
  const skills = skillItems(event);
  const capacity = extractContentField(event.content, "容量");
  return [
    `请确认 ${dateRangeLabel(event)} 是否与你的课程、考试、实习或其他安排冲突。`,
    `请确认你是否接受「${event.location}」的参与方式，线上、线下或混合安排以发布方说明为准。`,
    skills.length
      ? `请确认你是否具备 ${skills.slice(0, 3).join("、")} 的基础，或愿意在开始前补齐。`
      : "请确认该机会是否有未写明的前置能力要求。",
    `请确认你是否愿意投入${cycleLabel(event).replace(/^项目(?:周期|时长)：/, "")}的时间。`,
    capacity
      ? `请确认「容量：${capacity}」是否仍有名额，最终以发布方确认为准。`
      : "请确认发布方是否仍有可加入名额。"
  ];
}

function uniqueLimited(items: string[], limit = 4) {
  return [...new Set(items.map((item) => item.trim()).filter(Boolean))].slice(0, limit);
}

function abilityBenefitItems(recommendation: RecommendedEvent) {
  const text = `${recommendation.event.title} ${recommendation.event.content} ${recommendation.event.skill ?? ""} ${recommendation.evidence.join(" ")}`;
  const benefits: string[] = [];
  if (/AI|LLM|Agent|Prompt|自动化|RAG/i.test(text)) benefits.push("AI 工具实践与问题拆解");
  if (/产品|PRD|用户|访谈|竞品|需求/.test(text)) benefits.push("产品分析与用户研究");
  if (/数据|SQL|清洗|可视化|notebook|标注|质检/.test(text)) benefits.push("数据分析与质量意识");
  if (/作品集|复盘|报告|表达|答辩|演示|写作/.test(text)) benefits.push("作品集表达与复盘能力");
  if (/开源|GitHub|PR|前端|测试|代码/.test(text)) benefits.push("工程协作与交付能力");
  if (/论文|实验|复现|研究/.test(text)) benefits.push("研究阅读与实验复现");
  skillItems(recommendation.event).slice(0, 2).forEach((skill) => benefits.push(`${skill} 相关实践`));
  return uniqueLimited(benefits.length ? benefits : [`${recommendation.event.category}相关实践能力`]);
}

function portfolioOutputItems(event: EventItem) {
  const text = `${event.title} ${event.content} ${event.skill ?? ""}`;
  const outputs: string[] = [];
  if (/PRD/i.test(text)) outputs.push("PRD 片段");
  if (/用户访谈|访谈/.test(text)) outputs.push("用户访谈记录");
  if (/复盘/.test(text)) outputs.push("复盘报告");
  if (/作品集/.test(text)) outputs.push("作品集案例");
  if (/notebook/i.test(text)) outputs.push("数据分析 notebook");
  if (/代码仓库|仓库/.test(text)) outputs.push("代码仓库");
  if (/\bPR\b|pull request|开源/i.test(text)) outputs.push("开源协作记录");
  if (/报告/.test(text)) outputs.push("分析报告");
  if (/演示文稿|答辩/.test(text)) outputs.push("答辩演示文稿");
  if (/行动计划/.test(text)) outputs.push("行动计划");
  if (/质检|标注/.test(text)) outputs.push("质检样例表");
  return uniqueLimited(outputs.length ? outputs : [extractContentField(event.content, "成长路径") || "完成记录与个人复盘"], 5);
}

function actionItems(recommendation: RecommendedEvent) {
  const outputs = portfolioOutputItems(recommendation.event).slice(0, 2).join("、");
  return [
    "加入计划后，系统会生成签到凭证并同步到日程。",
    "关注发布方，后续继续跟进同类成长机会。",
    "需要多步安排时，可以切到“生成路径”模式规划行动顺序。",
    outputs ? `完成后把 ${outputs} 沉淀为作品集证据。` : "完成后补充“做了什么、学到了什么”，沉淀为作品集证据。"
  ];
}

function showNotice(message: string) {
  actionNotice.value = message;
  if (noticeTimer) {
    clearTimeout(noticeTimer);
  }
  noticeTimer = setTimeout(() => {
    actionNotice.value = "";
  }, 2800);
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError || error instanceof Error ? error.message : fallback;
}
</script>

<template>
  <section class="events-workspace">
    <div class="events-mobile-switch" aria-label="成长机会页面视图">
      <button type="button" :class="{ 'is-active': mobilePane === 'browse' }" @click="mobilePane = 'browse'">
        <LayoutList :size="18" />
        浏览机会
      </button>
      <button
        type="button"
        :class="{ 'is-active': mobilePane === 'assistant' }"
        @click="mobilePane = 'assistant'"
      >
        <Sparkles :size="18" />
        路径助手
      </button>
    </div>

    <section class="events-search-panel" :class="{ 'mobile-hidden': mobilePane !== 'browse' }">
      <header class="events-section-heading">
        <div>
          <p class="eyebrow">Growth Opportunities</p>
          <h2>发现适合你的成长机会</h2>
          <span>把分散机会转化为可执行成长路径，所有推荐仍来自数据库中的真实机会。</span>
        </div>
        <button class="events-refresh-button" type="button" title="刷新成长机会" @click="loadEvents">
          <RefreshCw :class="{ spin: loadingEvents }" :size="18" />
        </button>
      </header>

      <form class="events-search-bar" @submit.prevent="applySearch">
        <Search :size="20" />
        <input v-model="keyword" type="search" placeholder="搜索机会、发布方、地点或能力方向" />
        <button v-if="keyword" class="search-clear-button" type="button" title="清空" @click="keyword = ''">
          <X :size="17" />
        </button>
        <button class="events-search-submit" type="submit">搜索</button>
      </form>

      <div class="events-filter-row">
        <div class="events-category-tabs">
          <button
            v-for="item in categories"
            :key="item"
            type="button"
            :class="{ 'is-active': category === item }"
            @click="selectCategory(item)"
          >
            {{ item }}
          </button>
        </div>
        <button
          class="events-filter-toggle"
          type="button"
          :class="{ 'is-active': filtersOpen || benefitType || location }"
          @click="filtersOpen = !filtersOpen"
        >
          <Filter :size="17" />
          筛选
        </button>
      </div>

      <Transition name="menu">
        <div v-if="filtersOpen" class="events-extra-filters">
          <label>
            <span>成长收益</span>
            <select v-model="benefitType" @change="loadEvents">
              <option value="">全部收益</option>
              <option value="技能经验">技能经验</option>
              <option value="金钱报酬">金钱报酬</option>
              <option value="两者都有">两者都有</option>
            </select>
          </label>
          <label>
            <span>地点</span>
            <div>
              <MapPin :size="16" />
              <input v-model="location" placeholder="例如：大阪、线上" @keyup.enter="loadEvents" />
            </div>
          </label>
          <button type="button" @click="loadEvents">应用筛选</button>
          <button v-if="hasActiveFilters" class="clear-filter-button" type="button" @click="clearFilters">
            清除
          </button>
        </div>
      </Transition>

      <div class="events-result-summary">
        <span>{{ resultRange }}</span>
        <p v-if="hasActiveFilters">
          当前结果已按你的筛选收窄
          <button type="button" @click="clearFilters">恢复全部</button>
        </p>
      </div>

      <div v-if="loadingEvents" class="events-loading-state">
        <LoaderCircle class="spin" :size="24" />
        <span>正在读取可参与成长机会</span>
      </div>
      <div v-else-if="eventError" class="events-empty-state">
        <h3>成长机会暂时没有加载出来</h3>
        <p>{{ eventError }}</p>
        <button type="button" @click="loadEvents">重新加载</button>
      </div>
      <div v-else-if="!events.length" class="events-empty-state">
        <Search :size="28" />
        <h3>没有找到匹配成长机会</h3>
        <p>换一个关键词，或者放宽分类、收益和地点条件。</p>
        <button type="button" @click="clearFilters">查看全部机会</button>
      </div>
      <div v-else class="events-result-list">
        <EventCard
          v-for="event in pagedEvents"
          :key="event.id"
          :event="event"
          :followed="isFollowed(event)"
          :reserved="isReserved(event)"
          :following="followingOrganization === event.organizationName"
          :reserving="reservingEventId === event.id"
          @follow="toggleFollow"
          @reserve="reserve"
        />
      </div>

      <nav v-if="totalPages > 1" class="events-pagination" aria-label="成长机会分页">
        <button type="button" :disabled="currentPage === 1" @click="changePage(currentPage - 1)">
          <ChevronLeft :size="17" />
          上一页
        </button>
        <span>{{ currentPage }} / {{ totalPages }}</span>
        <button type="button" :disabled="currentPage === totalPages" @click="changePage(currentPage + 1)">
          下一页
          <ChevronRight :size="17" />
        </button>
      </nav>
    </section>

    <aside class="events-ai-panel" :class="{ 'mobile-hidden': mobilePane !== 'assistant' }">
      <header class="ai-panel-heading">
        <div>
          <span class="ai-heading-icon"><Bot :size="22" /></span>
          <div>
            <p class="eyebrow">Growth Copilot</p>
            <h2>能力路径助手</h2>
          </div>
        </div>
        <span class="ai-online-state">在线</span>
      </header>

      <div class="ai-mode-switch">
        <button type="button" :class="{ 'is-active': aiMode === 'events' }" @click="aiMode = 'events'">
          <WandSparkles :size="17" />
          推荐机会
        </button>
        <button type="button" :class="{ 'is-active': aiMode === 'plans' }" @click="aiMode = 'plans'">
          <Route :size="17" />
          生成路径
        </button>
      </div>

      <div class="ai-conversation" aria-live="polite">
        <div
          v-for="message in aiMessages"
          :key="message.id"
          class="ai-message"
          :class="`is-${message.role}`"
        >
          <MessageSquareText v-if="message.role === 'assistant'" :size="16" />
          <p>{{ message.text }}</p>
        </div>
        <div v-if="aiLoading" class="ai-message is-assistant is-loading">
          <LoaderCircle class="spin" :size="17" />
          <p>{{ aiMode === "events" ? "正在理解需求并检索成长机会…" : "多个 Agent 正在协作规划成长路径…" }}</p>
        </div>
      </div>

      <div v-if="aiMessages.length === 1" class="ai-quick-needs">
        <button v-for="need in quickNeeds" :key="need" type="button" @click="setQuickNeed(need)">
          {{ need }}
        </button>
      </div>

      <div class="ai-composer">
        <textarea
          v-model="aiNeed"
          rows="3"
          :placeholder="
            aiMode === 'events'
              ? '例如：想找适合转码准备的线上项目机会'
              : '例如：21 天提升 Java 项目设计能力，并形成作品集'
          "
          @keydown.ctrl.enter.prevent="submitAi"
          @keydown.meta.enter.prevent="submitAi"
        ></textarea>
        <button type="button" title="发送需求" :disabled="!aiNeed.trim() || aiLoading" @click="submitAi">
          <Send :size="19" />
        </button>
      </div>

      <div v-if="aiMessage || aiError" class="ai-response-meta" :class="{ 'is-error': aiError }">
        {{ aiError || aiMessage }}
      </div>

      <section v-if="aiMode === 'events' && recommendedEvents.length" class="ai-recommendation-results">
        <header>
          <strong>推荐成长机会</strong>
          <span>{{ recommendedEvents.length }} 个</span>
        </header>
        <article v-for="recommendation in recommendedEvents" :key="recommendation.event.id">
          <div class="ai-recommendation-title">
            <div>
              <span>{{ recommendation.event.category }}</span>
              <h3>{{ recommendation.event.title }}</h3>
            </div>
            <strong>{{ recommendation.score }}</strong>
          </div>
          <p>事实边界提示：以下事实只来自数据库机会字段；匹配依据来自推荐理由和 evidence；待确认项需要你或发布方进一步确认。</p>

          <section>
            <h4>事实依据</h4>
            <dl>
              <template v-for="fact in recommendationFacts(recommendation.event)" :key="fact.label">
                <dt>{{ fact.label }}</dt>
                <dd>{{ fact.value }}</dd>
              </template>
            </dl>
          </section>

          <section>
            <h4>模型判断</h4>
            <p>{{ formatOpportunityCopy(recommendation.reason) || "基于当前目标和候选机会信息生成的适配判断。" }}</p>
          </section>

          <section v-if="recommendation.evidence?.length">
            <h4>匹配依据</h4>
            <ul>
              <li v-for="evidence in recommendation.evidence" :key="evidence">
                {{ formatRecommendationEvidence(evidence) }}
              </li>
            </ul>
          </section>

          <section>
            <h4>待确认项</h4>
            <ul>
              <li v-for="item in confirmationItems(recommendation.event)" :key="item">{{ item }}</li>
            </ul>
          </section>

          <section>
            <h4>能力收益</h4>
            <ul>
              <li v-for="item in abilityBenefitItems(recommendation)" :key="item">可能提升：{{ item }}</li>
            </ul>
          </section>

          <section>
            <h4>可转化成果</h4>
            <ul>
              <li v-for="item in portfolioOutputItems(recommendation.event)" :key="item">{{ item }}</li>
            </ul>
          </section>

          <section>
            <h4>行动建议</h4>
            <ul>
              <li v-for="item in actionItems(recommendation)" :key="item">{{ item }}</li>
            </ul>
          </section>

          <div class="ai-recommendation-actions">
            <button type="button" @click="toggleFollow(recommendation.event)">
              {{ isFollowed(recommendation.event) ? "已关注" : "关注发布方" }}
            </button>
            <button
              type="button"
              :disabled="isReserved(recommendation.event)"
              @click="reserve(recommendation.event)"
            >
              {{ isReserved(recommendation.event) ? "已加入" : "加入计划" }}
            </button>
          </div>
        </article>
      </section>

      <section v-if="aiMode === 'plans' && recommendedPlans.length" class="ai-plan-result">
        <div>
          <Route :size="21" />
          <span>
            <strong>{{ recommendedPlans.length }} 份可选成长路径</strong>
            <small>包含机会顺序、行动安排和质量检查</small>
          </span>
        </div>
        <button type="button" @click="planDialogOpen = true">打开路径图</button>
      </section>
    </aside>

    <Transition name="menu">
      <div v-if="actionNotice" class="events-toast">{{ actionNotice }}</div>
    </Transition>

    <PlanDialog
      :open="planDialogOpen"
      :plans="recommendedPlans"
      :importing="importingPlan"
      :import-message="importMessage"
      @close="planDialogOpen = false"
      @import="importPlan"
      @view-schedule="router.push('/student/schedule')"
    />
  </section>
</template>
