"use client";

import { useEffect } from "react";
import { glideLinks } from "@/lib/glide";

/** Makes every link to a section of this page glide. It shows nothing itself. */
export function GlidingLinks() {
  useEffect(() => {
    const leaving = new AbortController();
    glideLinks(leaving.signal);
    return () => leaving.abort();
  }, []);

  return null;
}
