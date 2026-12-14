import { Nunito } from "next/font/google";
import "../styles/shared.css";
import "../styles/prices.css";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { readContent } from "../lib/content.ts";
import { priceDisplay } from "../lib/prices.ts";
import { linkifyPhones } from "../lib/text.ts";
import type { PriceNote } from "../lib/schema.ts";

export const metadata = {
  title: "Prices & Specials — Splash Hound USA",
};

const nunito = Nunito({ subsets: ["latin"], weight: ["400", "700", "800"] });

/**
 * Renders one stored note. Emphasis and phone links come from typed segments
 * rather than HTML, so nothing the admin types can inject markup.
 */
function Note({ note }: { note: PriceNote }) {
  const parts = linkifyPhones(note.segments).map((segment, i) => {
    const body = segment.href ? (
      <a key={i} href={segment.href}>
        {segment.text}
      </a>
    ) : (
      segment.text
    );
    if (segment.bold) return <strong key={i}>{body}</strong>;
    return <span key={i}>{body}</span>;
  });

  if (note.style === "warn") {
    return (
      <p className="prc-note-warn">
        {parts}
        {note.sub && (
          <>
            {" "}
            <span className="prc-note-warn-internal">{note.sub}</span>
          </>
        )}
      </p>
    );
  }

  return <p className="prc-note">{parts}</p>;
}

export default async function PricesPage() {
  const { data: prices } = await readContent("prices");

  return (
    <div className={`flex flex-col min-h-screen ${nunito.className}`}>
      <Header />

      <main id="main-content" className="flex-1">
        <div className="prc-page">

          <h1 className="prc-heading">Prices &amp; Specials</h1>
          <div className="prc-accent-bar" />

          {/* ── Price cards ── */}
          <div className="prc-grid">
            {prices.services.map((service) => (
              <div className="prc-card" key={service.id}>
                <p className={`prc-card-title-${service.color}`}>{service.title}</p>
                <p className="prc-price">{priceDisplay(service)}</p>
                <p className="prc-desc">{service.description}</p>
                <hr className="prc-divider" />
                <p className="prc-includes-label">{service.includes_label}</p>
                <ul className={`prc-includes prc-includes-${service.color}`}>
                  {service.includes.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                {service.notes.map((note, i) => (
                  <Note key={i} note={note} />
                ))}
                {service.cta_label && service.cta_url && (
                  <a
                    href={service.cta_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="prc-book-btn"
                  >
                    {service.cta_label}
                  </a>
                )}
              </div>
            ))}
          </div>

          {/* ── Optional Upgrades ── */}
          <div className="prc-upgrades-section">
            <p className="prc-section-label">{prices.addon_section_label}</p>
            <p className="prc-section-sub">{prices.addon_section_sub}</p>

            <div className="prc-upgrades-grid">
              {prices.addon_cards.map((card) => (
                <div className="prc-upgrade-card" key={card.id}>
                  <p className="prc-upgrade-title">{card.title}</p>

                  {card.groups.map((group, gi) =>
                    group.title ? (
                      <div className="prc-addon-group" key={group.title}>
                        <p className="prc-addon-group-title">{group.title}</p>
                        <ul className="prc-addon-list">
                          {group.items.map((item) => (
                            <li key={item.label}>
                              <span
                                className={`prc-addon-price${
                                  item.is_free ? " prc-addon-price-free" : ""
                                }`}
                              >
                                {item.price_text}
                              </span>
                              {item.label}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      // A card with no sub-heading, like Specialty Shampoos:
                      // the list sits directly under the card title.
                      <ul className="prc-addon-list" key={gi}>
                        {group.items.map((item) => (
                          <li key={item.label}>
                            <span
                              className={`prc-addon-price${
                                item.is_free ? " prc-addon-price-free" : ""
                              }`}
                            >
                              {item.price_text}
                            </span>
                            {item.label}
                          </li>
                        ))}
                      </ul>
                    ),
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* ── Weekly special ── */}
          {prices.weekly_special.enabled && (
            <div className="prc-monday">
              <div>
                <p className="prc-monday-eyebrow">{prices.weekly_special.eyebrow}</p>
                <p className="prc-monday-title">{prices.weekly_special.title}</p>
                <p className="prc-monday-sub">{prices.weekly_special.sub}</p>
              </div>
              {prices.weekly_special.cta_label && prices.weekly_special.cta_url && (
                <a href={prices.weekly_special.cta_url} className="prc-monday-btn">
                  {prices.weekly_special.cta_label}
                </a>
              )}
            </div>
          )}

        </div>
      </main>

      <Footer />
    </div>
  );
}
