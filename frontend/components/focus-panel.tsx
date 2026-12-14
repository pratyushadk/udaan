"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { Focus, FocusSuggestion } from "@/lib/types";
import { formatDate } from "@/lib/format";

export function FocusPanel({
  current,
  history,
  suggested,
  suggesting,
  justSaved,
  onSave,
  onSuggest,
}: {
  current: Focus | null;
  history: Focus[];
  suggested: FocusSuggestion | null;
  suggesting: boolean;
  justSaved: boolean;
  onSave: (text: string) => Promise<void>;
  onSuggest: () => Promise<void>;
}) {
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const calm = mounted && reduce === true;
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const earlier = history.filter((item) => !item.is_active);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const next = text.trim();
    if (next.length < 8) {
      setError("Write the focus in a sentence the facilitators can use.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSave(next);
      setText("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The focus could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section id="focus" className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.9fr)]">
      <form onSubmit={submit} className="border border-line bg-white px-5 py-6 sm:px-7">
        <h2 className="text-[11px] uppercase tracking-[0.16em] text-muted">Next focus</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          The suggestion below is for you to read. It is not sent. Write the instruction yourself, then save it. Every facilitator will see what you save.
        </p>
        {suggested ? (
          <div className="mt-5 border border-line bg-paper px-4 py-4">
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted">Suggested from the programme goal and the centre briefings</p>
            <p className="mt-2 text-sm leading-relaxed">{suggested.text}</p>
            <button
              type="button"
              onClick={() => setText(suggested.text)}
              className="mt-3 text-sm text-pine underline-offset-4 hover:underline"
            >
              Use this wording in the box
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void onSuggest()}
            disabled={suggesting}
            className="mt-4 text-sm text-pine underline-offset-4 hover:underline disabled:text-muted"
          >
            {suggesting ? "Preparing a suggestion…" : "Suggest a focus"}
          </button>
        )}
        <label className="mt-5 block text-sm font-medium" htmlFor="focus-text">
          Instruction
        </label>
        <textarea
          id="focus-text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={5}
          className="mt-2 w-full border border-line bg-white px-3 py-3 text-base leading-relaxed text-ink"
          placeholder="This week, spend the first ten minutes on…"
        />
        {error ? <p className="mt-2 text-sm text-rust">{error}</p> : null}
        <button
          type="submit"
          disabled={saving}
          className="mt-4 bg-pine px-4 py-2.5 text-sm font-medium text-white hover:bg-pineink disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save focus"}
        </button>
        <div className="mt-8 border-t border-line pt-5">
          <h3 className="text-[11px] uppercase tracking-[0.16em] text-muted">Earlier instructions</h3>
          {earlier.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No earlier instruction yet.</p>
          ) : (
            <ul className="mt-3 space-y-4">
              {earlier.map((item) => (
                <li key={item.id}>
                  <p className="text-xs text-muted">{formatDate(item.created_at)}</p>
                  <p className="mt-1 text-sm leading-relaxed">{item.text}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </form>

      <div>
        {current ? (
          <motion.div
            key={justSaved ? `new-${current.id}` : `held-${current.id}`}
            initial={justSaved && !calm ? { opacity: 0, y: 16 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24 }}
            className="border border-line bg-white p-4"
          >
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted">Message prepared for the facilitators’ group</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">Preview in this prototype. It is not sent to WhatsApp.</p>
            <div className="mt-4 bg-[#ECE5DD] p-4">
              <div className="max-w-sm bg-[#DCF8C6] px-3 py-2 text-[15px] leading-snug text-[#111] shadow-sm">
                <p className="whitespace-pre-wrap">{current.whatsapp_message}</p>
                <p className="mt-1 text-right text-[11px] text-[#667781]">To every facilitator · {formatDate(current.created_at)}</p>
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="border border-line bg-white px-5 py-6 text-sm leading-relaxed text-muted">
            The message preview appears here after you save a focus.
          </div>
        )}
      </div>
    </section>
  );
}
