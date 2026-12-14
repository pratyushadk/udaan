"use client";

import { useEffect, useState } from "react";
import type { Centre, Session, SkillTag } from "@/lib/types";
import { todayInput } from "@/lib/format";
import { api } from "@/lib/api";

export function SessionForm({
  centres,
  tags,
  centreId,
  onCentreChange,
}: {
  centres: Centre[];
  tags: SkillTag[];
  centreId: string;
  onCentreChange: (id: string) => void;
}) {
  const [date, setDate] = useState("");

  useEffect(() => {
    setDate(todayInput());
  }, []);
  const [present, setPresent] = useState("");
  const [observation, setObservation] = useState("");
  const [skill, setSkill] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const count = Number(present);
    if (!centreId) {
      setError("Choose the centre.");
      return;
    }
    if (!date) {
      setError("Enter the session date.");
      return;
    }
    if (!Number.isInteger(count) || count < 0 || count > 80) {
      setError("Enter how many children were present, from 0 to 80.");
      return;
    }
    if (observation.trim().length < 8) {
      setError("Write a sentence or two about what you noticed.");
      return;
    }
    setSending(true);
    setError("");
    setSaved("");
    try {
      const created = await api<Session>("/api/sessions", {
        method: "POST",
        body: JSON.stringify({
          centre_id: Number(centreId),
          date,
          children_present: count,
          observation: observation.trim(),
          skill_tag: skill || null,
        }),
      });
      sessionStorage.setItem("udaan-new-session", String(created.id));
      setObservation("");
      setSkill("");
      setSaved("Session saved. The coordinator can see it in the register.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The session could not be saved.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form id="log" onSubmit={submit} className="border border-line bg-white px-5 py-6">
      <h2 className="text-[11px] uppercase tracking-[0.16em] text-muted">Log a session</h2>
      <p className="mt-3 text-sm leading-relaxed text-muted">A short note is enough. Write what you saw, not a judgement of the children.</p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Centre
          <select
            value={centreId}
            onChange={(event) => onCentreChange(event.target.value)}
            className="mt-2 w-full border border-line bg-white px-3 py-3 text-base font-normal"
          >
            {centres.map((centre) => (
              <option key={centre.id} value={centre.id}>
                {centre.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Date
          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="mt-2 w-full border border-line bg-white px-3 py-3 text-base font-normal"
          />
        </label>
      </div>

      <label className="mt-4 block text-sm font-medium">
        Children present
        <input
          inputMode="numeric"
          value={present}
          onChange={(event) => setPresent(event.target.value)}
          className="mt-2 w-full border border-line bg-white px-3 py-3 text-base font-normal tabular-nums"
        />
      </label>

      <label className="mt-4 block text-sm font-medium">
        What did you notice?
        <textarea
          value={observation}
          onChange={(event) => setObservation(event.target.value)}
          rows={4}
          className="mt-2 w-full border border-line bg-white px-3 py-3 text-base font-normal leading-relaxed"
        />
      </label>

      <label className="mt-4 block text-sm font-medium">
        Skill, if one stood out
        <select
          value={skill}
          onChange={(event) => setSkill(event.target.value)}
          className="mt-2 w-full border border-line bg-white px-3 py-3 text-base font-normal"
        >
          <option value="">No single skill</option>
          {tags.map((tag) => (
            <option key={tag.id} value={tag.id}>
              {tag.label}
            </option>
          ))}
        </select>
      </label>

      {error ? <p className="mt-3 text-sm text-rust">{error}</p> : null}
      {saved ? (
        <p className="mt-3 text-sm text-pine" aria-live="polite">
          {saved}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={sending}
        className="mt-5 w-full bg-pine px-4 py-3 text-sm font-medium text-white hover:bg-pineink disabled:opacity-60 sm:w-auto"
      >
        {sending ? "Saving…" : "Save session"}
      </button>
    </form>
  );
}
