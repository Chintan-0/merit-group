import { OfferReply } from "@/components/OfferReply";
import { PageShell } from "@/components/PageShell";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta("Your offer | Merit Group Inc.", "Read and answer your offer from Merit Group.", "/offer/");

export default function Page() {
  return (
    <PageShell page="login">
      <OfferReply />
    </PageShell>
  );
}
