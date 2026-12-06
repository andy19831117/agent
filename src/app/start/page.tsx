import type { Metadata } from "next";
import { StartFinder } from "./StartFinder";

export const metadata: Metadata = {
  title: "要做什么",
  description: "提出一个具体场景或任务目标",
};

export default function StartPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-slate-50">要做什么</h1>
        <p id="start-guide" className="text-base leading-relaxed text-slate-300">
          提出一个具体场景或任务目标
        </p>
      </div>
      <StartFinder />
    </div>
  );
}
