"use client";

import { useActionState, useState } from "react";

import "../../styles/schedule-notice.css";
import NoticeCardBody from "../../components/NoticeCardBody";
import { noticeIsLive } from "../../lib/hours.ts";
import type { ContentOf } from "../../lib/schema.ts";
import { initialSaveState } from "../formState.ts";
import { saveNotice } from "./actions.ts";

type Notice = ContentOf<"notice">;

/** Why the notice is or is not on the site right now, in plain words. */
function liveStatus(notice: Notice, today: string): { live: boolean; because: string } {
  if (!notice.enabled) {
    return { live: false, because: "The switch below is off, so nothing is showing." };
  }
  if (notice.starts_on && today < notice.starts_on) {
    return { live: false, because: `Not showing yet — it starts on ${notice.starts_on}.` };
  }
  if (notice.ends_on && today > notice.ends_on) {
    return { live: false, because: `Finished — it stopped after ${notice.ends_on}.` };
  }
  return {
    live: noticeIsLive(notice, today),
    because: notice.ends_on
      ? `Showing on the website now, until the end of ${notice.ends_on}.`
      : "Showing on the website now. It will keep showing until you switch it off.",
  };
}

export default function NoticeForm({
  initial,
  images,
  today,
}: {
  initial: Notice;
  images: string[];
  today: string;
}) {
  const [notice, setNotice] = useState<Notice>(initial);
  const [state, formAction, pending] = useActionState(saveNotice, initialSaveState);

  const set = (patch: Partial<Notice>) => setNotice((n) => ({ ...n, ...patch }));

  const setRow = (index: number, patch: Partial<Notice["rows"][number]>) =>
    setNotice((n) => ({
      ...n,
      rows: n.rows.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    }));

  const addRow = () =>
    setNotice((n) => ({ ...n, rows: [...n.rows, { label: "", time: "" }] }));

  const removeRow = (index: number) =>
    setNotice((n) => ({ ...n, rows: n.rows.filter((_, i) => i !== index) }));

  const status = liveStatus(notice, today);

  return (
    <form action={formAction}>
      <input type="hidden" name="payload" value={JSON.stringify(notice)} />

      {/* ── On / off, and why ── */}
      <div className="adm-panel">
        <label className="adm-check" style={{ fontSize: "1.05rem" }}>
          <input
            type="checkbox"
            checked={notice.enabled}
            onChange={(e) => set({ enabled: e.target.checked })}
          />
          Show this pop-up on the website
        </label>
        <p className="adm-hint">
          <span className={status.live ? "adm-badge adm-badge-on" : "adm-badge adm-badge-off"}>
            {status.live ? "Showing" : "Hidden"}
          </span>{" "}
          {status.because}
        </p>
      </div>

      {/* ── Live preview ── */}
      <div className="adm-panel">
        <h2 className="adm-h2">What visitors will see</h2>
        <p className="adm-hint" style={{ marginTop: 0, marginBottom: "0.9rem" }}>
          This updates as you type. It is the same card the website shows.
        </p>
        <div className="adm-preview">
          <div className="notice-card adm-preview-card">
            <NoticeCardBody notice={notice} titleId="adm-preview-title" />
          </div>
        </div>
      </div>

      {/* ── Wording ── */}
      <div className="adm-panel">
        <h2 className="adm-h2">Wording</h2>

        <label className="adm-field">
          <span className="adm-label">Small line above the title</span>
          <input
            className="adm-input"
            type="text"
            maxLength={40}
            value={notice.eyebrow}
            placeholder="Attention"
            onChange={(e) => set({ eyebrow: e.target.value })}
          />
        </label>

        <label className="adm-field">
          <span className="adm-label">Title</span>
          <input
            className="adm-input"
            type="text"
            maxLength={60}
            required
            value={notice.title}
            placeholder="Limited Schedule"
            onChange={(e) => set({ title: e.target.value })}
          />
        </label>

        <label className="adm-field">
          <span className="adm-label">Line underneath (optional)</span>
          <input
            className="adm-input"
            type="text"
            maxLength={80}
            value={notice.subtitle}
            placeholder="Fri 12/18 and Sat 12/19"
            onChange={(e) => set({ subtitle: e.target.value })}
          />
        </label>
      </div>

      {/* ── The list of times ── */}
      <div className="adm-panel">
        <h2 className="adm-h2">Lines in the middle</h2>
        <p className="adm-hint" style={{ marginTop: 0, marginBottom: "0.9rem" }}>
          One line per day, like “12/18 Fri” and “10:30 AM – 4:00 PM”. Leave it empty for a notice
          that is only a message.
        </p>

        {notice.rows.length === 0 && <p className="adm-empty">No lines.</p>}

        {notice.rows.map((row, i) => (
          <div key={i} className="adm-row">
            <label className="adm-field">
              <span className="adm-label">Left side</span>
              <input
                className="adm-input"
                type="text"
                maxLength={40}
                value={row.label}
                placeholder="12/18 Fri"
                onChange={(e) => setRow(i, { label: e.target.value })}
              />
            </label>
            <label className="adm-field">
              <span className="adm-label">Right side</span>
              <input
                className="adm-input"
                type="text"
                maxLength={40}
                value={row.time}
                placeholder="10:30 AM – 4:00 PM"
                onChange={(e) => setRow(i, { time: e.target.value })}
              />
            </label>
            <button type="button" className="adm-btn adm-btn-quiet" onClick={() => removeRow(i)}>
              Remove
            </button>
          </div>
        ))}

        {notice.rows.length < 7 && (
          <button type="button" className="adm-btn adm-btn-quiet" onClick={addRow}>
            + Add a line
          </button>
        )}
      </div>

      {/* ── Picture ── */}
      <div className="adm-panel">
        <h2 className="adm-h2">Picture</h2>
        <label className="adm-field">
          <span className="adm-label">Image at the top</span>
          <select
            className="adm-select"
            value={notice.image}
            onChange={(e) => set({ image: e.target.value })}
          >
            <option value="">No picture</option>
            {images.map((src) => (
              <option key={src} value={src}>
                {src.replace("/images/", "")}
              </option>
            ))}
          </select>
          <span className="adm-hint">
            These are the pictures already on the website. To use a new one, send it to Barlos.
          </span>
        </label>

        {notice.image && (
          <label className="adm-field">
            <span className="adm-label">Description of the picture</span>
            <input
              className="adm-input"
              type="text"
              maxLength={120}
              value={notice.image_alt}
              placeholder="Splash Hound USA logo"
              onChange={(e) => set({ image_alt: e.target.value })}
            />
            <span className="adm-hint">
              Read aloud to visitors who cannot see the picture. A short description is enough.
            </span>
          </label>
        )}
      </div>

      {/* ── Button ── */}
      <div className="adm-panel">
        <h2 className="adm-h2">Button (optional)</h2>
        <div className="adm-row" style={{ border: "none", padding: 0, background: "none" }}>
          <label className="adm-field">
            <span className="adm-label">Button text</span>
            <input
              className="adm-input"
              type="text"
              maxLength={40}
              value={notice.link_label}
              placeholder="See all hours"
              onChange={(e) => set({ link_label: e.target.value })}
            />
          </label>
          <label className="adm-field">
            <span className="adm-label">Where it goes</span>
            <input
              className="adm-input"
              type="text"
              value={notice.link_href}
              placeholder="/visit-us"
              onChange={(e) => set({ link_href: e.target.value })}
            />
          </label>
        </div>
        <p className="adm-hint">
          A page on this site such as <code>/visit-us</code>, or a full address starting with{" "}
          <code>https://</code>. Both boxes need filling in for the button to appear.
        </p>
      </div>

      {/* ── Dates ── */}
      <div className="adm-panel">
        <h2 className="adm-h2">When to show it</h2>
        <p className="adm-hint" style={{ marginTop: 0, marginBottom: "0.9rem" }}>
          Leave both empty to show it until you switch it off. Setting an end date means you do not
          have to remember to come back and turn it off.
        </p>
        <div className="adm-row" style={{ border: "none", padding: 0, background: "none" }}>
          <label className="adm-field">
            <span className="adm-label">Start showing on</span>
            <input
              className="adm-input"
              type="date"
              value={notice.starts_on}
              onChange={(e) => set({ starts_on: e.target.value })}
            />
          </label>
          <label className="adm-field">
            <span className="adm-label">Stop showing after</span>
            <input
              className="adm-input"
              type="date"
              value={notice.ends_on}
              onChange={(e) => set({ ends_on: e.target.value })}
            />
          </label>
        </div>
      </div>

      <div className="adm-actions">
        <button type="submit" className="adm-btn" disabled={pending}>
          {pending ? "Saving…" : "Save notice"}
        </button>
        {state.message ? (
          <p className={state.ok ? "adm-ok" : "adm-err"} role="status" aria-live="polite">
            {state.message}
          </p>
        ) : (
          <span className="adm-saved-at">Saving shows the notice again to anyone who had already closed it.</span>
        )}
      </div>
    </form>
  );
}
