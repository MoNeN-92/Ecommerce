import * as React from "react";
import { cn } from "@/lib/utils";

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "accent" | "secondary" | "ghost" | "danger" | "bog";
  size?: "md" | "lg";
};

export function Button({ className, variant = "primary", size = "md", ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 disabled:cursor-not-allowed disabled:opacity-50",
        size === "md" && "px-5 py-3 text-sm",
        size === "lg" && "px-6 py-4 text-base",
        variant === "primary" && "bg-ink text-white hover:bg-ink-700",
        variant === "accent" && "bg-[var(--accent)] text-white shadow-glow hover:brightness-110",
        variant === "secondary" && "border border-border bg-white text-ink hover:border-ink/25",
        variant === "ghost" && "bg-transparent text-slate-700 hover:bg-slate-100",
        variant === "danger" && "bg-red-600 text-white hover:bg-red-700",
        variant === "bog" && "bg-bog text-white hover:brightness-105",
        className
      )}
      {...props}
    />
  );
}
