"use client";

import { switchTheme } from "@/lib/theme";

export function ThemeButton({ label }: { label: string }) {
  return (
    <button type="button" aria-label={label} onClick={switchTheme}>
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <circle
          cx="9"
          cy="9"
          r="7.2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path d="M9 1.8a7.2 7.2 0 0 1 0 14.4z" fill="currentColor" />
      </svg>
    </button>
  );
}
