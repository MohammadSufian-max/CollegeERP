
import { useState } from "react";
import DashboardHeader from "./DashboardHeader";
import DashboardSidebar, {
  type DashboardNavItem,
} from "./DashboardSidebar";

type DashboardLayoutProps = {
  portalLabel: string;
  pageTitle: string;
  userName: string;
  roleLabel: string;
  navigation: DashboardNavItem[];
  onLogout: () => void;
  children: React.ReactNode;
};

export default function DashboardLayout({
  portalLabel,
  pageTitle,
  userName,
  roleLabel,
  navigation,
  onLogout,
  children,
}: DashboardLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#080f1d] text-white">
      <DashboardSidebar
        portalLabel={portalLabel}
        navigation={navigation}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onLogout={onLogout}
      />

      <div className="min-h-screen lg:pl-64">
        <DashboardHeader
          portalLabel={portalLabel}
          pageTitle={pageTitle}
          userName={userName}
          roleLabel={roleLabel}
          onMenuClick={() => setMobileOpen(true)}
        />

        <main className="w-full min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
