"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Menu, MessageCircle, X } from "lucide-react";
import { AppSidebar, NAV } from "@/components/app-sidebar";
import { Logo } from "@/components/logo";
import { RightPanel } from "@/components/right-panel";
import { StudentProvider } from "@/components/student-context";
import { Button } from "@/components/ui/button";
import { onAskAdvisor } from "@/lib/ask-advisor";
import type { Student } from "@/lib/student";
import { cn } from "@/lib/utils";

const WIDE = "(min-width: 1024px)";

/** True on laptop-width screens, where all three columns fit side by side. */
function useWide() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(WIDE);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(WIDE).matches,
    () => true,
  );
}

type Drawer = "nav" | "chat" | null;

/**
 * Navigation on the left, the page in the middle, account and AI advisor on the right.
 * Below laptop width the two side columns become drawers opened from a top bar.
 */
export function AppShell({ student, children }: { student: Student; children: React.ReactNode }) {
  const wide = useWide();
  // Sets the page's line colour (see [data-line] in globals.css).
  const pathname = usePathname();
  const line = NAV.find((n) => pathname.startsWith(n.href))?.line ?? "dashboard";
  const [drawer, setDrawer] = useState<Drawer>(null);
  const open = wide ? null : drawer;

  // "Ask the advisor" buttons on narrow screens open the chat drawer.
  useEffect(() => onAskAdvisor(() => setDrawer("chat")), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const drawerClass =
    "fixed inset-y-0 z-40 transition-transform duration-200 ease-out lg:static lg:z-auto lg:w-auto lg:translate-x-0 lg:shadow-none lg:transition-none";

  return (
    <StudentProvider student={student}>
      <div data-line={line} className="flex h-dvh flex-col overflow-hidden lg:grid lg:grid-cols-[15rem_minmax(0,1fr)_21rem]">
        <header className="flex items-center justify-between gap-2 bg-sidebar px-3 py-2 text-sidebar-foreground lg:hidden">
          <Button variant="ghost" size="icon" className="hover:bg-sidebar-accent hover:text-white" aria-label="Open menu" aria-expanded={open === "nav"} onClick={() => setDrawer("nav")}>
            <Menu />
          </Button>
          <Logo inverted />
          <Button variant="ghost" size="icon" className="hover:bg-sidebar-accent hover:text-white" aria-label="Open AI advisor" aria-expanded={open === "chat"} onClick={() => setDrawer("chat")}>
            <MessageCircle />
          </Button>
        </header>

        <div
          className={cn(drawerClass, "left-0 w-[min(18rem,88vw)]", open === "nav" ? "translate-x-0 shadow-xl" : "-translate-x-full")}
          inert={!wide && open !== "nav"}
          onClick={(e) => (e.target as HTMLElement).closest("a") && setDrawer(null)}
        >
          <AppSidebar />
        </div>

        <main key={pathname} className="animate-rise-in min-h-0 flex-1 overflow-y-auto bg-background">{children}</main>

        <div
          className={cn(drawerClass, "right-0 w-[min(24rem,100vw)]", open === "chat" ? "translate-x-0 shadow-xl" : "translate-x-full")}
          inert={!wide && open !== "chat"}
        >
          {open === "chat" && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-14 right-3 z-10"
              aria-label="Close AI advisor"
              onClick={() => setDrawer(null)}
            >
              <X />
            </Button>
          )}
          <RightPanel />
        </div>

        {open && <div className="fixed inset-0 z-30 bg-foreground/30 lg:hidden" aria-hidden onClick={() => setDrawer(null)} />}
      </div>
    </StudentProvider>
  );
}
