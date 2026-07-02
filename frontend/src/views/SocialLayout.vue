<script setup lang="ts">
import { Building2, CalendarRange, SquarePen } from "@lucide/vue";

import AppWorkspace, { type WorkspaceNavigationItem } from "@/components/AppWorkspace.vue";

const navigation: WorkspaceNavigationItem[] = [
  { to: "/social/events", label: "机会管理", icon: CalendarRange },
  { to: "/social/publish", label: "发布成长机会", icon: SquarePen },
  { to: "/social/organization", label: "组织主页", icon: Building2 }
];
</script>

<template>
  <AppWorkspace role-label="社会端" :navigation="navigation" />
</template>
