import Link from "next/link";

import { requireAdmin } from "../lib/dal.ts";
import { readContent } from "../lib/content.ts";
import {
  activeOverride,
  businessToday,
  businessWeekday,
  formatDateRangeShort,
  formatDayHours,
  noticeIsLive,
  upcomingClosures,
} from "../lib/hours.ts";
import { priceDisplay } from "../lib/prices.ts";
import AdminShell from "./AdminShell.tsx";

function savedAgo(at: Date | null): string {
  if (!at) return "not saved yet";
  return at.toLocaleString("en-US", {
    timeZone: "America/Los_Angeles",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default async function AdminHome() {
  const { email } = await requireAdmin();

  const [hoursRecord, noticeRecord, pricesRecord] = await Promise.all([
    readContent("hours"),
    readContent("notice"),
    readContent("prices"),
  ]);

  const today = businessToday();
  const hours = hoursRecord.data;
  const override = activeOverride(hours, today);
  const closures = upcomingClosures(hours, today);
  const noticeLive = noticeIsLive(noticeRecord.data, today);
  // Via the business timezone, not the server's: the shop is in Sacramento and
  // the server runs UTC, so after 4pm Pacific a naive lookup is a day ahead.
  const effectiveWeekNow = override ? override.week : hours.week;
  const todayHours = effectiveWeekNow.find((d) => d.day === businessWeekday());

  return (
    <AdminShell email={email} current="/admin">
      <h1 className="adm-h1">What would you like to change?</h1>
      <p className="adm-lede">
        Anything you save here goes live on the website within a few minutes. Nothing else is
        affected.
      </p>

      <div className="adm-cards">
        <Link className="adm-card" href="/admin/hours">
          <p className="adm-card-title">Hours</p>
          <p className="adm-card-sub">
            {override ? (
              <>
                <strong>{override.label}</strong> is running right now (
                {formatDateRangeShort(override.starts_on, override.ends_on)}).
              </>
            ) : (
              <>Normal weekly hours. Today: {todayHours ? formatDayHours(todayHours) : "—"}.</>
            )}
            {closures.length > 0 && ` ${closures.length} upcoming special day${closures.length === 1 ? "" : "s"}.`}
          </p>
        </Link>

        <Link className="adm-card" href="/admin/notice">
          <p className="adm-card-title">
            Pop-up notice{" "}
            <span className={noticeLive ? "adm-badge adm-badge-on" : "adm-badge adm-badge-off"}>
              {noticeLive ? "Showing" : "Hidden"}
            </span>
          </p>
          <p className="adm-card-sub">
            {noticeLive
              ? `Visitors are seeing “${noticeRecord.data.title}”.`
              : "Nothing is popping up on the site right now."}
          </p>
        </Link>

        <Link className="adm-card" href="/admin/prices">
          <p className="adm-card-title">Prices</p>
          <p className="adm-card-sub">
            {pricesRecord.data.services.map((s) => `${s.title}: ${priceDisplay(s)}`).join(" · ")}
          </p>
        </Link>
      </div>

      <div className="adm-panel" style={{ marginTop: "1.25rem" }}>
        <h2 className="adm-h2">Last saved</h2>
        <p className="adm-card-sub">
          Hours — {savedAgo(hoursRecord.updatedAt)} by {hoursRecord.updatedBy ?? "—"}
          <br />
          Pop-up notice — {savedAgo(noticeRecord.updatedAt)} by {noticeRecord.updatedBy ?? "—"}
          <br />
          Prices — {savedAgo(pricesRecord.updatedAt)} by {pricesRecord.updatedBy ?? "—"}
        </p>
      </div>
    </AdminShell>
  );
}
