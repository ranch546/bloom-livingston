export const PROJECT_CATEGORIES = [
  "Parks and Recreation", "Neighborhood Beautification", "Community Events", "Public Safety Improvements",
  "Schools and Education", "Infrastructure and Repairs", "Environmental Sustainability",
] as const;
export const POST_CATEGORIES = [
  "General Discussion", "Neighborhood News", "Recommendations", "Lost and Found", "Community Questions",
  "Events", "Volunteering", "Project Updates", "Local Businesses",
  "KindBloom", "PetalSwap", "SunBuzz",
] as const;

export function postCategoryLabel(category: string) {
  if (category === "KindBloom") return "Cosmos Bloom";
  if (category === "SunBuzz") return "Sunflower Buzz";
  return category;
}
export const PROVIDER_CATEGORIES = [
  "Notaries", "Tutors", "Handymen", "Electricians", "Dentists", "Locksmiths", "Parlor Services",
  "Landscapers", "Architects", "Primary Care", "Cultural Services", "Travel", "Cooks",
  "Garage Doors", "Makeup Artists", "Plumbers", "Gynecologists", "Dermatologists", "Other Services",
] as const;
export const EVENT_TYPES = [
  "Community Gathering", "Neighborhood Meeting", "Fundraiser", "Volunteer Activity", "Seasonal Celebration",
] as const;
export const ANNOUNCEMENT_TYPES = [
  "Neighborhood Meeting", "Maintenance Update", "Community Event", "Emergency Notice", "Project Update",
] as const;
export const NOTIF_TYPES: Record<string, string> = {
  comment: "New comments", reply: "Replies", like: "Likes", message: "Messages",
  funding: "Project funding updates", milestone: "Project milestones", appointment: "Appointment updates",
  event: "New community events", rsvp: "RSVP reminders", volunteer: "Volunteer opportunities",
  announcement: "Community announcements", poll: "Poll results", achievement: "Achievements", admin: "Account & moderation",
};
export const DASHBOARD_WIDGETS: Record<string, string> = {
  quick: "Quick actions", announcements: "Announcements", feed: "Community feed", projects: "Featured projects",
  fund: "Community Fund progress", providers: "Recommended providers", events: "Upcoming events",
  volunteer: "Volunteer opportunities", activity: "Notifications & activity",
};
