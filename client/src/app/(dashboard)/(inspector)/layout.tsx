"use client";

import { useInspector } from "@/contexts/InspectorContext";
import InspectorPanel from "@/components/layout/InspectorPanel";

export default function InspectorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { activeTab } = useInspector();

  return (
    <div className="flex h-full">
      <div className={`min-w-88 h-full overflow-auto ${activeTab ? "hidden lg:block lg:flex-1" : "flex-1"}`}>
        {children}
      </div>
      <InspectorPanel />
    </div>
  );
}
