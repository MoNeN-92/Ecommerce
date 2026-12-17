"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import type { Session } from "next-auth";

const className =
  "inline-flex h-11 items-center rounded-xl border border-border bg-white px-4 text-sm font-medium text-ink transition hover:border-ink/25";

export function AuthLink({ locale, session }: { locale: "ka" | "en"; session: Session | null }) {
  if (!session) {
    return (
      <Link href="/auth/sign-in" className={className}>
        {locale === "ka" ? "შესვლა" : "Sign in"}
      </Link>
    );
  }

  return (
    <button type="button" onClick={() => signOut({ callbackUrl: `/${locale}` })} className={className}>
      {locale === "ka" ? "გასვლა" : "Sign out"}
    </button>
  );
}
