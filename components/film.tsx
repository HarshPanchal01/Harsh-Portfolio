"use client";

import { useEffect, useRef } from "react";
import { keepPlace } from "@/lib/place";
import { giveUpOn3D, whenRoomFor3D } from "@/lib/three-d";

/**
 * The screens that have the 3D behind them. The words inside are ordinary HTML
 * and arrive with the page. The 3D code is a separate download that starts
 * only once the page has finished loading, and only if the window has room.
 */
export function Film({ children }: { children: React.ReactNode }) {
  const film = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = film.current;
    if (!element) return;
    const leaving = new AbortController();
    const playing = new AbortController();
    leaving.signal.addEventListener("abort", () => playing.abort());
    const { signal } = playing;

    const play = async () => {
      try {
        const { playFilm } = await import("@/scene/film");
        if (!signal.aborted) await playFilm(element, signal);
      } catch (error) {
        // No graphics chip, or the download failed: the plain page is enough.
        if (signal.aborted) return;
        console.warn("The 3D can't run here, so the page is plain.", error);
        playing.abort();
        giveUpOn3D();
      }
    };

    // It starts once. After that it rests while there's no room for it, so
    // turning a phone back brings it up again straight away.
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      if (document.readyState === "complete") play();
      else addEventListener("load", play, { once: true, signal });
    };

    keepPlace(leaving.signal);
    whenRoomFor3D(start, signal);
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
