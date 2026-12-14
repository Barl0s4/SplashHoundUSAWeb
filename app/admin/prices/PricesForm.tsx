"use client";

import { useActionState, useState } from "react";

import { priceDisplay, startingAtText } from "../../lib/prices.ts";
import { parseEmphasis, renderEmphasis } from "../../lib/text.ts";
import type { ContentOf } from "../../lib/schema.ts";
import { initialSaveState } from "../formState.ts";
import { savePrices } from "./actions.ts";

type Prices = ContentOf<"prices">;
type Service = Prices["services"][number];
type AddonCard = Prices["addon_cards"][number];

function move<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const copy = [...items];
  [copy[index], copy[target]] = [copy[target], copy[index]];
  return copy;
}

/** An ordered list of plain strings — the "What's included" bullets. */
function BulletList({
  items,
  onChange,
  addLabel,
}: {
  items: string[];
  onChange: (next: string[]) => void;
  addLabel: string;
}) {
  return (
    <>
      {items.length === 0 && <p className="adm-empty">Nothing listed.</p>}

      {items.map((item, i) => (
        <div key={i} className="adm-row">
          <label className="adm-field" style={{ flex: "3 1 14rem" }}>
            <span className="adm-label">Line {i + 1}</span>
            <input
              className="adm-input"
              type="text"
              maxLength={80}
              value={item}
              onChange={(e) => onChange(items.map((v, j) => (j === i ? e.target.value : v)))}
            />
          </label>
          <button
            type="button"
            className="adm-btn adm-btn-quiet"
            onClick={() => onChange(move(items, i, -1))}
            disabled={i === 0}
            aria-label={`Move line ${i + 1} up`}
          >
            ↑
          </button>
          <button
            type="button"
            className="adm-btn adm-btn-quiet"
            onClick={() => onChange(move(items, i, 1))}
            disabled={i === items.length - 1}
            aria-label={`Move line ${i + 1} down`}
          >
            ↓
          </button>
          <button
            type="button"
            className="adm-btn adm-btn-quiet"
            onClick={() => onChange(items.filter((_, j) => j !== i))}
          >
            Remove
          </button>
        </div>
      ))}

      <button type="button" className="adm-btn adm-btn-quiet" onClick={() => onChange([...items, ""])}>
        + {addLabel}
      </button>
    </>
  );
}

export default function PricesForm({ initial }: { initial: Prices }) {
  const [prices, setPrices] = useState<Prices>(initial);
  const [state, formAction, pending] = useActionState(savePrices, initialSaveState);

  const setService = (id: string, patch: Partial<Service>) =>
    setPrices((p) => ({
      ...p,
      services: p.services.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));

  const setCard = (id: string, patch: Partial<AddonCard>) =>
    setPrices((p) => ({
      ...p,
      addon_cards: p.addon_cards.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));

  return (
    <form action={formAction}>
      <input type="hidden" name="payload" value={JSON.stringify(prices)} />

      {/* ── Services ── */}
      {prices.services.map((service) => (
        <div className="adm-panel" key={service.id}>
          <h2 className="adm-h2">{service.title || "Untitled service"}</h2>

          <label className="adm-field">
            <span className="adm-label">Name</span>
            <input
              className="adm-input"
              type="text"
              maxLength={60}
              value={service.title}
              onChange={(e) => setService(service.id, { title: e.target.value })}
            />
          </label>

          <div className="adm-row" style={{ border: "none", padding: 0, background: "none" }}>
            <label className="adm-field">
              <span className="adm-label">Price from ($)</span>
              <input
                className="adm-input"
                type="number"
                min={0}
                max={10000}
                step={1}
                value={service.price_from}
                onChange={(e) =>
                  setService(service.id, { price_from: Number(e.target.value || 0) })
                }
              />
            </label>

            <label className="adm-field">
              <span className="adm-label">Price up to ($, optional)</span>
              <input
                className="adm-input"
                type="number"
                min={0}
                max={10000}
                step={1}
                value={service.price_to ?? ""}
                placeholder="leave empty for one price"
                onChange={(e) =>
                  setService(service.id, {
                    price_to: e.target.value === "" ? null : Number(e.target.value),
                  })
                }
              />
            </label>

            <label className="adm-field">
              <span className="adm-label">Colour</span>
              <select
                className="adm-select"
                value={service.color}
                onChange={(e) =>
                  setService(service.id, { color: e.target.value as Service["color"] })
                }
              >
                <option value="blue">Blue</option>
                <option value="orange">Orange</option>
              </select>
            </label>
          </div>

          <label className="adm-field">
            <span className="adm-label">Show this wording instead (optional)</span>
            <input
              className="adm-input"
              type="text"
              maxLength={40}
              value={service.price_text_override}
              placeholder="$18 - ALL SIZES"
              onChange={(e) => setService(service.id, { price_text_override: e.target.value })}
            />
            <span className="adm-hint">
              On the prices page this shows <strong>{priceDisplay(service)}</strong>. On the
              services page it shows <strong>{startingAtText(service.price_from)}</strong>, which
              always follows “Price from”.
            </span>
          </label>

          <label className="adm-field">
            <span className="adm-label">Description</span>
            <textarea
              className="adm-textarea"
              maxLength={300}
              value={service.description}
              onChange={(e) => setService(service.id, { description: e.target.value })}
            />
          </label>

          <h3 className="adm-label" style={{ marginTop: "1.25rem" }}>
            {service.includes_label || "What's included"}
          </h3>
          <BulletList
            items={service.includes}
            addLabel="Add a line"
            onChange={(includes) => setService(service.id, { includes })}
          />

          {/* Notes */}
          <h3 className="adm-label" style={{ marginTop: "1.5rem" }}>
            Notes under the list
          </h3>
          <p className="adm-hint" style={{ marginTop: 0, marginBottom: "0.6rem" }}>
            Put *asterisks* around words to make them bold. Phone numbers become tappable by
            themselves — just type them normally.
          </p>

          {service.notes.length === 0 && <p className="adm-empty">No notes.</p>}

          {service.notes.map((note, i) => (
            <div key={i} className="adm-row">
              <label className="adm-field" style={{ flex: "0 0 8rem" }}>
                <span className="adm-label">Style</span>
                <select
                  className="adm-select"
                  value={note.style}
                  onChange={(e) =>
                    setService(service.id, {
                      notes: service.notes.map((n, j) =>
                        j === i ? { ...n, style: e.target.value as typeof n.style } : n,
                      ),
                    })
                  }
                >
                  <option value="plain">Normal</option>
                  <option value="warn">Warning</option>
                </select>
              </label>

              <label className="adm-field" style={{ flex: "3 1 16rem" }}>
                <span className="adm-label">Text</span>
                <input
                  className="adm-input"
                  type="text"
                  value={renderEmphasis(note.segments)}
                  onChange={(e) =>
                    setService(service.id, {
                      notes: service.notes.map((n, j) =>
                        j === i ? { ...n, segments: parseEmphasis(e.target.value) } : n,
                      ),
                    })
                  }
                />
              </label>

              {note.style === "warn" && (
                <label className="adm-field" style={{ flex: "2 1 12rem" }}>
                  <span className="adm-label">Second sentence</span>
                  <input
                    className="adm-input"
                    type="text"
                    maxLength={160}
                    value={note.sub}
                    onChange={(e) =>
                      setService(service.id, {
                        notes: service.notes.map((n, j) =>
                          j === i ? { ...n, sub: e.target.value } : n,
                        ),
                      })
                    }
                  />
                </label>
              )}

              <button
                type="button"
                className="adm-btn adm-btn-quiet"
                onClick={() =>
                  setService(service.id, { notes: service.notes.filter((_, j) => j !== i) })
                }
              >
                Remove
              </button>
            </div>
          ))}

          <button
            type="button"
            className="adm-btn adm-btn-quiet"
            onClick={() =>
              setService(service.id, {
                notes: [...service.notes, { style: "plain", segments: [], sub: "" }],
              })
            }
          >
            + Add a note
          </button>

          {/* Button */}
          <div className="adm-row" style={{ marginTop: "1.5rem" }}>
            <label className="adm-field">
              <span className="adm-label">Button text (optional)</span>
              <input
                className="adm-input"
                type="text"
                maxLength={40}
                value={service.cta_label}
                onChange={(e) => setService(service.id, { cta_label: e.target.value })}
              />
            </label>
            <label className="adm-field" style={{ flex: "2 1 12rem" }}>
              <span className="adm-label">Where it goes</span>
              <input
                className="adm-input"
                type="text"
                value={service.cta_url}
                onChange={(e) => setService(service.id, { cta_url: e.target.value })}
              />
            </label>
          </div>
        </div>
      ))}

      {/* ── Add-ons ── */}
      <div className="adm-panel">
        <h2 className="adm-h2">Upgrades and add-ons</h2>

        <label className="adm-field">
          <span className="adm-label">Section heading</span>
          <input
            className="adm-input"
            type="text"
            maxLength={60}
            value={prices.addon_section_label}
            onChange={(e) => setPrices((p) => ({ ...p, addon_section_label: e.target.value }))}
          />
        </label>

        <label className="adm-field">
          <span className="adm-label">Line underneath</span>
          <input
            className="adm-input"
            type="text"
            maxLength={160}
            value={prices.addon_section_sub}
            onChange={(e) => setPrices((p) => ({ ...p, addon_section_sub: e.target.value }))}
          />
        </label>

        {prices.addon_cards.map((card) => (
          <div className="adm-panel" key={card.id} style={{ background: "#fbfcfe" }}>
            <label className="adm-field">
              <span className="adm-label">Card title</span>
              <input
                className="adm-input"
                type="text"
                maxLength={60}
                value={card.title}
                onChange={(e) => setCard(card.id, { title: e.target.value })}
              />
            </label>

            {card.groups.map((group, gi) => (
              <div key={gi} style={{ marginTop: "1rem" }}>
                <label className="adm-field">
                  <span className="adm-label">Sub-heading (leave empty for none)</span>
                  <input
                    className="adm-input"
                    type="text"
                    maxLength={40}
                    value={group.title}
                    onChange={(e) =>
                      setCard(card.id, {
                        groups: card.groups.map((g, j) =>
                          j === gi ? { ...g, title: e.target.value } : g,
                        ),
                      })
                    }
                  />
                </label>

                {group.items.map((item, ii) => (
                  <div key={ii} className="adm-row">
                    <label className="adm-field" style={{ flex: "0 0 6rem" }}>
                      <span className="adm-label">Price</span>
                      <input
                        className="adm-input"
                        type="text"
                        maxLength={20}
                        value={item.price_text}
                        onChange={(e) =>
                          setCard(card.id, {
                            groups: card.groups.map((g, j) =>
                              j === gi
                                ? {
                                    ...g,
                                    items: g.items.map((it, k) =>
                                      k === ii ? { ...it, price_text: e.target.value } : it,
                                    ),
                                  }
                                : g,
                            ),
                          })
                        }
                      />
                    </label>

                    <label className="adm-field" style={{ flex: "3 1 14rem" }}>
                      <span className="adm-label">What it is</span>
                      <input
                        className="adm-input"
                        type="text"
                        maxLength={100}
                        value={item.label}
                        onChange={(e) =>
                          setCard(card.id, {
                            groups: card.groups.map((g, j) =>
                              j === gi
                                ? {
                                    ...g,
                                    items: g.items.map((it, k) =>
                                      k === ii ? { ...it, label: e.target.value } : it,
                                    ),
                                  }
                                : g,
                            ),
                          })
                        }
                      />
                    </label>

                    <label className="adm-check" style={{ minHeight: "2.9rem" }}>
                      <input
                        type="checkbox"
                        checked={item.is_free}
                        onChange={(e) =>
                          setCard(card.id, {
                            groups: card.groups.map((g, j) =>
                              j === gi
                                ? {
                                    ...g,
                                    items: g.items.map((it, k) =>
                                      k === ii ? { ...it, is_free: e.target.checked } : it,
                                    ),
                                  }
                                : g,
                            ),
                          })
                        }
                      />
                      Free
                    </label>

                    <button
                      type="button"
                      className="adm-btn adm-btn-quiet"
                      onClick={() =>
                        setCard(card.id, {
                          groups: card.groups.map((g, j) =>
                            j === gi ? { ...g, items: g.items.filter((_, k) => k !== ii) } : g,
                          ),
                        })
                      }
                    >
                      Remove
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  className="adm-btn adm-btn-quiet"
                  onClick={() =>
                    setCard(card.id, {
                      groups: card.groups.map((g, j) =>
                        j === gi
                          ? { ...g, items: [...g.items, { label: "", price_text: "", is_free: false }] }
                          : g,
                      ),
                    })
                  }
                >
                  + Add an item
                </button>
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* ── Weekly special ── */}
      <div className="adm-panel">
        <h2 className="adm-h2">Weekly special</h2>

        <label className="adm-check" style={{ marginBottom: "1rem" }}>
          <input
            type="checkbox"
            checked={prices.weekly_special.enabled}
            onChange={(e) =>
              setPrices((p) => ({
                ...p,
                weekly_special: { ...p.weekly_special, enabled: e.target.checked },
              }))
            }
          />
          Show the weekly special on the prices page
        </label>

        {(
          [
            ["eyebrow", "Small line above", 40],
            ["title", "Title", 60],
            ["sub", "Line underneath", 120],
            ["cta_label", "Button text", 40],
            ["cta_url", "Where the button goes", 200],
          ] as const
        ).map(([field, label, max]) => (
          <label className="adm-field" key={field}>
            <span className="adm-label">{label}</span>
            <input
              className="adm-input"
              type="text"
              maxLength={max}
              value={prices.weekly_special[field]}
              onChange={(e) =>
                setPrices((p) => ({
                  ...p,
                  weekly_special: { ...p.weekly_special, [field]: e.target.value },
                }))
              }
            />
          </label>
        ))}
      </div>

      <div className="adm-actions">
        <button type="submit" className="adm-btn" disabled={pending}>
          {pending ? "Saving…" : "Save prices"}
        </button>
        {state.message ? (
          <p className={state.ok ? "adm-ok" : "adm-err"} role="status" aria-live="polite">
            {state.message}
          </p>
        ) : (
          <span className="adm-saved-at">Updates all three pages that mention prices.</span>
        )}
      </div>
    </form>
  );
}
