import { sendAvailabilityReminders } from "../../../../lib/mail";

export const dynamic = "force-dynamic";

// Runs every Monday morning (see vercel.json). Safe to hit more than once: it only sends once per day.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  const r = await sendAvailabilityReminders(false);
  return Response.json(r);
}
