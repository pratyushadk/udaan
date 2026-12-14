"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { CentreBriefing, Insight } from "@/lib/types";
import { formatDate } from "@/lib/format";

const ORIGIN: Record<Insight["origin"], string> = {
  sample: "Prepared from this centre’s session notes.",
  model: "Prepared for this centre with the model. You decide the next focus.",
  fallback: "The model was unavailable, so this was prepared from this centre’s notes.",
};

function CentreCard({ item, calm }: { item: CentreBriefing; calm: boolean }) {
  const insight = item.insight;
  return (
    <article className="border border-line bg-paper px-5 py-5">
      <h3 className="font-medium">{item.centre_name}</h3>
      {insight ? (
        <motion.div key={insight.id} initial={calm ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }}>
          <p className="mt-3 font-serif text-xl leading-snug">{insight.text}</p>
          <p className="mt-4 border-l-2 border-rustsoft pl-3 text-sm leading-relaxed text-rust">{insight.confidence_note}</p>
          <p className="mt-3 text-sm text-muted">{ORIGIN[insight.origin]}</p>
          {insight.sources.length > 0 ? (
            <ol className="mt-4 space-y-3 border-t border-line pt-3">
              {insight.sources.map((source, index) => (
                <li key={source.id} className="text-sm leading-relaxed">
                  <p className="text-muted">
                    {index + 1}. {formatDate(source.date)}
                  </p>
                  <p className="mt-1">“{source.observation}”</p>
                </li>
              ))}
            </ol>
          ) : null}
        </motion.div>
      ) : (
        <p className="mt-3 text-sm leading-relaxed text-muted">No session notes from this centre yet.</p>
      )}
    </article>
  );
}

export function Briefings({
  goal,
  centres,
  loading,
  onRefresh,
}: {
  goal: string;
  centres: CentreBriefing[];
  loading: boolean;
  onRefresh: () => void;
}) {
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const calm = mounted && reduce === true;
  const hasBriefing = centres.some((item) => item.insight);

  return (
    <section id="briefing" className="border border-line bg-white px-5 py-6 sm:px-7 sm:py-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-[11px] uppercase tracking-[0.16em] text-muted">Briefings by centre</h2>
        {hasBriefing ? (
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="text-sm text-pine underline-offset-4 hover:underline disabled:text-muted disabled:no-underline"
          >
            {loading ? "Preparing the briefings…" : "Generate again"}
          </button>
        ) : null}
      </div>

      {goal ? (
        <p className="mt-4 max-w-[68ch] text-sm leading-relaxed text-muted">
          <span className="font-medium text-ink">Programme goal. </span>
          {goal}
        </p>
      ) : null}

      {loading ? (
        <div className="mt-6 space-y-3" aria-live="polite">
          <p className="sr-only">Preparing a briefing for each centre</p>
          <div className="h-px w-16 bg-pine" />
          <div className="h-4 w-full bg-paper" />
          <div className="h-4 w-11/12 bg-paper" />
          <div className="h-4 w-4/5 bg-paper" />
        </div>
      ) : hasBriefing ? (
        <div className="mt-6 grid gap-4">
          {centres.map((item) => (
            <CentreCard key={item.centre_id} item={item} calm={calm} />
          ))}
        </div>
      ) : (
        <div className="mt-5 max-w-[68ch]">
          <p className="text-sm leading-relaxed">
            Each centre is read on its own. Generate briefings to write a separate note for Shanti Nagar, Indira Colony, and Riverside from the sessions logged there.
          </p>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="mt-5 bg-pine px-4 py-2.5 text-sm font-medium text-white hover:bg-pineink disabled:opacity-60"
          >
            Generate briefings
          </button>
        </div>
      )}
    </section>
  );
}
