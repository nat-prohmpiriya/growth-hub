"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const LINKS = [
  { href: "/", label: "Overview" },
  { href: "/keywords", label: "Keywords" },
  { href: "/trends", label: "Trends" },
  { href: "/content", label: "Content" },
  { href: "/queue", label: "Queue" },
  { href: "/competitors", label: "Competitors" },
];

export function Nav() {
  const pathname = usePathname();
  const router = useRouter();

  // No chrome on the login screen.
  if (pathname === "/login") return null;

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="border-b border-black/10 dark:border-white/15">
      <nav className="mx-auto flex max-w-6xl items-center gap-1 px-4 py-3">
        <span className="mr-4 font-semibold tracking-tight">growth-hub</span>
        {LINKS.map((l) => {
          const active = pathname === l.href;
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                active
                  ? "bg-black/[.06] font-medium dark:bg-white/10"
                  : "text-zinc-600 hover:bg-black/[.04] dark:text-zinc-400 dark:hover:bg-white/[.06]"
              }`}
            >
              {l.label}
            </Link>
          );
        })}
        <button
          onClick={logout}
          className="ml-auto rounded-md px-3 py-1.5 text-sm text-zinc-500 hover:bg-black/[.04] dark:hover:bg-white/[.06]"
        >
          Logout
        </button>
      </nav>
    </header>
  );
}
