import { notFound } from "next/navigation";
import { Applications } from "@/admins/admin-2/phase-1/Applications";
import { Candidates } from "@/admins/admin-2/phase-1/Candidates";
import { Inquiries } from "@/admins/admin-2/phase-1/Inquiries";
import { Jobs } from "@/admins/admin-2/phase-1/Jobs";
import { Login } from "@/admins/admin-2/phase-1/Login";
import { Interviews } from "@/admins/admin-2/phase-2/Interviews";
import { Team } from "@/admins/admin-2/phase-2/Team";
import { Emails } from "@/admins/admin-2/phase-3/Emails";
import { Offers } from "@/admins/admin-2/phase-3/Offers";

const SCREENS: Record<string, React.ComponentType> = {
  login: Login, jobs: Jobs, applications: Applications, candidates: Candidates, inquiries: Inquiries,
  interviews: Interviews, team: Team, emails: Emails, offers: Offers,
};

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(SCREENS).map((screen) => ({ screen }));
}

export default async function Page({ params }: { params: Promise<{ screen: string }> }) {
  const Screen = SCREENS[(await params).screen];
  if (!Screen) notFound();
  return <Screen />;
}
