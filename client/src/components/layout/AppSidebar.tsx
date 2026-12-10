"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Inbox, Workflow, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { AGENCY_NAME, LABELS } from "@/constants/labels";

const NAV_SECTIONS: {
  label: string;
  items: { href: string; label: string; icon: LucideIcon }[];
}[] = [
  {
    label: "MANAGEMENT",
    items: [{ href: "/products", label: LABELS.products.nav, icon: Inbox }],
  },
  {
    label: "PROMOTION",
    items: [{ href: "/ads", label: LABELS.ads.nav, icon: Workflow }],
  },
];

export default function AppSidebar() {
  const pathname = usePathname();

  return (
    // 접으면 화면 밖으로 완전히 사라짐(shadcn 기본 offcanvas)
    <Sidebar>
      <SidebarHeader>
        <div className="flex items-center gap-2 p-2">
          <p className="min-w-0 flex-1 overflow-hidden leading-snug whitespace-nowrap">
            여행상품
            <br />
            <span className="font-bold">광고 자동화</span> 시스템
          </p>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {NAV_SECTIONS.map(({ label, items }) => (
          <SidebarGroup key={label}>
            <SidebarGroupLabel>{label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {items.map(({ href, label: itemLabel, icon: Icon }) => (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton asChild isActive={pathname.startsWith(href)}>
                      <Link href={href}>
                        <Icon />
                        <span>{itemLabel}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      {/* 위 선 + 여백 8 + 32px 줄 + 여백 8 = 49px. 목록 푸터와 높이를 맞춤 */}
      <SidebarFooter className="border-t">
        <div className="flex h-8 items-center gap-2 px-2">
          <span className="flex-1 truncate font-medium">{AGENCY_NAME}</span>
          {/* TODO: 알림 기능 연결 */}
          <Button variant="ghost" size="icon-sm" aria-label="알림">
            <Bell />
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
