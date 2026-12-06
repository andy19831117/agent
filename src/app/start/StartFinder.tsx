"use client";

import { useState } from "react";
import relationsJson from "@/data/relations.public.json";
import { buildHomeHref } from "@/lib/usecase-list";
import {
  matchStart,
  parseRelations,
  type StartItem,
  type StartMatch,
} from "@/lib/relations";

const relations = parseRelations(relationsJson);

function ResultList({ title, items }: { title: string; items: StartItem[] }) {
  if (items.length === 0) return null;
  return (
    <section className="surface-card rounded-2xl p-5">
      <h2 className="text-sm font-semibold text-slate-100">{title}</h2>
      <ul className="mt-3 space-y-3">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={item.url}
              className="text-sm font-medium text-indigo-300 hover:text-indigo-200 hover:underline"
            >
              {item.title}
            </a>
            {item.note ? (
              <p className="mt-1 text-sm leading-relaxed text-slate-400">{item.note}</p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Results({ query, match }: { query: string; match: StartMatch }) {
  if (match.status === "idle") return null;
  if (match.status === "none") {
    const href = buildHomeHref(
      { q: query.trim(), category: "", platform: "", sort: "trending", page: 1 },
      { hash: "usecase-results" },
    );
    return (
      <p className="text-sm leading-relaxed text-slate-300">
        没有对上的组合。可以到
        <a href={href} className="mx-1 text-indigo-300 hover:text-indigo-200 hover:underline">
          本站搜索
        </a>
        里查已收录的用例。
      </p>
    );
  }

  const sideBySide = match.usecases.length > 0 && match.roles.length > 0;
  return (
    <div className="space-y-4">
      <div className={sideBySide ? "grid grid-cols-1 gap-4 sm:grid-cols-2" : "grid grid-cols-1 gap-4"}>
        <ResultList title="场景" items={match.usecases} />
        <ResultList title="岗位" items={match.roles} />
      </div>
      <ResultList title="提示词" items={match.prompts} />
      <ResultList title="技能包" items={match.skills} />
      <ResultList title="站内模板" items={match.templates} />
    </div>
  );
}

export function StartFinder() {
  const [query, setQuery] = useState("");
  const match = matchStart(query, relations);

  return (
    <div className="space-y-6">
      <input
        id="start-query"
        aria-labelledby="start-guide"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="输入场景或任务目标"
        className="input-dark w-full rounded-xl px-3 py-2.5 text-sm"
        autoComplete="off"
      />
      {relations.bundles.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs text-slate-500">示例</p>
          <div className="flex flex-wrap gap-2">
            {relations.bundles.map((bundle) => {
              const selected = query.trim() === bundle.title;
              return (
                <button
                  key={bundle.id || bundle.title}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setQuery(bundle.title)}
                  className={
                    selected
                      ? "rounded-full border border-indigo-400/50 bg-indigo-500/15 px-3 py-1 text-xs text-indigo-100"
                      : "rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300 hover:border-indigo-400/40 hover:text-white"
                  }
                >
                  {bundle.title}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
      <div aria-live="polite">
        <Results query={query} match={match} />
      </div>
    </div>
  );
}
