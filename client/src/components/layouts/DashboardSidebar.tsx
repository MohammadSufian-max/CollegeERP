
import {
  GraduationCap,
  LogOut,
  Settings,
  X,
} from "lucide-react";


import { useLocation, useNavigate } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { useEffect, useRef } from "react";

export type DashboardNavItem = {
  label: string;
  path: string;
  icon: LucideIcon;
};

type DashboardSidebarProps = {
  portalLabel: string;
  navigation: DashboardNavItem[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout: () => void;
};

type SidebarNavigationProps = {
  navigation: DashboardNavItem[];
  activePath?: string;
  onNavigate: (path: string) => void;
};

// Separate component for preserving sidebar scroll
function SidebarNavigation({
  navigation,
  activePath,
  onNavigate,
}: SidebarNavigationProps) {
  const sidebarScrollRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const sidebar = sidebarScrollRef.current;
    if (!sidebar) return;

    const savedScroll = sessionStorage.getItem(
      "admin-sidebar-scroll"
    );

    if (savedScroll !== null) {
      sidebar.scrollTop = Number(savedScroll);
    }

    const handleScroll = () => {
      sessionStorage.setItem(
        "admin-sidebar-scroll",
        String(sidebar.scrollTop)
      );
    };

    sidebar.addEventListener("scroll", handleScroll);

    return () => {
      sidebar.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <nav
      ref={sidebarScrollRef}
      className="flex-1 space-y-1 overflow-y-auto px-3 py-6"
    >
      <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
        Main Menu
      </p>

      {navigation.map((item) => {
        const Icon = item.icon;
        const active = activePath === item.path;

        return (
          <button
            key={item.path}
            onClick={() => onNavigate(item.path)}
            className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all ${
              active
                ? "bg-cyan-500/15 text-cyan-400 shadow-sm shadow-cyan-950/30"
                : "text-slate-400 hover:bg-white/5 hover:text-white"
            }`}
          >
            <Icon size={19} />
            <span>{item.label}</span>

            {active && (
              <span className="ml-auto h-2 w-2 rounded-full bg-cyan-400" />
            )}
          </button>
        );
      })}
    </nav>
  );
}

export default function DashboardSidebar({
  portalLabel,
  navigation,
  mobileOpen,
  onCloseMobile,
  onLogout,
}: DashboardSidebarProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

const activePath = [...navigation]
  .filter((item) => {
    // Overview should match only exact route
    if (
      item.path === "/student" ||
      item.path === "/admin" ||
      item.path === "/faculty"
    ) {
      return pathname === item.path;
    }

    // My Courses should also remain active on learning pages
    if (item.path === "/student/my-courses") {
      return (
        pathname === "/student/my-courses" ||
        pathname.startsWith("/student/courses/")
      );
    }

    // Normal nested route matching
    return (
      pathname === item.path ||
      pathname.startsWith(`${item.path}/`)
    );
  })
  .sort((a, b) => b.path.length - a.path.length)[0]?.path;

  const handleNavigate = (path: string) => {
    navigate(path);
    onCloseMobile();
  };

  const sidebarContent = (
    <>
      <div className="flex h-20 items-center gap-3 border-b border-white/10 px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
          <GraduationCap size={24} />
        </div>

        <div>
          <h2 className="text-lg font-bold text-white">
            College ERP
          </h2>
          <p className="text-xs text-slate-400">
            {portalLabel}
          </p>
        </div>
      </div>

      <SidebarNavigation
        navigation={navigation}
        activePath={activePath}
        onNavigate={handleNavigate}
      />

      <div className="space-y-1 border-t border-white/10 p-3">
        <button
          type="button"
          onClick={() => handleNavigate("/settings")}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white"
        >
          <Settings size={19} />
          Settings
        </button>

        <button
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-red-400 transition hover:bg-red-500/10"
        >
          <LogOut size={19} />
          Sign Out
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-white/10 bg-[#0b1220] lg:flex">
        {sidebarContent}
      </aside>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Close sidebar"
            onClick={onCloseMobile}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          <aside className="absolute inset-y-0 left-0 flex w-[min(82vw,280px)] flex-col border-r border-white/10 bg-[#0b1220] shadow-2xl">
            <div className="absolute right-3 top-6 z-10">
              <button
                onClick={onCloseMobile}
                aria-label="Close menu"
                className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
