"use client";

import { useActionState, useState } from "react";

import { DAY_KEYS, type Closure, type DayHours, type DayKey, type Hours, type HoursOverride } from "../../lib/hours.ts";
import { initialSaveState } from "../formState.ts";
import { saveHours } from "./actions.ts";

/**
 * "Dec 24" for a collapsed summary. Built from the parts rather than
 * new Date(iso), which parses as UTC and can show the day before.
 */
function shortDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function dateRange(from: string, to: string): string {
  const start = shortDate(from);
  return from === to ? start : `${start} – ${shortDate(to)}`;
}

function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** One seven-day grid. Used for normal hours and for each temporary block. */
function WeekEditor({
  week,
  onChange,
  idPrefix,
}: {
  week: DayHours[];
  onChange: (next: DayHours[]) => void;
  idPrefix: string;
}) {
  const setDay = (index: number, patch: Partial<DayHours>) =>
    onChange(week.map((day, i) => (i === index ? { ...day, ...patch } : day)));

  return (
    <div className="adm-week">
      {week.map((day, i) => (
        <div key={day.day} className={day.is_closed ? "adm-day adm-day-closed" : "adm-day"}>
          <span className="adm-day-name">{day.day}</span>

          <div className="adm-day-times">
            <input
              className="adm-input"
              type="time"
              step={900}
              value={day.open}
              disabled={day.is_closed}
              onChange={(e) => setDay(i, { open: e.target.value })}
              aria-label={`${day.day} opening time`}
              id={`${idPrefix}-${day.day}-open`}
            />
            <span className="adm-day-dash">to</span>
            <input
              className="adm-input"
              type="time"
              step={900}
              value={day.close}
              disabled={day.is_closed}
              onChange={(e) => setDay(i, { close: e.target.value })}
              aria-label={`${day.day} closing time`}
              id={`${idPrefix}-${day.day}-close`}
            />
          </div>

          <label className="adm-check">
            <input
              type="checkbox"
              checked={day.is_closed}
              onChange={(e) => setDay(i, { is_closed: e.target.checked })}
            />
            Closed
          </label>
        </div>
      ))}
    </div>
  );
}

export default function HoursForm({ initial, today }: { initial: Hours; today: string }) {
  const [hours, setHours] = useState<Hours>(initial);
  const [state, formAction, pending] = useActionState(saveHours, initialSaveState);

  // Collapsed by default: a holiday week is ~800px open, so two of them bury
  // everything below. A block you just added opens, since you came here to fill it in.
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(new Set());

  const setOpen = (id: string, open: boolean) =>
    setOpenIds((ids) => {
      const next = new Set(ids);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });

  const addAndOpenOverride = () => {
    const id = newId();
    setHours((h) => ({
      ...h,
      overrides: [
        ...h.overrides,
        {
          id,
          label: "",
          starts_on: today,
          ends_on: today,
          week: h.week.map((d) => ({ ...d })),
          highlight_days: [],
        },
      ],
    }));
    setOpen(id, true);
  };

  const setOverride = (id: string, patch: Partial<HoursOverride>) =>
    setHours((h) => ({
      ...h,
      overrides: h.overrides.map((o) => (o.id === id ? { ...o, ...patch } : o)),
    }));

  const removeOverride = (id: string) =>
    setHours((h) => ({ ...h, overrides: h.overrides.filter((o) => o.id !== id) }));

  const toggleHighlight = (id: string, day: DayKey) =>
    setHours((h) => ({
      ...h,
      overrides: h.overrides.map((o) =>
        o.id === id
          ? {
              ...o,
              highlight_days: o.highlight_days.includes(day)
                ? o.highlight_days.filter((d) => d !== day)
                : [...o.highlight_days, day],
            }
          : o,
      ),
    }));

  const addClosure = () =>
    setHours((h) => ({
      ...h,
      closures: [...h.closures, { on: today, is_closed: false, open: "10:30", close: "15:00", note: "" }],
    }));

  const setClosure = (index: number, patch: Partial<Closure>) =>
    setHours((h) => ({
      ...h,
      closures: h.closures.map((c, i) => (i === index ? { ...c, ...patch } : c)),
    }));

  const removeClosure = (index: number) =>
    setHours((h) => ({ ...h, closures: h.closures.filter((_, i) => i !== index) }));

  return (
    <form action={formAction}>
      <input type="hidden" name="payload" value={JSON.stringify(hours)} />

      {/* ── Normal weekly hours ── */}
      <div className="adm-panel">
        <h2 className="adm-h2">Normal weekly hours</h2>
        <p className="adm-hint" style={{ marginTop: 0, marginBottom: "0.9rem" }}>
          The hours shown on the website most of the time.
        </p>
        <WeekEditor
          week={hours.week}
          idPrefix="week"
          onChange={(week) => setHours((h) => ({ ...h, week }))}
        />
      </div>

      {/* ── Temporary hours ── */}
      <div className="adm-panel">
        <h2 className="adm-h2">Temporary hours</h2>
        <p className="adm-hint" style={{ marginTop: 0, marginBottom: "0.9rem" }}>
          For holiday weeks. These replace the normal hours between the two dates, then stop on
          their own — there is nothing to remember to undo.
        </p>

        {hours.overrides.length === 0 && (
          <p className="adm-empty">No temporary hours set.</p>
        )}

        {hours.overrides.map((override) => (
          <details
            key={override.id}
            className="adm-block"
            open={openIds.has(override.id)}
            onToggle={(e) => setOpen(override.id, e.currentTarget.open)}
          >
            <summary className="adm-block-summary">
              <span className="adm-block-head">
                <span className="adm-block-title">{override.label || "Untitled"}</span>
                <span className="adm-block-dates">
                  {dateRange(override.starts_on, override.ends_on)}
                </span>
              </span>
              <span className="adm-block-toggle" aria-hidden="true" />
            </summary>

            <div className="adm-block-body">
              <div className="adm-block-fields">
                <label className="adm-field adm-field-wide">
                  <span className="adm-label">Name</span>
                  <input
                    className="adm-input"
                    type="text"
                    value={override.label}
                    maxLength={60}
                    placeholder="Thanksgiving Hours"
                    onChange={(e) => setOverride(override.id, { label: e.target.value })}
                  />
                </label>
                <label className="adm-field">
                  <span className="adm-label">First day</span>
                  <input
                    className="adm-input"
                    type="date"
                    value={override.starts_on}
                    onChange={(e) => setOverride(override.id, { starts_on: e.target.value })}
                  />
                </label>
                <label className="adm-field">
                  <span className="adm-label">Last day</span>
                  <input
                    className="adm-input"
                    type="date"
                    value={override.ends_on}
                    onChange={(e) => setOverride(override.id, { ends_on: e.target.value })}
                  />
                </label>
              </div>

              <WeekEditor
                week={override.week}
                idPrefix={override.id}
                onChange={(week) => setOverride(override.id, { week })}
              />

              <fieldset className="adm-block-highlight">
                <legend className="adm-label">Highlight these days</legend>
                <p className="adm-hint">
                  Shown in bold on the website. Use it for the days that are actually different.
                </p>
                <div className="adm-check-row">
                  {DAY_KEYS.map((day) => (
                    <label key={day} className="adm-check">
                      <input
                        type="checkbox"
                        checked={override.highlight_days.includes(day)}
                        onChange={() => toggleHighlight(override.id, day)}
                      />
                      {day}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="adm-block-foot">
                <button
                  type="button"
                  className="adm-btn adm-btn-quiet"
                  onClick={() => removeOverride(override.id)}
                >
                  Remove these hours
                </button>
              </div>
            </div>
          </details>
        ))}

        <button type="button" className="adm-btn adm-btn-quiet" onClick={addAndOpenOverride}>
          + Add temporary hours
        </button>
      </div>

      {/* ── One-off days ── */}
      <div className="adm-panel">
        <h2 className="adm-h2">Special single days</h2>
        <p className="adm-hint" style={{ marginTop: 0, marginBottom: "0.9rem" }}>
          One-off days such as New Year's Eve. They disappear from the website by themselves once
          the date has passed.
        </p>

        {hours.closures.length === 0 && <p className="adm-empty">No special days set.</p>}

        {hours.closures.map((closure, i) => (
          <div key={`${closure.on}-${i}`} className="adm-row">
            <label className="adm-field" style={{ flex: "1 1 9rem" }}>
              <span className="adm-label">Date</span>
              <input
                className="adm-input"
                type="date"
                value={closure.on}
                onChange={(e) => setClosure(i, { on: e.target.value })}
              />
            </label>

            <label className="adm-field" style={{ flex: "0 0 auto" }}>
              <span className="adm-label">Closed?</span>
              <label className="adm-check" style={{ minHeight: "2.9rem" }}>
                <input
                  type="checkbox"
                  checked={closure.is_closed}
                  onChange={(e) => setClosure(i, { is_closed: e.target.checked })}
                />
                Closed all day
              </label>
            </label>

            {!closure.is_closed && (
              <>
                <label className="adm-field" style={{ flex: "1 1 7rem" }}>
                  <span className="adm-label">Opens</span>
                  <input
                    className="adm-input"
                    type="time"
                    step={900}
                    value={closure.open}
                    onChange={(e) => setClosure(i, { open: e.target.value })}
                  />
                </label>
                <label className="adm-field" style={{ flex: "1 1 7rem" }}>
                  <span className="adm-label">Closes</span>
                  <input
                    className="adm-input"
                    type="time"
                    step={900}
                    value={closure.close}
                    onChange={(e) => setClosure(i, { close: e.target.value })}
                  />
                </label>
              </>
            )}

            <label className="adm-field" style={{ flex: "2 1 10rem" }}>
              <span className="adm-label">Note (optional)</span>
              <input
                className="adm-input"
                type="text"
                maxLength={80}
                value={closure.note}
                placeholder="New Year's Eve"
                onChange={(e) => setClosure(i, { note: e.target.value })}
              />
            </label>

            <button type="button" className="adm-btn adm-btn-quiet" onClick={() => removeClosure(i)}>
              Remove
            </button>
          </div>
        ))}

        <button type="button" className="adm-btn adm-btn-quiet" onClick={addClosure}>
          + Add a special day
        </button>
      </div>

      <div className="adm-actions">
        <button type="submit" className="adm-btn" disabled={pending}>
          {pending ? "Saving…" : "Save hours"}
        </button>
        {state.message ? (
          <p className={state.ok ? "adm-ok" : "adm-err"} role="status" aria-live="polite">
            {state.message}
          </p>
        ) : (
          <span className="adm-saved-at">Changes go live within a few minutes.</span>
        )}
      </div>
    </form>
  );
}
