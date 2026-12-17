import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
    "./store/**/*.{ts,tsx}",
    "./hooks/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        muted: "var(--muted)",
        border: "var(--border)",
        card: "var(--card)",
        primary: "var(--primary)",
        "primary-foreground": "var(--primary-foreground)",
        accent: "var(--accent)",
        "accent-soft": "var(--accent-soft)",
        beam: "var(--beam)",
        bog: "var(--bog)",
        ink: {
          DEFAULT: "#0b0d14",
          800: "#14171f",
          700: "#1c2030",
          600: "#2a2f40"
        },
        success: "var(--success)",
        warning: "var(--warning)",
        danger: "var(--danger)"
      },
      boxShadow: {
        soft: "0 18px 50px rgba(11, 13, 20, 0.06)",
        glow: "0 20px 60px rgba(91, 76, 245, 0.35)"
      },
      fontFamily: {
        sans: ["var(--font-sans)", "sans-serif"],
        display: ["var(--font-display)", "sans-serif"]
      },
      backgroundImage: {
        hero: "radial-gradient(circle at top right, rgba(139, 125, 255, 0.28), transparent 55%), #07080d"
      }
    }
  },
  plugins: []
};

export default config;
