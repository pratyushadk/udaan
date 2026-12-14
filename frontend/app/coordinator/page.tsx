"use client";

import { useCallback, useEffect, useState } from "react";
import { Briefings } from "@/components/briefing";
import { CountUp } from "@/components/count-up";
import { FocusPanel } from "@/components/focus-panel";
import { Photo } from "@/components/photo";
import { Register } from "@/components/register";
import { Shell } from "@/components/shell";
import { api } from "@/lib/api";
import type { BriefingSet, Focus, FocusSuggestion, Session, Summary } from "@/lib/types";

const LINKS = [
  { href: "#briefing", label: "Briefing" },
  { href: "#focus", label: "Next focus" },
  { href: "#register", label: "Session register" },
];

export default function CoordinatorPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [briefing, setBriefing] = useState<BriefingSet | null>(null);
  const [suggestingFocus, setSuggestingFocus] = useState(false);
  const [focus, setFocus] = useState<Focus | null>(null);
  const [history, setHistory] = useState<Focus[]>([]);
  const [loading, setLoading] = useState(true);
  const [briefingLoading, setBriefingLoading] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [error, setError] = useState("");
  const [highlightId, setHighlightId] = useState<number | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const load = useCallback(async () => {
    const [nextSummary, nextSessions, nextInsight, nextFocus, nextHistory] = await Promise.all([
      api<Summary>("/api/summary"),
      api<Session[]>("/api/sessions"),
      api<BriefingSet>("/api/insights/latest"),
      api<Focus | null>("/api/focus/current"),
      api<Focus[]>("/api/focus/history"),
    ]);
    setSummary(nextSummary);
    setSessions(nextSessions);
    setBriefing(nextInsight);
    setFocus(nextFocus);
    setHistory(nextHistory);
  }, []);

  useEffect(() => {
    const stored = sessionStorage.getItem("udaan-new-session");
    if (stored) setHighlightId(Number(stored));
    let cancelled = false;
    load()
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "The workspace could not be opened.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [load]);

  async function refreshBriefing() {
    setBriefingLoading(true);
    setError("");
    try {
      const next = await api<BriefingSet>("/api/insights/generate", { method: "POST" });
      setBriefing(next);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The briefing could not be refreshed.");
    } finally {
      setBriefingLoading(false);
    }
  }

  async function suggestFocus() {
    setSuggestingFocus(true);
    setError("");
    try {
      const suggestion = await api<FocusSuggestion>("/api/focus/suggest", { method: "POST" });
      setBriefing((current) => (current ? { ...current, suggested_focus: suggestion } : current));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "A focus suggestion could not be prepared.");
    } finally {
      setSuggestingFocus(false);
    }
  }

  async function saveFocus(text: string) {
    const saved = await api<Focus>("/api/focus", {
      method: "POST",
      body: JSON.stringify({ text }),
    });
    const nextHistory = await api<Focus[]>("/api/focus/history");
    setFocus(saved);
    setHistory(nextHistory);
    setJustSaved(true);
  }

  async function restore() {
    setResetting(true);
    setError("");
    try {
      await api("/api/demo/reset", { method: "POST" });
      sessionStorage.removeItem("udaan-new-session");
      setHighlightId(null);
      setJustSaved(false);
      setConfirmReset(false);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The sample data could not be restored.");
    } finally {
      setResetting(false);
    }
  }

  const lead = summary?.skill_counts[0];

  return (
    <Shell person="Priya Sharma" role="Programme coordinator" links={LINKS}>
      {error ? <p className="mb-6 text-sm text-rust">{error}</p> : null}
      {loading || !summary ? (
        <p className="text-sm text-muted">Opening the workspace…</p>
      ) : (
        <>
          <section>
            <div>
              <h1 className="font-serif text-3xl leading-tight">What the notes are showing</h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
                Notes stay with the centre they came from. Generate a briefing for each centre, then write the focus every facilitator will see.
              </p>
              <dl className="mt-6 grid grid-cols-3 gap-4">
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.14em] text-muted">Sessions</dt>
                  <dd className="mt-1 font-serif text-3xl">
                    <CountUp value={summary.session_count} />
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.14em] text-muted">Average present</dt>
                  <dd className="mt-1 font-serif text-3xl">
                    <CountUp value={summary.average_attendance} />
                  </dd>
                  <dd className="mt-1 text-xs text-muted">
                    From {summary.attendance_low} to {summary.attendance_high}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.14em] text-muted">
                    {lead ? lead.label : "Skill notes"}
                  </dt>
                  <dd className={`mt-1 font-serif text-3xl ${lead?.id === "letter_sound_bd" ? "text-rust" : ""}`}>
                    <CountUp value={lead?.count ?? 0} />
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          <ul className="mt-8 hidden gap-4 md:grid md:grid-cols-3">
            {summary.centres.map((centre) => (
              <li key={centre.id} className="border border-line bg-white">
                <Photo
                  src={centre.photo_url}
                  alt={`Illustrative photograph for ${centre.name}. Not a picture of this centre.`}
                  className="h-36 w-full object-cover"
                />
                <div className="px-4 py-3">
                  <p className="font-medium">{centre.name}</p>
                  <p className="mt-1 text-sm text-muted">{centre.location_note}</p>
                  <p className="mt-3 text-sm tabular-nums">
                    {centre.latest_attendance} present in the latest session
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <ul className="mt-6 divide-y divide-line border border-line bg-white md:hidden">
            {summary.centres.map((centre) => (
              <li key={centre.id} className="px-4 py-3 text-sm">
                <p className="font-medium">{centre.name}</p>
                <p className="text-muted">{centre.latest_attendance} present in the latest session</p>
              </li>
            ))}
          </ul>

          <div className="mt-8">
            <Briefings
              goal={briefing?.goal ?? ""}
              centres={briefing?.centres ?? []}
              loading={briefingLoading}
              onRefresh={refreshBriefing}
            />
          </div>
          <FocusPanel
            current={focus}
            history={history}
            suggested={briefing?.suggested_focus ?? null}
            suggesting={suggestingFocus}
            justSaved={justSaved}
            onSave={saveFocus}
            onSuggest={suggestFocus}
          />
          <Register sessions={sessions} centres={summary.centres} highlightId={highlightId} />

          <div className="mt-10 border border-pine bg-white px-5 py-4 text-sm">
            <p className="text-[11px] uppercase tracking-[0.16em] text-pine">Start again</p>
            <p className="mt-2 leading-relaxed text-muted">
              This workspace is shared. Restore sample data brings back the original session notes and clears briefings and focuses for everyone.
            </p>
            {confirmReset ? (
              <p className="mt-3">
                Restore the original session notes and clear focuses added since then?{" "}
                <button type="button" onClick={restore} disabled={resetting} className="font-medium text-pine underline-offset-4 hover:underline">
                  {resetting ? "Restoring…" : "Restore"}
                </button>
                <button type="button" onClick={() => setConfirmReset(false)} className="ml-4 text-muted underline-offset-4 hover:underline">
                  Cancel
                </button>
              </p>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="mt-4 border border-pine bg-white px-4 py-2.5 text-sm font-medium text-pine hover:bg-paper"
              >
                Restore sample data
              </button>
            )}
          </div>
        </>
      )}
    </Shell>
  );
}
