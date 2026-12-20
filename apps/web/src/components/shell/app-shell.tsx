import { A, useLocation, useNavigate } from "@solidjs/router";
import {
  CalendarDays,
  ChartColumn,
  LayoutDashboard,
  List,
  LogOut,
  Plus,
  Tag,
  Upload,
  type LucideIcon,
} from "lucide-solid";
import {
  createEffect,
  createSignal,
  For,
  Show,
  type ParentProps,
} from "solid-js";
import { getAccessToken, logout } from "@/lib/api/client";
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

export function AppShell(props: ParentProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [ready, setReady] = createSignal(false);

  createEffect(() => {
    const pathname = location.pathname;
    if (pathname === "/login") {
      setReady(true);
      return;
    }
    if (!getAccessToken()) {
      navigate("/login", { replace: true });
      return;
    }
    setReady(true);
  });

  return (
    <Show
      when={location.pathname !== "/login"}
      fallback={
        <div class="flex min-h-dvh flex-1 flex-wrap items-start">
          {props.children}
        </div>
      }
    >
      <Show when={ready()}>
        <div class="flex min-h-dvh items-start bg-page">
          <nav
            aria-label="メイン"
            class="sticky top-0 z-10 flex h-dvh w-[220px] max-w-full shrink-0 flex-col gap-1 self-start overflow-y-auto border-r border-border bg-card px-4 py-6"
          >
            <div class="px-3 pb-5">
              <TopIcon class="h-auto w-full" />
            </div>
            <For each={navItems}>
              {({ href, label, icon: Icon }) => {
                const active = () => isActive(location.pathname, href);
                return (
                  <A
                    href={href}
                    aria-current={active() ? "page" : undefined}
                    class={cn(
                      "flex min-h-11 items-center gap-2.5 rounded-sm px-3 text-sm no-underline",
                      active()
                        ? "bg-blue-100 font-bold text-blue-700"
                        : "font-medium text-body hover:bg-sunken",
                    )}
                  >
                    <Icon size={20} stroke-width={2} aria-hidden="true" />
                    {label}
                  </A>
                );
              }}
            </For>
            <button
              type="button"
              onClick={logout}
              class="mt-auto flex min-h-11 items-center gap-2.5 rounded-sm px-3 text-sm font-medium text-muted hover:bg-sunken"
            >
              <LogOut size={20} stroke-width={2} aria-hidden="true" />
              ログアウト
            </button>
          </nav>
          <div class="flex min-w-0 flex-1 flex-wrap items-start">
            {props.children}
          </div>
          <UmaneyWalker />
        </div>
      </Show>
    </Show>
  );
}
