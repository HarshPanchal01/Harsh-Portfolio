"use client";

import { useEffect, useRef } from "react";
import { expecting3D, giveUpOn3D } from "@/lib/three-d";

/**
 * The screens that have the 3D behind them. The words inside are ordinary HTML
 * and arrive with the page. The 3D code is a separate download that starts
 * only once the page has finished loading.
 */
export function Film({ children }: { children: React.ReactNode }) {
  const film = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = film.current;
    if (!element || !expecting3D()) return;
    const leaving = new AbortController();
    const { signal } = leaving;

    const start = async () => {
      try {
        const { playFilm } = await import("@/scene/film");
        if (!signal.aborted) await playFilm(element, signal);
      } catch (error) {
        // No graphics chip, or the download failed: the words are enough.
        if (signal.aborted) return;
        console.warn("The 3D can't run here, so the page is text only.", error);
        leaving.abort();
        giveUpOn3D();
      }
    };
    if (document.readyState === "complete") start();
    else addEventListener("load", start, { once: true, signal });

    return () => leaving.abort();
  }, []);

  return (
    <div className="film" ref={film}>
      <div className="stage" aria-hidden="true">
        <canvas />
      </div>
      {children}
    </div>
  );
}
