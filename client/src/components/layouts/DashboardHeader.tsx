
import {
  Bell,
  ChevronDown,
  Menu,
  Search,
} from "lucide-react";

type DashboardHeaderProps = {
  portalLabel: string;
  pageTitle: string;
  userName: string;
  roleLabel: string;
  onMenuClick: () => void;
};

export default function DashboardHeader({
  portalLabel,
  pageTitle,
  userName,
  roleLabel,
  onMenuClick,
}: DashboardHeaderProps) {
  const initials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between gap-3 border-b border-white/10 bg-[#0b1220]/95 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="rounded-lg p-2 text-slate-300 transition hover:bg-white/10 lg:hidden"
        >
          <Menu size={22} />
        </button>

        <div className="min-w-0">
          <p className="hidden text-xs text-slate-400 sm:block">
            {portalLabel}
          </p>
          <h1 className="truncate text-base font-semibold text-white sm:text-lg">
            {pageTitle}
          </h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 md:flex">
          <Search size={17} className="text-slate-400" />
          <input
            type="text"
            placeholder="Search..."
            className="w-28 bg-transparent text-sm text-white outline-none placeholder:text-slate-500 lg:w-40"
          />
        </div>

        <button
          aria-label="Notifications"
          className="relative rounded-xl p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <Bell size={20} />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-cyan-400" />
        </button>

        <div className="h-8 w-px bg-white/10" />

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 text-xs font-bold text-white">
            {initials || "U"}
          </div>

          <div className="hidden min-w-0 sm:block">
            <p className="max-w-32 truncate text-sm font-medium text-white">
              {userName}
            </p>
            <p className="text-xs text-slate-400">{roleLabel}</p>
          </div>

          <ChevronDown size={16} className="hidden text-slate-500 sm:block" />
        </div>
      </div>
    </header>
  );
}
