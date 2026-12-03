import { LucideIcon } from "lucide-react";

// dl 안의 한 항목(div 그룹). children은 라벨 오른쪽에 놓일 dd들, detail은 라벨 아래에 놓일 dd
export function PropertyRow({
  icon: Icon,
  label,
  children,
  detail,
  className = "",
}: {
  icon: LucideIcon;
  label: string;
  children?: React.ReactNode;
  detail?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="flex h-11 items-center gap-1 text-sm">
        <dt className="flex flex-1 items-center gap-2 text-muted-foreground">
          <Icon className="size-4" />
          {label}
        </dt>
        {children}
      </div>
      {detail}
    </div>
  );
}
