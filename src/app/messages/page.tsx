import Link from "next/link";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { conversationList } from "@/lib/messages";
import { CommunityTabs } from "@/components/section-tabs";
import { PageHeader } from "@/components/ui";
import { ConversationList } from "@/components/conversation-list";

export const metadata = { title: "Messages" };
export default async function Page() {
  const me = await requireUser();
  const convs = await conversationList(me.id);
  return (
    <div>
      <PageHeader title="Messages" subtitle="Private conversations with neighbors, groups, projects and events.">
        <Link href="/messages/new" className="btn-primary"><Plus size={16} /> New message</Link>
      </PageHeader>
      <CommunityTabs active="messages" />
      <ConversationList convs={convs} />
    </div>
  );
}

