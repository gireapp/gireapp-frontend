import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { getDashboardOverview } from "@/features/dashboard/actions";
import { DashboardHome } from "@/features/dashboard/dashboard-home";
import { TrackComingSoon } from "@/features/dashboard/track-coming-soon";
import { isTrackComingSoon } from "@/lib/tracks";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your personalised GIREAPP dashboard.",
};

export default async function ProfessionalDashboard() {
  if (isTrackComingSoon("PROFESSIONAL")) {
    return <TrackComingSoon academicLevel="PROFESSIONAL" />;
  }

  const [session, overview] = await Promise.all([
    getSession(),
    getDashboardOverview(),
  ]);

  return (
    <DashboardHome
      name={overview?.profile.name ?? session?.email ?? "there"}
      department={overview?.profile.department ?? session?.department ?? null}
      overview={overview}
    />
  );
}
