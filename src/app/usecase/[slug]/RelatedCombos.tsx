import relationsJson from "@/data/relations.public.json";
import { parseRelations, relatedGroupsForUsecase } from "@/lib/relations";

const relations = parseRelations(relationsJson);

/** Server-only. The homepage list never imports this module. */
export function RelatedCombos({ slug }: { slug: string }) {
  const groups = relatedGroupsForUsecase(slug, relations);
  if (groups.length === 0) return null;

  return (
    <section aria-labelledby="related-combos-heading" className="surface-card rounded-2xl p-6">
      <h2 id="related-combos-heading" className="text-base font-semibold text-slate-100">
        相关组合
      </h2>
      <div className="mt-4 space-y-4">
        {groups.map((group, index) => (
          <div
            key={group.id}
            className={index === 0 ? undefined : "border-t border-white/10 pt-4"}
          >
            <h3 className="text-sm font-semibold text-slate-200">{group.title}</h3>
            <ul className="mt-3 space-y-3">
              {group.items.map((item) => (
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
          </div>
        ))}
      </div>
    </section>
  );
}
