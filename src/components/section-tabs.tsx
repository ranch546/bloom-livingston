import { Tabs } from "./ui";
export const CommunityTabs = ({ active }: { active: string }) => (
  <Tabs active={active} items={[
    { key: "feed", href: "/community", label: "Feed" }, { key: "messages", href: "/messages", label: "Messages" },
    { key: "polls", href: "/community/polls", label: "Polls" }, { key: "events", href: "/community/events", label: "Events" },
    { key: "volunteer", href: "/community/volunteer", label: "Volunteering" },
  ]} />
);
export const ProjectTabs = ({ active }: { active: string }) => (
  <Tabs active={active} items={[
    { key: "discover", href: "/projects", label: "Discover" }, { key: "mine", href: "/projects/mine", label: "My contributions" },
    { key: "new", href: "/projects/new", label: "Propose a project" },
  ]} />
);
export const HelperTabs = ({ active }: { active: string }) => (
  <Tabs active={active} items={[
    { key: "directory", href: "/helper/providers", label: "Directory" },
    { key: "saved", href: "/helper/saved", label: "Saved contacts" }, { key: "appointments", href: "/helper/appointments", label: "Appointments" },
  ]} />
);
export const ProfileTabs = ({ active }: { active: string }) => (
  <Tabs active={active} items={[
    { key: "dashboard", href: "/profile", label: "Dashboard" }, { key: "saved", href: "/profile/saved", label: "Saved" },
    { key: "contributions", href: "/projects/mine", label: "Contributions" }, { key: "achievements", href: "/profile/achievements", label: "Achievements" },
    { key: "settings", href: "/profile/settings", label: "Settings" },
  ]} />
);
