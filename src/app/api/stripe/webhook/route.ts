import { stripe, confirmContribution, failContribution } from "@/lib/payments";

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!process.env.STRIPE_SECRET_KEY || !secret) return new Response("Stripe not configured", { status: 501 });
  const sig = req.headers.get("stripe-signature");
  const body = await req.text();
  let event;
  try { event = stripe().webhooks.constructEvent(body, sig ?? "", secret); }
  catch { return new Response("Invalid signature", { status: 400 }); }
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const s = event.data.object;
    const id = Number(s.metadata?.contributionId);
    if (id && s.payment_status === "paid") await confirmContribution(id, String(s.payment_intent ?? s.id));
  } else if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
    const id = Number(event.data.object.metadata?.contributionId);
    if (id) await failContribution(id);
  }
  return Response.json({ received: true });
}
