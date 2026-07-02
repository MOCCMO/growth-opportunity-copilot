import {
  Award,
  CalendarDays,
  Compass,
  Flag,
  Heart,
  MessagesSquare,
  TicketCheck,
  type LucideIcon
} from "@lucide/vue";

export interface StudentNavigationItem {
  to: string;
  label: string;
  shortLabel?: string;
  icon: LucideIcon;
}

export interface StudentNavigationGroup {
  label: string;
  items: StudentNavigationItem[];
}

export const studentNavigationGroups: StudentNavigationGroup[] = [
  {
    label: "机会",
    items: [
      { to: "/student/events", label: "成长机会", shortLabel: "机会", icon: Compass },
      { to: "/student/follows", label: "关注发布方", shortLabel: "关注", icon: Heart }
    ]
  },
  {
    label: "行动",
    items: [
      { to: "/student/reservations", label: "已加入", icon: TicketCheck },
      { to: "/student/schedule", label: "行动计划", shortLabel: "计划", icon: CalendarDays },
      { to: "/student/challenges", label: "成长任务", shortLabel: "任务", icon: Flag }
    ]
  },
  {
    label: "成长",
    items: [
      { to: "/student/coach", label: "成长教练", shortLabel: "教练", icon: MessagesSquare },
      { to: "/student/achievements", label: "作品集证据", shortLabel: "证据", icon: Award }
    ]
  }
];

export const studentNavigationItems = studentNavigationGroups.flatMap((group) => group.items);

export const studentMobilePrimaryItems = [
  studentNavigationItems.find((item) => item.to === "/student/events"),
  studentNavigationItems.find((item) => item.to === "/student/schedule"),
  studentNavigationItems.find((item) => item.to === "/student/challenges"),
  studentNavigationItems.find((item) => item.to === "/student/achievements")
].filter((item): item is StudentNavigationItem => Boolean(item));

export const studentMobileMoreItems = studentNavigationItems.filter(
  (item) => !studentMobilePrimaryItems.some((primary) => primary.to === item.to)
);
