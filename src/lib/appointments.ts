import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { notify, notifyMany } from "./services";
import { labelFor, parseHours } from "./hours";
import { withOpenSlots } from "./calendar";

const { providers, appointments, users, providerMessages } = schema;

export async function createAppointmentRequest(userId: number, providerId: number, details: string, slot: string | null, when: Date | null, status: "requested" | "confirmed" = "requested") {
  const [a] = await db.insert(appointments).values({ userId, providerId, details: details.slice(0, 1000), requestedSlot: slot, requestedFor: when, status }).returning();
  const p = await db.query.providers.findFirst({ where: eq(providers.id, providerId) });
  const resident = await db.query.users.findFirst({ where: eq(users.id, userId), columns: { name: true } });
  const whenLabel = slot?.includes("|") ? labelFor(slot) : slot ?? "a time they suggested";
  const confirmed = status === "confirmed";
  await db.insert(providerMessages).values({
    providerId,
    appointmentId: a.id,
    body: `${resident?.name ?? "A neighbor"} ${confirmed ? "booked" : "requested"} ${whenLabel}.\n\n${details}\n\nThis is a demo message on the provider desk. Bloom did not send a real text or email.`,
  });
  await notify(userId, "appointment", confirmed ? `Confirmed booking with ${p?.name}` : `Appointment request sent to ${p?.name}`, `${whenLabel}. ${confirmed ? "Confirmed booking." : "Waiting for the provider to confirm."}`, "/helper/appointments");
  const admins = await db.select({ id: users.id }).from(users).where(eq(users.role, "admin"));
  await notifyMany(admins.map((x) => x.id), "admin", `New appointment request for ${p?.name}`, `${whenLabel}. ${details.slice(0, 80)}`, "/provider?id=" + providerId);
  return a;
}

/** Books only a block that is still open on the provider's posted working hours. */
export async function bookOpenSlot(userId: number, providerId: number, details: string, slotKey: string) {
  const p = await db.query.providers.findFirst({ where: and(eq(providers.id, providerId), eq(providers.status, "active")) });
  if (!p) return { error: "Provider not found." };
  const hours = parseHours(p.hours);
  if (!Object.keys(hours).length) return { error: `${p.name} has not posted working hours, so there is no open time to request.` };
  const [row] = await withOpenSlots([{ id: p.id, hours: p.hours }], { limit: 400 });
  const match = row.openSlots.find((s) => s.key === slotKey);
  if (!match) return { error: "That time is not open on their calendar." };
  const [date] = slotKey.split("|");
  const when = new Date(`${date}T12:00:00`);
  const a = await createAppointmentRequest(userId, providerId, details, slotKey, when, "confirmed");
  return { ok: `Confirmed booking with ${p.name} for ${match.label}.`, id: a.id };
}

