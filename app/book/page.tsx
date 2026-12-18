import Link from "next/link";
import Shell from "../../components/Shell";
import BookingPicker from "../../components/BookingPicker";
import LeadChooser from "../../components/LeadChooser";
import { bookCall } from "../actions";
import { getSettings } from "../../lib/data";
import { getBookingData } from "../../lib/booking";
import { sql, ensureSchema } from "../../lib/db";
import { STAGES } from "../../lib/types";
import { fmtDateTime } from "../../lib/time";

export const dynamic = "force-dynamic";

export default async function Book({ searchParams }: { searchParams: { lead?: string; err?: string } }) {
  await ensureSchema();
  const [settings, booking, rows] = await Promise.all([
    getSettings(),
    getBookingData(),
    sql`select id, business, contact, phone, rep, stage, call_at from leads where stage in ('texting','followup','calldone','booked') order by updated_at desc limit 400`,
  ]);
  const label = (k: string) => STAGES.find((s) => s.key === k)?.label || k;
  const leads = rows.map((r) => ({
    id: r.id as string, business: r.business as string, contact: r.contact as string, phone: r.phone as string, rep: r.rep as string,
    stage: label(r.stage as string), when: r.call_at ? "call " + fmtDateTime(new Date(r.call_at as string)) : "",
  }));
  return (
    <Shell times active="book" title="Book a call" reps={settings.reps}>
      {searchParams.err && <div className="note err" style={{ maxWidth: 760, marginBottom: 12 }}>Pick a lead and tap a time slot, then hit Book the call.</div>}
      <form action={bookCall} className="panel" style={{ maxWidth: 760 }}>
        <div className="ph">1. Who is the call with?</div>
        <div className="pb form">
          <LeadChooser leads={leads} initial={searchParams.lead} />
          <Link href="/new" className="btn ghost wide">Not in the app yet? Add a new lead</Link>
        </div>
        <div className="ph">2. Pick the day, who takes it, and the time</div>
        <div className="pb form">
          <BookingPicker {...booking} />
          <button className="btn wide" type="submit">Book the call</button>
        </div>
      </form>
    </Shell>
  );
}
