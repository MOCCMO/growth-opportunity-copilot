import { createRouter, createWebHistory, type RouteRecordRaw } from "vue-router";

import { useAuthStore } from "@/stores/auth";
import type { UserRole } from "@/types/auth";
import AuthView from "@/views/AuthView.vue";
import SocialLayout from "@/views/SocialLayout.vue";
import SocialEventsView from "@/views/SocialEventsView.vue";
import SocialOrganizationView from "@/views/SocialOrganizationView.vue";
import SocialPublishView from "@/views/SocialPublishView.vue";
import StudentAchievementsView from "@/views/StudentAchievementsView.vue";
import StudentChallengesView from "@/views/StudentChallengesView.vue";
import StudentCoachView from "@/views/StudentCoachView.vue";
import StudentEventsView from "@/views/StudentEventsView.vue";
import StudentFollowsView from "@/views/StudentFollowsView.vue";
import StudentLayout from "@/views/StudentLayout.vue";
import StudentModulePlaceholder from "@/views/StudentModulePlaceholder.vue";
import StudentReservationsView from "@/views/StudentReservationsView.vue";
import StudentScheduleView from "@/views/StudentScheduleView.vue";
import WorkspacePlaceholder from "@/views/WorkspacePlaceholder.vue";

declare module "vue-router" {
  interface RouteMeta {
    requiresAuth?: boolean;
    guestOnly?: boolean;
    roles?: UserRole[];
    title?: string;
    description?: string;
    section?: string;
  }
}

const studentChildren: RouteRecordRaw[] = [
  ["events", "student-events", "成长机会", "机会发现"],
  ["reservations", "student-reservations", "已加入", "行动管理"],
  ["schedule", "student-schedule", "行动计划", "行动管理"],
  ["challenges", "student-challenges", "成长任务", "行动管理"],
  ["coach", "student-coach", "成长教练", "成长复盘"],
  ["follows", "student-follows", "关注发布方", "机会发现"],
  ["achievements", "student-achievements", "作品集证据", "成长档案"]
].map(([path, name, title, section]) => ({
  path,
  name,
  component:
    path === "events"
      ? StudentEventsView
      : path === "achievements"
        ? StudentAchievementsView
        : path === "reservations"
          ? StudentReservationsView
        : path === "schedule"
          ? StudentScheduleView
          : path === "challenges"
            ? StudentChallengesView
            : path === "coach"
              ? StudentCoachView
              : path === "follows"
                ? StudentFollowsView
        : StudentModulePlaceholder,
  meta: { title, section }
}));

const socialChildren: RouteRecordRaw[] = [
  ["events", "social-events", "机会管理", "查看发布方提交的成长机会及审核状态。"],
  ["publish", "social-publish", "发布成长机会", "提交成长机会信息并进入质量预处理与审核流程。"],
  ["organization", "social-organization", "发布方主页", "维护发布方资料与学生可见信息。"]
].map(([path, name, title, description]) => ({
  path,
  name,
  component:
    path === "events"
      ? SocialEventsView
      : path === "publish"
        ? SocialPublishView
        : SocialOrganizationView,
  meta: { title, description }
}));

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    {
      path: "/",
      name: "root",
      component: WorkspacePlaceholder,
      meta: { title: "Growth Opportunity Copilot" }
    },
    {
      path: "/login",
      name: "login",
      component: AuthView,
      props: { mode: "login" },
      meta: { guestOnly: true, title: "登录" }
    },
    {
      path: "/register",
      name: "register",
      component: AuthView,
      props: { mode: "register" },
      meta: { guestOnly: true, title: "注册" }
    },
    {
      path: "/student",
      component: StudentLayout,
      redirect: "/student/events",
      meta: { requiresAuth: true, roles: ["STUDENT"] },
      children: studentChildren
    },
    {
      path: "/social",
      component: SocialLayout,
      redirect: "/social/events",
      meta: { requiresAuth: true, roles: ["SOCIAL"] },
      children: socialChildren
    },
    {
      path: "/:pathMatch(.*)*",
      name: "not-found",
      component: WorkspacePlaceholder,
      meta: {
        title: "页面不存在",
        description: "这个地址暂时没有对应的功能页面。"
      }
    }
  ]
});

router.beforeEach(async (to) => {
  const authStore = useAuthStore();
  await authStore.initialize();

  if (to.name === "root") {
    return authStore.isAuthenticated ? authStore.homeRoute : "/login";
  }
  if (to.meta.guestOnly && authStore.isAuthenticated) {
    return authStore.homeRoute;
  }
  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return { name: "login", query: { redirect: to.fullPath } };
  }
  if (to.meta.roles?.length && authStore.role && !to.meta.roles.includes(authStore.role)) {
    return authStore.homeRoute;
  }

  document.title = to.meta.title
    ? `${to.meta.title} | Growth Opportunity Copilot`
    : "Growth Opportunity Copilot";
  return true;
});

export default router;
