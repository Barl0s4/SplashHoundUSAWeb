import { Nunito } from "next/font/google";
import "../styles/shared.css";
import "../styles/visit.css";
import Header from "../components/Header";
import Footer from "../components/Footer";
import MapEmbed from "../components/MapEmbed";
import { readContent } from "../lib/content.ts";
import {
  activeOverride,
  formatClosureDate,
  formatDateRangeShort,
  formatDayHours,
  upcomingClosures,
} from "../lib/hours.ts";

export const metadata = {
  title: "Visit Us — Splash Hound USA",
};

const nunito = Nunito({ subsets: ["latin"], weight: ["400", "700", "800"] });

export default async function VisitPage() {
  const { data: hours } = await readContent("hours");

  // Temporary hours, if any block covers today. This replaces commenting a
  // block of JSX in and out and hand-editing a `specialDays` array.
  const override = activeOverride(hours);

  // Only closures that are still ahead of us, so past ones stop advertising
  // themselves the way the old hardcoded list did.
  const closures = upcomingClosures(hours);

  return (
    <div className={`flex flex-col min-h-screen ${nunito.className}`}>
      <Header />

      <main id="main-content" className="flex-1">
        <div className="vis-page">

          <h1 className="vis-heading">Visit Us</h1>
          <div className="vis-accent-bar" />

          <div className="vis-layout">

            {/* ── Map + Address ── */}
            <div className="vis-map-col">
              <div className="vis-map-wrap">
                <MapEmbed />
              </div>

              {/* Address & Contact */}
              <div className="vis-card vis-card-below-map">
                <p className="vis-card-title">Address &amp; Contact</p>
                <div className="vis-contact-list">
                  <div className="vis-contact-row">
                    <span className="vis-contact-icon">📍</span>
                    <span>1908 P St, Sacramento, CA 95811</span>
                  </div>
                  <div className="vis-contact-row">
                    <span className="vis-contact-icon">📞</span>
                    <a href="tel:9166428700" className="vis-contact-link">(916) 642-8700</a>
                  </div>
                </div>
                <a
                  href="https://maps.google.com/?q=1908+P+St,+Sacramento,+CA+95811"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="vis-directions-btn"
                >
                  Get Directions →
                </a>
              </div>
            </div>

            {/* ── Info ── */}
            <div className="vis-info-col">

              {/* Temporary hours — appears on its own while the block is active,
                  then disappears without anyone touching the code. */}
              {override && (
                <div className="vis-card-special">
                  <p className="vis-card-title-special">
                    {override.label} {formatDateRangeShort(override.starts_on, override.ends_on)}
                  </p>
                  <table className="vis-hours-table">
                    <tbody>
                      {override.week.map((day) => (
                        <tr
                          key={day.day}
                          className={`vis-hours-row${day.is_closed ? " vis-hours-closed" : ""}${
                            override.highlight_days.includes(day.day) ? " vis-hours-highlight" : ""
                          }`}
                        >
                          <td className="vis-hours-day">{day.day}</td>
                          <td className="vis-hours-time">{formatDayHours(day)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Hours */}
              <div className="vis-card">
                <p className="vis-card-title">Hours</p>
                <table className="vis-hours-table">
                  <tbody>
                    {hours.week.map((day) => (
                      <tr
                        key={day.day}
                        className={`vis-hours-row${day.is_closed ? " vis-hours-closed" : ""}`}
                      >
                        <td className="vis-hours-day">{day.day}</td>
                        <td className="vis-hours-time">{formatDayHours(day)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {closures.length > 0 && (
                  <>
                    <p className="vis-special-title">Upcoming Special Hours</p>
                    <table className="vis-hours-table">
                      <tbody>
                        {closures.map((closure) => (
                          <tr
                            key={closure.on}
                            className={`vis-hours-row${closure.is_closed ? " vis-hours-closed" : ""}`}
                          >
                            <td className="vis-hours-day">{formatClosureDate(closure.on)}</td>
                            <td className="vis-hours-time">{formatDayHours(closure)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )}
              </div>

              {/* Book CTA */}
              <a
                href="https://splashhoundusa.setmore.com"
                target="_blank"
                rel="noopener noreferrer"
                className="vis-book-btn"
              >
                Book Appointment →
              </a>

            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
