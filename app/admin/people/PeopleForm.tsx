"use client";

import { useActionState, useState } from "react";

import type { AdminsContent } from "../../lib/schema.ts";
import { initialSaveState } from "../formState.ts";
import { savePeople } from "./actions.ts";

export default function PeopleForm({
  initial,
  currentEmail,
}: {
  initial: AdminsContent;
  currentEmail: string;
}) {
  const [people, setPeople] = useState(initial.people);
  const [state, formAction, pending] = useActionState(savePeople, initialSaveState);

  const update = (index: number, patch: Partial<(typeof people)[number]>) =>
    setPeople((list) => list.map((p, i) => (i === index ? { ...p, ...patch } : p)));

  const remove = (index: number) => setPeople((list) => list.filter((_, i) => i !== index));

  const add = () => setPeople((list) => [...list, { email: "", label: "" }]);

  return (
    <form action={formAction}>
      <input type="hidden" name="payload" value={JSON.stringify({ people })} />

      <div className="adm-panel">
        <h2 className="adm-h2">Accounts</h2>
        <p className="adm-hint">
          Anyone listed can change prices, hours and the pop-up notice. Signing in needs only the
          address, so add people you trust and remove them when they no longer need it. There must
          always be at least one, including yourself &mdash; otherwise nobody could open this page
          again.
        </p>

        {people.length === 0 && (
          <p className="adm-empty">Nobody can sign in. Add at least one person before saving.</p>
        )}

        {people.map((person, index) => (
          <div className="adm-person" key={index}>
            <label className="adm-field">
              <span className="adm-label">Email address</span>
              <input
                className="adm-input"
                type="email"
                value={person.email}
                onChange={(e) => update(index, { email: e.target.value })}
                placeholder="name@example.com"
              />
            </label>

            <label className="adm-field">
              <span className="adm-label">Name (optional)</span>
              <input
                className="adm-input"
                type="text"
                value={person.label}
                maxLength={60}
                onChange={(e) => update(index, { label: e.target.value })}
                placeholder="So you remember who this is"
              />
            </label>

            <button
              type="button"
              className="adm-btn adm-btn-quiet"
              onClick={() => remove(index)}
              disabled={person.email.trim().toLowerCase() === currentEmail.toLowerCase()}
              title={
                person.email.trim().toLowerCase() === currentEmail.toLowerCase()
                  ? "You cannot remove your own access here."
                  : undefined
              }
            >
              Remove
            </button>
          </div>
        ))}

        <button type="button" className="adm-btn adm-btn-quiet" onClick={add}>
          + Add a person
        </button>
      </div>

      <div className="adm-actions">
        <button type="submit" className="adm-btn" disabled={pending}>
          {pending ? "Saving…" : "Save who can sign in"}
        </button>
        {state.message ? (
          <p className={state.ok ? "adm-ok" : "adm-err"} role="status" aria-live="polite">
            {state.message}
          </p>
        ) : (
          <span className="adm-saved-at">Changes apply the next time someone signs in.</span>
        )}
      </div>
    </form>
  );
}
