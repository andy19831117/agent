export const RELATION_SITES = ["agent", "prompts", "agents", "skills"] as const;

export type RelationSite = (typeof RELATION_SITES)[number];

export type RelationEntity = {
  id: string;
  site: RelationSite;
  url: string;
  title: string;
};

export type RelationEdge = {
  from: string;
  to: string;
  visibility: string;
  note: string;
};

export type RelationEnabler = {
  id: string;
  note: string;
};

export type RelationBundle = {
  id: string;
  title: string;
  queryExamples: string[];
  matched: {
    usecases: string[];
    roles: string[];
  };
  enablers: RelationEnabler[];
};

export type RelationsData = {
  version: number;
  entities: RelationEntity[];
  edges: RelationEdge[];
  bundles: RelationBundle[];
};

export type RelatedItem = {
  id: string;
  title: string;
  url: string;
  note: string;
};

export type RelatedGroup = {
  id: string;
  title: string;
  items: RelatedItem[];
};

const DETAIL_GROUPS: Array<{
  id: string;
  title: string;
  match: (id: string) => boolean;
}> = [
  { id: "role", title: "角色", match: (id) => id.startsWith("role:") },
  { id: "usecase", title: "场景", match: (id) => id.startsWith("usecase:") },
  { id: "prompt", title: "提示词", match: (id) => id.startsWith("prompt:") },
  { id: "skillpkg", title: "技能包", match: (id) => id.startsWith("skillpkg:") },
  {
    id: "gangce",
    title: "岗位库站内模板",
    match: (id) => id.startsWith("gangce.skill:") || id.startsWith("gangce.mission:"),
  },
];

export type StartBucket = "usecases" | "roles" | "prompts" | "skills" | "templates";

export type StartItem = RelationEntity & { note: string };

export type StartMatch =
  | { status: "idle" }
  | { status: "none" }
  | {
      status: "hit";
      usecases: StartItem[];
      roles: StartItem[];
      prompts: StartItem[];
      skills: StartItem[];
      templates: StartItem[];
    };

const SITE_SET = new Set<string>(RELATION_SITES);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim() !== "");
}

function parseEntity(value: unknown): RelationEntity | undefined {
  if (!isRecord(value)) return undefined;
  const id = asString(value.id);
  const site = asString(value.site);
  const url = asString(value.url);
  const title = asString(value.title);
  if (!id || !SITE_SET.has(site) || !url || !title) return undefined;
  return { id, site: site as RelationSite, url, title };
}

function parseEdge(value: unknown): RelationEdge | undefined {
  if (!isRecord(value)) return undefined;
  const from = asString(value.from);
  const to = asString(value.to);
  const visibility = asString(value.visibility);
  if (!from || !to || !visibility) return undefined;
  const note = typeof value.note === "string" ? value.note.trim() : "";
  return { from, to, visibility, note };
}

function parseEnabler(value: unknown): RelationEnabler | undefined {
  if (!isRecord(value)) return undefined;
  const id = asString(value.id);
  if (!id) return undefined;
  const note = typeof value.note === "string" ? value.note.trim() : "";
  return { id, note };
}

function parseBundle(value: unknown): RelationBundle | undefined {
  if (!isRecord(value)) return undefined;
  const title = asString(value.title);
  if (!title) return undefined;
  const matched = isRecord(value.matched) ? value.matched : {};
  const enablers = Array.isArray(value.enablers)
    ? value.enablers.flatMap((item) => {
        const enabler = parseEnabler(item);
        return enabler ? [enabler] : [];
      })
    : [];
  return {
    id: asString(value.id),
    title,
    queryExamples: asStringList(value.queryExamples),
    matched: {
      usecases: asStringList(matched.usecases),
      roles: asStringList(matched.roles),
    },
    enablers,
  };
}

export function parseRelations(input: unknown): RelationsData {
  const record = isRecord(input) ? input : {};
  const version = typeof record.version === "number" ? record.version : 0;
  const entities = Array.isArray(record.entities)
    ? record.entities.flatMap((item) => {
        const entity = parseEntity(item);
        return entity ? [entity] : [];
      })
    : [];
  const edges = Array.isArray(record.edges)
    ? record.edges.flatMap((item) => {
        const edge = parseEdge(item);
        return edge ? [edge] : [];
      })
    : [];
  const bundles = Array.isArray(record.bundles)
    ? record.bundles.flatMap((item) => {
        const bundle = parseBundle(item);
        return bundle ? [bundle] : [];
      })
    : [];
  return { version, entities, edges, bundles };
}

function bucketFor(id: string): StartBucket | undefined {
  if (id.startsWith("gangce.skill:") || id.startsWith("gangce.mission:")) return "templates";
  if (id.startsWith("usecase:")) return "usecases";
  if (id.startsWith("role:")) return "roles";
  if (id.startsWith("prompt:")) return "prompts";
  if (id.startsWith("skillpkg:")) return "skills";
  return undefined;
}

/**
 * Public edges only. Direction does not matter: either endpoint can be the
 * current usecase. The current page is omitted. Empty groups are omitted.
 */
export function relatedGroupsForUsecase(slug: string, data: RelationsData): RelatedGroup[] {
  const selfId = `usecase:${slug}`;
  const byId = new Map(data.entities.map((entity) => [entity.id, entity]));
  const notes = new Map<string, string>();

  for (const edge of data.edges) {
    if (edge.visibility !== "public") continue;
    const other = edge.from === selfId ? edge.to : edge.to === selfId ? edge.from : "";
    if (!other || other === selfId) continue;
    const previous = notes.get(other);
    if (previous === undefined) notes.set(other, edge.note);
    else if (!previous && edge.note) notes.set(other, edge.note);
  }

  const groups: RelatedGroup[] = [];
  for (const group of DETAIL_GROUPS) {
    const items: RelatedItem[] = [];
    for (const [id, note] of notes) {
      if (!group.match(id)) continue;
      const entity = byId.get(id);
      if (!entity) continue;
      items.push({ id, title: entity.title, url: entity.url, note });
    }
    if (items.length > 0) groups.push({ id: group.id, title: group.title, items });
  }
  return groups;
}

export function bundleMatches(bundle: RelationBundle, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return false;
  const haystack = [bundle.title, ...bundle.queryExamples].join("\n").toLowerCase();
  if (haystack.includes(needle)) return true;
  const parts = needle.split(/\s+/).filter((part) => part.length > 0);
  return parts.length > 1 && parts.every((part) => haystack.includes(part));
}

function addEntity(
  id: string,
  note: string,
  buckets: Record<StartBucket, StartItem[]>,
  seen: Set<string>,
  byId: Map<string, RelationEntity>,
) {
  if (seen.has(id)) return;
  const bucket = bucketFor(id);
  const entity = byId.get(id);
  if (!bucket || !entity) return;
  seen.add(id);
  buckets[bucket].push({ ...entity, note });
}

/** Substring match on bundle title and queryExamples. No default bundle. */
export function matchStart(query: string, data: RelationsData): StartMatch {
  if (!query.trim()) return { status: "idle" };
  const bundles = data.bundles.filter((bundle) => bundleMatches(bundle, query));
  if (bundles.length === 0) return { status: "none" };

  const byId = new Map(data.entities.map((entity) => [entity.id, entity]));
  const buckets: Record<StartBucket, StartItem[]> = {
    usecases: [],
    roles: [],
    prompts: [],
    skills: [],
    templates: [],
  };
  const seen = new Set<string>();
  for (const bundle of bundles) {
    for (const id of bundle.matched.usecases) addEntity(id, "", buckets, seen, byId);
    for (const id of bundle.matched.roles) addEntity(id, "", buckets, seen, byId);
    for (const enabler of bundle.enablers) addEntity(enabler.id, enabler.note, buckets, seen, byId);
  }

  const total =
    buckets.usecases.length +
    buckets.roles.length +
    buckets.prompts.length +
    buckets.skills.length +
    buckets.templates.length;
  if (total === 0) return { status: "none" };
  return { status: "hit", ...buckets };
}
