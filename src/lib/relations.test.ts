import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  bundleMatches,
  matchStart,
  parseRelations,
  relatedGroupsForUsecase,
  type RelationsData,
} from "@/lib/relations";

const sample: RelationsData = {
  version: 1,
  entities: [
    {
      id: "usecase:feishu-meeting-summary-agent",
      site: "agent",
      url: "https://agent.eastoracle.top/usecase/feishu-meeting-summary-agent",
      title: "飞书纪要",
    },
    {
      id: "usecase:xiaohongshu-note-batch-agent",
      site: "agent",
      url: "https://agent.eastoracle.top/usecase/xiaohongshu-note-batch-agent",
      title: "小红书选题",
    },
    {
      id: "role:ops/meeting-scribe",
      site: "agents",
      url: "https://agents.example/ops/meeting-scribe",
      title: "会议纪要专员",
    },
    {
      id: "role:ops/second",
      site: "agents",
      url: "https://agents.example/ops/second",
      title: "第二专员",
    },
    {
      id: "prompt:meeting-summary",
      site: "prompts",
      url: "https://prompts.example/meeting-summary",
      title: "会议纪要提示词",
    },
    {
      id: "skillpkg:anthropics/meeting-notes",
      site: "skills",
      url: "https://skills.example/anthropics/meeting-notes",
      title: "会议纪要技能包",
    },
    {
      id: "gangce.skill:meeting-brief",
      site: "agents",
      url: "https://agents.example/gangce/skill/meeting-brief",
      title: "会议简报模板",
    },
    {
      id: "gangce.mission:weekly-sync",
      site: "agents",
      url: "https://agents.example/gangce/mission/weekly-sync",
      title: "周会同步任务",
    },
  ],
  edges: [
    {
      from: "usecase:feishu-meeting-summary-agent",
      to: "role:ops/meeting-scribe",
      visibility: "public",
      note: "先看角色。",
    },
    {
      from: "role:ops/meeting-scribe",
      to: "usecase:feishu-meeting-summary-agent",
      visibility: "public",
      note: "反向备注不覆盖。",
    },
    {
      from: "prompt:meeting-summary",
      to: "usecase:feishu-meeting-summary-agent",
      visibility: "public",
      note: "提示词从另一头连过来。",
    },
    {
      from: "usecase:feishu-meeting-summary-agent",
      to: "usecase:xiaohongshu-note-batch-agent",
      visibility: "public",
      note: "另一条场景。",
    },
    {
      from: "skillpkg:anthropics/meeting-notes",
      to: "usecase:feishu-meeting-summary-agent",
      visibility: "public",
      note: "技能包。",
    },
    {
      from: "gangce.skill:meeting-brief",
      to: "usecase:feishu-meeting-summary-agent",
      visibility: "public",
      note: "站内模板。",
    },
    {
      from: "usecase:feishu-meeting-summary-agent",
      to: "gangce.mission:weekly-sync",
      visibility: "private",
      note: "不该出现",
    },
    {
      from: "usecase:feishu-meeting-summary-agent",
      to: "role:ops/second",
      visibility: "hidden",
      note: "也不该出现",
    },
    {
      from: "usecase:feishu-meeting-summary-agent",
      to: "usecase:missing",
      visibility: "public",
      note: "实体不存在就跳过。",
    },
  ],
  bundles: [
    {
      id: "bundle:meeting-notes",
      title: "整理会议纪要",
      queryExamples: ["飞书妙记", "会后行动项"],
      matched: {
        usecases: ["usecase:feishu-meeting-summary-agent"],
        roles: ["role:ops/meeting-scribe", "role:ops/second"],
      },
      enablers: [
        { id: "prompt:meeting-summary", note: "提示词备注" },
        { id: "skillpkg:anthropics/meeting-notes", note: "技能包备注" },
        { id: "gangce.skill:meeting-brief", note: "模板备注" },
        { id: "gangce.mission:weekly-sync", note: "任务备注" },
      ],
    },
    {
      id: "bundle:xiaohongshu-notes",
      title: "批量写小红书笔记",
      queryExamples: ["一周选题"],
      matched: {
        usecases: ["usecase:xiaohongshu-note-batch-agent"],
        roles: [],
      },
      enablers: [],
    },
  ],
};

describe("related groups", () => {
  it("keeps public edges in both directions and drops the current page", () => {
    const groups = relatedGroupsForUsecase("feishu-meeting-summary-agent", sample);
    assert.deepEqual(
      groups.map((group) => group.title),
      ["角色", "场景", "提示词", "技能包", "岗位库站内模板"],
    );
    const role = groups[0]?.items ?? [];
    assert.deepEqual(
      role.map((item) => item.title),
      ["会议纪要专员"],
    );
    assert.equal(role[0]?.note, "先看角色。");
    assert.equal(role[0]?.url, "https://agents.example/ops/meeting-scribe");
    assert.equal(groups[1]?.items[0]?.title, "小红书选题");
    assert.equal(groups[2]?.items[0]?.title, "会议纪要提示词");
    assert.equal(groups[3]?.items[0]?.title, "会议纪要技能包");
    assert.equal(groups[4]?.items[0]?.title, "会议简报模板");
    const flat = groups.flatMap((group) => group.items.map((item) => item.id));
    assert.equal(flat.includes("usecase:feishu-meeting-summary-agent"), false);
    assert.equal(flat.includes("gangce.mission:weekly-sync"), false);
    assert.equal(flat.includes("role:ops/second"), false);
    assert.equal(flat.includes("usecase:missing"), false);
  });

  it("returns no groups when nothing public points here", () => {
    assert.deepEqual(relatedGroupsForUsecase("wecom-customer-faq-bot", sample), []);
  });

  it("shows the other usecase from the far side of one public edge", () => {
    const groups = relatedGroupsForUsecase("xiaohongshu-note-batch-agent", sample);
    assert.deepEqual(
      groups.flatMap((group) => group.items.map((item) => item.id)),
      ["usecase:feishu-meeting-summary-agent"],
    );
  });
});

describe("start matching", () => {
  it("does not match an empty query", () => {
    assert.deepEqual(matchStart("   ", sample), { status: "idle" });
    assert.equal(bundleMatches(sample.bundles[0]!, "  "), false);
  });

  it("matches a title, an example, or split keywords", () => {
    const byTitle = matchStart("整理会议纪要", sample);
    assert.equal(byTitle.status, "hit");
    if (byTitle.status !== "hit") return;
    assert.deepEqual(
      byTitle.usecases.map((item) => item.id),
      ["usecase:feishu-meeting-summary-agent"],
    );
    assert.deepEqual(
      byTitle.roles.map((item) => item.title),
      ["会议纪要专员", "第二专员"],
    );
    assert.deepEqual(
      byTitle.prompts.map((item) => item.title),
      ["会议纪要提示词"],
    );
    assert.equal(byTitle.prompts[0]?.note, "提示词备注");
    assert.equal(byTitle.usecases[0]?.note, "");
    assert.deepEqual(
      byTitle.skills.map((item) => item.title),
      ["会议纪要技能包"],
    );
    assert.deepEqual(
      byTitle.templates.map((item) => item.title),
      ["会议简报模板", "周会同步任务"],
    );

    const byExample = matchStart("飞书妙记", sample);
    assert.equal(byExample.status, "hit");
    const byWords = matchStart("妙记 行动项", sample);
    assert.equal(byWords.status, "hit");
  });

  it("does not invent a match", () => {
    assert.deepEqual(matchStart("完全不存在的目标", sample), { status: "none" });
  });

  it("matches case-insensitively and ignores a missing entity", () => {
    const data: RelationsData = {
      ...sample,
      bundles: [
        {
          id: "bundle:empty",
          title: "Weekly Sync",
          queryExamples: [],
          matched: { usecases: ["usecase:missing"], roles: [] },
          enablers: [],
        },
      ],
    };
    assert.equal(matchStart("weekly sync", data).status, "none");
  });
});

describe("client bundle boundary", () => {
  it("keeps relations data off the homepage list client", () => {
    const files = [
      "../components/Header.tsx",
      "../components/SearchFilters.tsx",
      "../components/UseCaseCard.tsx",
      "../components/UseCaseResults.tsx",
      "../app/page.tsx",
      "./usecase-list.ts",
      "./usecase-catalog.ts",
    ];
    for (const file of files) {
      const source = readFileSync(new URL(file, import.meta.url), "utf8");
      assert.equal(source.includes("relations.public"), false, file);
      assert.equal(source.includes("@/lib/relations"), false, file);
    }
  });
});

describe("relations.public.json", () => {
  it("matches the public relations shape", () => {
    const raw: unknown = JSON.parse(
      readFileSync(new URL("../data/relations.public.json", import.meta.url), "utf8"),
    );
    assert.equal(typeof raw, "object");
    assert.ok(raw);
    const record = raw as Record<string, unknown>;
    assert.equal(typeof record.version, "number");
    assert.ok(Array.isArray(record.entities));
    assert.ok(Array.isArray(record.edges));
    assert.ok(Array.isArray(record.bundles));
    const parsed = parseRelations(raw);
    assert.equal(parsed.version, record.version);
    assert.equal(parsed.bundles.length, 5);
    for (const entity of parsed.entities) {
      assert.match(entity.url, /^https?:\/\//);
    }
    for (const bundle of parsed.bundles) {
      const hit = matchStart(bundle.title, parsed);
      assert.equal(hit.status, "hit", bundle.title);
    }
    const groups = relatedGroupsForUsecase("xiaohongshu-note-batch-agent", parsed);
    assert.ok(groups.length > 0);
    assert.ok(groups.some((group) => group.items.some((item) => item.url.startsWith("https://"))));
  });
});
