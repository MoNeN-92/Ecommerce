"use client";

import Link from "next/link";
import { LogIn, LogOut, User } from "lucide-react";
import { signOut } from "next-auth/react";
import type { Session } from "next-auth";

const box =
  "inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-white px-3 text-sm font-semibold text-ink transition hover:border-ink/25";

/** Desktop header: sign-in button, or account + sign-out when logged in. */
export function AccountLink({ locale, session }: { locale: "ka" | "en"; session: Session | null }) {
  const ka = locale === "ka";

  if (!session) {
    return (
      <Link href="/auth/sign-in" className={box}>
        <LogIn className="h-4 w-4" />
        {ka ? "შესვლა" : "Sign in"}
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Link href={`/${locale}/account`} className={box} title={session.user?.email ?? undefined}>
        <User className="h-4 w-4" />
        <span className="max-w-[9rem] truncate">{session.user?.name || (ka ? "ანგარიში" : "Account")}</span>
      </Link>
      <button
        type="button"
        onClick={() => signOut({ callbackUrl: `/${locale}` })}
        className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-white text-slate-600 transition hover:border-ink/25 hover:text-ink"
        aria-label={ka ? "გასვლა" : "Sign out"}
        title={ka ? "გასვლა" : "Sign out"}
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}
