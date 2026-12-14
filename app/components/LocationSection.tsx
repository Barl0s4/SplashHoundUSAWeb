import MapEmbed from "./MapEmbed";
import { readContent } from "../lib/content.ts";
import { formatClosureDate, formatDayHours, upcomingClosures } from "../lib/hours.ts";

export default async function LocationSection() {
  const { data: hours } = await readContent("hours");
  const closures = upcomingClosures(hours);

  return (
    <>
      {/* Reverse wave — transitions from dark reviews section back to light */}
      <div className="wave-divider-reverse">
        <svg viewBox="0 0 1440 70" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
          <path
            d="M0,35 C360,0 720,70 1080,35 C1260,18 1380,55 1440,35 L1440,70 L0,70 Z"
            fill="#faf8f4"
          />
        </svg>
      </div>

      <section id="location" className="location-section">
        <div className="location-inner">

          <div className="map-col">
            <h2 className="location-title">Find Us</h2>
            <p className="location-address">1908 P St, Sacramento, CA 95811</p>
            <p className="location-address">(916) 642-8700</p>
            <div className="map-wrapper">
              <MapEmbed />
            </div>
          </div>

          <div className="hours-col">
            <h2 className="location-title">Hours</h2>
            <table className="hours-table">
              <tbody>
                {hours.week.map((day) => (
                  <tr
                    key={day.day}
                    className={`hours-row${day.is_closed ? " hours-closed" : ""}`}
                  >
                    <td className="hours-day">{day.day}</td>
                    <td className="hours-time">{formatDayHours(day)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {closures.length > 0 && (
              <>
                <h3 className="special-hours-title">Upcoming Special Hours</h3>
                <table className="hours-table">
                  <tbody>
                    {closures.map((closure) => (
                      <tr
                        key={closure.on}
                        className={`hours-row${closure.is_closed ? " hours-closed" : ""}`}
                      >
                        <td className="hours-day">{formatClosureDate(closure.on)}</td>
                        <td className="hours-time">{formatDayHours(closure)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </div>

        </div>
      </section>
    </>
  );
}
