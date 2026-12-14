"use client";

import { useMemo, useState } from "react";
import type { Centre, Session } from "@/lib/types";
import { formatDate } from "@/lib/format";

export function Register({
  sessions,
  centres,
  highlightId,
}: {
  sessions: Session[];
  centres: Centre[];
  highlightId: number | null;
}) {
  const [centreId, setCentreId] = useState("all");
  const visible = useMemo(
    () => (centreId === "all" ? sessions : sessions.filter((session) => String(session.centre_id) === centreId)),
    [centreId, sessions],
  );

  return (
    <section id="register" className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[11px] uppercase tracking-[0.16em] text-muted">Session register</h2>
          <p className="mt-2 text-sm text-muted">Figures above are for all centres. This list can be limited to one.</p>
        </div>
        <label className="text-sm text-ink">
          <span className="mr-2 text-muted">Show</span>
          <select
            value={centreId}
            onChange={(event) => setCentreId(event.target.value)}
            className="border border-line bg-white px-3 py-2 text-base text-ink"
          >
            <option value="all">All centres</option>
            {centres.map((centre) => (
              <option key={centre.id} value={centre.id}>
                {centre.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {visible.length === 0 ? (
        <p className="mt-4 border border-line bg-white px-5 py-6 text-sm text-muted">No sessions for this centre in the register.</p>
      ) : (
        <>
          <div className="mt-4 hidden border border-line bg-white md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line text-[11px] uppercase tracking-[0.14em] text-muted">
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Centre</th>
                  <th className="px-4 py-3 font-medium">Present</th>
                  <th className="px-4 py-3 font-medium">Skill</th>
                  <th className="px-4 py-3 font-medium">Observation</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((session) => (
                  <tr
                    key={session.id}
                    className={`border-b border-line align-top last:border-b-0 ${session.id === highlightId ? "row-wash" : ""}`}
                  >
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums">{formatDate(session.date)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{session.centre_name}</td>
                    <td className="px-4 py-3 tabular-nums">{session.children_present}</td>
                    <td className="px-4 py-3">
                      {session.skill_label ? (
                        <span
                          className={`inline-block px-2 py-1 text-xs ${
                            session.skill_tag === "letter_sound_bd" ? "bg-rustsoft text-rust" : "bg-paper text-ink"
                          }`}
                        >
                          {session.skill_label}
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 leading-relaxed">{session.observation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="mt-4 space-y-3 md:hidden">
            {visible.map((session) => (
              <li
                key={session.id}
                className={`border border-line bg-white px-4 py-4 text-sm ${session.id === highlightId ? "row-wash" : ""}`}
              >
                <p className="text-muted">
                  {formatDate(session.date)} · {session.centre_name} · {session.children_present} present
                </p>
                {session.skill_label ? <p className="mt-2 text-xs uppercase tracking-[0.12em] text-muted">{session.skill_label}</p> : null}
                <p className="mt-2 leading-relaxed">{session.observation}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
