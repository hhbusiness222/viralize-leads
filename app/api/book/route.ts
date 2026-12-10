import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { bookFromSite, openSlots, SITE_CALL_LEN } from "../../../lib/publicBooking";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

export async function GET() {
  try {
    return NextResponse.json({ slots: await openSlots(), len: SITE_CALL_LEN }, { headers: noStore });
  } catch (e) {
    console.error("slots failed", e);
    return NextResponse.json({ slots: [], error: "Couldn't load times." }, { status: 500, headers: noStore });
  }
}

const clip = (v: unknown, n = 300) => String(v ?? "").trim().slice(0, n);

export async function POST(req: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Something went wrong. Try again." }, { status: 400, headers: noStore });
  }
  // Honeypot: real people never fill this hidden field.
  if (clip(body.website)) return NextResponse.json({ ok: true }, { headers: noStore });

  const b = {
    start: clip(body.start, 40),
    name: clip(body.name, 120),
    business: clip(body.business, 160),
    phone: clip(body.phone, 40),
    email: clip(body.email, 160),
    what: clip(body.what, 200),
    how: clip(body.how, 400),
    capacity: clip(body.capacity, 200),
  };
  if (!b.start || isNaN(new Date(b.start).getTime())) return NextResponse.json({ ok: false, error: "Pick a time first." }, { status: 400, headers: noStore });
  if (!b.name) return NextResponse.json({ ok: false, error: "Add your name." }, { status: 400, headers: noStore });
  if (b.phone.replace(/\D/g, "").length < 10) return NextResponse.json({ ok: false, error: "Add a phone number we can call, area code included." }, { status: 400, headers: noStore });
  if (b.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email)) return NextResponse.json({ ok: false, error: "That email doesn't look right." }, { status: 400, headers: noStore });

  try {
    const r = await bookFromSite(b);
    if (!r.ok) return NextResponse.json(r, { status: 409, headers: noStore });
    revalidatePath("/");
    revalidatePath("/calendar");
    return NextResponse.json({ ok: true, at: r.at }, { headers: noStore });
  } catch (e) {
    console.error("site booking failed", e);
    return NextResponse.json({ ok: false, error: "Booking didn't go through. Try again in a minute." }, { status: 500, headers: noStore });
  }
}
