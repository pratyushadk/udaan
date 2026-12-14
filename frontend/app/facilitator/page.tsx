"use client";

import { useEffect, useState } from "react";
import { Photo } from "@/components/photo";
import { SessionForm } from "@/components/session-form";
import { Shell } from "@/components/shell";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Centre, Focus, SkillTag, SuggestionSet } from "@/lib/types";

const LINKS = [
  { href: "#current-focus", label: "Current focus" },
  { href: "#suggestions", label: "Suggestions" },
  { href: "#log", label: "Log a session" },
];

const CHOICES = [
  { id: "use", label: "I'll use this" },
  { id: "adapt", label: "I'll adapt this" },
  { id: "skip", label: "Not this time" },
] as const;

export default function FacilitatorPage() {
  const [centres, setCentres] = useState<Centre[]>([]);
  const [tags, setTags] = useState<SkillTag[]>([]);
  const [focus, setFocus] = useState<Focus | null>(null);
  const [suggestions, setSuggestions] = useState<SuggestionSet | null>(null);
  const [loading, setLoading] = useState(true);
  const [suggesting, setSuggesting] = useState(true);
  const [error, setError] = useState("");
  const [ackError, setAckError] = useState("");
  const [acking, setAcking] = useState(false);
  const [centreId, setCentreId] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [nextCentres, nextTags, nextFocus] = await Promise.all([
          api<Centre[]>("/api/centres"),
          api<SkillTag[]>("/api/skill-tags"),
          api<Focus | null>("/api/focus/current"),
        ]);
        if (cancelled) return;
        setCentres(nextCentres);
        setTags(nextTags);
        setFocus(nextFocus);
        setCentreId((current) => current || (nextCentres[0] ? String(nextCentres[0].id) : ""));
        setLoading(false);
      } catch (cause) {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "The workspace could not be opened.");
          setLoading(false);
          setSuggesting(false);
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!centreId || !focus) {
      setSuggestions(null);
      setSuggesting(false);
      return;
    }
    let cancelled = false;
    setSuggesting(true);
    api<SuggestionSet>(`/api/suggestions?centre_id=${centreId}`)
      .then((next) => {
        if (!cancelled) setSuggestions(next);
      })
      .catch(() => {
        if (!cancelled) setSuggestions(null);
      })
      .finally(() => {
        if (!cancelled) setSuggesting(false);
      });
    return () => {
      cancelled = true;
    };
  }, [centreId, focus]);

  async function acknowledge(choice: (typeof CHOICES)[number]["id"]) {
    setAcking(true);
    setAckError("");
    try {
      const next = await api<Focus>("/api/focus/acknowledge", {
        method: "POST",
        body: JSON.stringify({ choice }),
      });
      setFocus(next);
    } catch (cause) {
      setAckError(cause instanceof Error ? cause.message : "That response could not be saved.");
    } finally {
      setAcking(false);
    }
  }

  const headerCentre = centres.find((centre) => String(centre.id) === centreId) ?? centres[0];

  return (
    <Shell person="Ramesh Kumar" role="Centre facilitator" links={LINKS}>
      {error ? <p className="mb-6 text-sm text-rust">{error}</p> : null}
      {loading ? (
        <p className="text-sm text-muted">Opening the workspace…</p>
      ) : (
        <div className="max-w-2xl">
          <label className="mb-4 block text-sm font-medium">
            Centre you are working at
            <select
              value={centreId}
              onChange={(event) => setCentreId(event.target.value)}
              className="mt-2 w-full border border-line bg-white px-3 py-3 text-base font-normal"
            >
              {centres.map((centre) => (
                <option key={centre.id} value={centre.id}>
                  {centre.name}
                </option>
              ))}
            </select>
          </label>

          {headerCentre ? (
            <figure className="mb-6 border border-line bg-white">
              <Photo
                key={headerCentre.photo_url}
                src={headerCentre.photo_url}
                alt={`Illustrative photograph. Not a picture of ${headerCentre.name}.`}
                className="h-56 w-full object-cover object-center"
              />
              <figcaption className="px-4 py-3 text-sm">
                <span className="font-medium">{headerCentre.name}</span>
                <span className="mt-1 block text-muted">Illustrative photographs, not of a Udaan centre. From Pexels.</span>
              </figcaption>
            </figure>
          ) : null}

          <article id="current-focus" className="border border-line bg-white px-5 py-5">
            <h1 className="text-[11px] uppercase tracking-[0.16em] text-muted">Current focus</h1>
            {focus ? (
              <>
                <p className="mt-3 text-base leading-relaxed">{focus.text}</p>
                <p className="mt-3 text-sm text-muted">Set {formatDate(focus.created_at)} · sent to every facilitator</p>
              </>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-muted">
                No focus has been set yet. You can still log today’s session.
              </p>
            )}
          </article>

          <section id="suggestions" className="mt-6">
            <h2 className="text-[11px] uppercase tracking-[0.16em] text-muted">Advisory suggestions</h2>
            {!focus ? (
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Suggestions appear after the coordinator sets the next focus. They will use your centre’s notes and that focus.
              </p>
            ) : suggesting ? (
              <p className="mt-3 text-sm text-muted">Preparing suggestions for {headerCentre?.name ?? "this centre"}…</p>
            ) : suggestions && suggestions.ready && suggestions.suggestions.length > 0 ? (
              <>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  For {suggestions.centre_name}, using the notes already logged here and the focus above. You decide whether to use them.
                </p>
                <div className="mt-4 space-y-3">
                  {suggestions.suggestions.map((item) => (
                    <article key={item.text} className="border border-line bg-white px-5 py-4">
                      <p className="text-[11px] uppercase tracking-[0.14em] text-rust">Advisory suggestion – facilitator decides</p>
                      <p className="mt-3 text-sm leading-relaxed">{item.text}</p>
                      <p className="mt-3 text-xs text-muted">{item.source_note}</p>
                    </article>
                  ))}
                </div>
                <div className="mt-4 flex flex-col border border-line sm:flex-row" role="group" aria-label="Respond to the suggestion">
                  {CHOICES.map((choice) => {
                    const selected = focus?.acknowledgement === choice.id;
                    return (
                      <button
                        key={choice.id}
                        type="button"
                        aria-pressed={selected}
                        disabled={acking || !focus}
                        onClick={() => acknowledge(choice.id)}
                        className={`px-4 py-3 text-sm transition-colors ${
                          selected ? "bg-pine text-white" : "bg-white text-ink hover:bg-paper"
                        } disabled:opacity-60`}
                      >
                        {choice.label}
                      </button>
                    );
                  })}
                </div>
                {focus?.acknowledgement ? (
                  <p className="mt-3 text-sm text-pine" aria-live="polite">
                    Noted. The suggestion stays advisory.
                  </p>
                ) : null}
                {ackError ? <p className="mt-3 text-sm text-rust">{ackError}</p> : null}
              </>
            ) : (
              <p className="mt-3 text-sm text-muted">No suggestion is ready for the recent notes.</p>
            )}
          </section>

          <div className="mt-6">
            <SessionForm centres={centres} tags={tags} centreId={centreId} onCentreChange={setCentreId} />
          </div>
        </div>
      )}
    </Shell>
  );
}
