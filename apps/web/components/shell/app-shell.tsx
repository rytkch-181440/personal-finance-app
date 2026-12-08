"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { LogOut } from "lucide-react";
import { getAccessToken, logout } from "@/lib/api/client";
import {
  CalendarDays,
  ChartColumn,
  LayoutDashboard,
  List,
  Plus,
  Tag,
  Upload,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { TopIcon } from "@/components/ui/TopIcon";
import { UmaneyWalker } from "@/components/umaney/UmaneyWalker";

const navItems: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/", label: "ダッシュボード", icon: LayoutDashboard },
  { href: "/entry", label: "記録", icon: Plus },
  { href: "/calendar", label: "カレンダー", icon: CalendarDays },
  { href: "/history", label: "履歴", icon: List },
  { href: "/analytics", label: "分析", icon: ChartColumn },
  { href: "/import", label: "CSV取込", icon: Upload },
  { href: "/categories", label: "カテゴリ設定", icon: Tag },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (pathname === "/login") {
      setReady(true);
      return;
    }
    if (!getAccessToken()) {
      router.replace("/login");
      return;
    }
    setReady(true);
  }, [pathname, router]);

  if (pathname === "/login") {
    return <div className="flex min-h-dvh flex-1 flex-wrap items-start">{children}</div>;
  }
  if (!ready) return null;

  return (
    <div className="flex min-h-dvh items-start bg-page">
      <nav
        aria-label="メイン"
        className="sticky top-0 z-10 flex h-dvh w-[220px] max-w-full shrink-0 flex-col gap-1 self-start overflow-y-auto border-r border-border bg-card px-4 py-6"
      >
        <div className="px-3 pb-5">
          <TopIcon className="h-auto w-full" />
        </div>
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-2.5 rounded-sm px-3 text-sm no-underline",
                active
                  ? "bg-blue-100 font-bold text-blue-700"
                  : "font-medium text-body hover:bg-sunken"
              )}
            >
              <Icon size={20} strokeWidth={2} aria-hidden="true" />
              {label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={logout}
          className="mt-auto flex min-h-11 items-center gap-2.5 rounded-sm px-3 text-sm font-medium text-muted hover:bg-sunken"
        >
          <LogOut size={20} strokeWidth={2} aria-hidden="true" />
          ログアウト
        </button>
      </nav>
      <div className="flex min-w-0 flex-1 flex-wrap items-start">{children}</div>
      <UmaneyWalker />
    </div>
  );
}
