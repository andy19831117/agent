import Link from "next/link";
import { WECOM_CONSULT_LABEL, WECOM_CONSULT_URL } from "@/lib/wecom-consult";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/75 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-2 gap-y-1 px-3 py-2 sm:h-14 sm:flex-nowrap sm:gap-4 sm:px-6 sm:py-0">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 whitespace-nowrap font-semibold text-slate-50 sm:gap-2.5"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-400 via-violet-500 to-cyan-400 text-sm font-bold text-slate-950 shadow-[0_0_20px_-4px_rgba(129,140,248,0.8)]">
            库
          </span>
          <span>
            Agent场景库
            <span className="ml-1.5 hidden text-xs font-normal text-slate-400 sm:inline">
              中文 AI Agent 用例精选
            </span>
          </span>
        </Link>
        <nav className="flex w-full items-center gap-1 whitespace-nowrap text-sm text-slate-300 sm:w-auto sm:justify-end sm:gap-2">
          <Link
            href="/#usecases"
            className="rounded-lg px-1.5 py-1.5 hover:bg-white/5 hover:text-white sm:px-2"
          >
            用例
          </Link>
          <Link
            href="/start"
            className="rounded-lg px-1.5 py-1.5 hover:bg-white/5 hover:text-white sm:px-2"
          >
            要做什么
          </Link>
          <Link
            href="/#categories"
            className="hidden rounded-lg px-1.5 py-1.5 hover:bg-white/5 hover:text-white sm:inline sm:px-2"
          >
            分类
          </Link>
          <Link
            href="/sponsors"
            className="rounded-lg px-1.5 py-1.5 hover:bg-white/5 hover:text-white sm:px-2"
          >
            赞助
          </Link>
          <a
            href={WECOM_CONSULT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="max-[359px]:hidden rounded-lg px-1.5 py-1.5 hover:bg-white/5 hover:text-white sm:px-2"
          >
            {WECOM_CONSULT_LABEL}
          </a>
          <Link
            href="/#subscribe"
            className="btn-primary ml-1 shrink-0 rounded-full px-2.5 py-1.5 text-sm font-medium sm:px-3"
          >
            订阅
          </Link>
        </nav>
      </div>
    </header>
  );
}
