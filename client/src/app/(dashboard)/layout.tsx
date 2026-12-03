import { cookies } from "next/headers";

import AppSidebar from "@/components/layout/AppSidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { InspectorProvider } from "@/contexts/InspectorContext";
import { ProductEditorProvider } from "@/contexts/ProductEditorContext";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // shadcn SidebarProvider가 접힘 상태를 저장하는 쿠키. 새로고침 시 깜빡임 방지용.
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false";

  return (
    <InspectorProvider>
      <ProductEditorProvider>
        <SidebarProvider defaultOpen={defaultOpen} className="h-svh overflow-hidden">
          <AppSidebar />
          <SidebarInset className="min-w-0 overflow-hidden">{children}</SidebarInset>
        </SidebarProvider>
      </ProductEditorProvider>
    </InspectorProvider>
  );
}
