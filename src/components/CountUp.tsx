"use client";

import { useEffect, useRef, useState } from "react";

/** A number that rolls to its new value. Non-numbers are shown as they are. */
export default function CountUp({ value }: { value: number | string }) {
  const [shown, setShown] = useState(0);
  const current = useRef(0);

  useEffect(() => {
    if (typeof value !== "number") return;
    const from = current.current;
    const set = (v: number) => { current.current = v; setShown(v); };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { set(value); return; }

    const start = performance.now();
    let frame = requestAnimationFrame(function step(t) {
      const p = Math.min(1, Math.max(0, (t - start) / 900));
      set(p === 1 ? value : from + (value - from) * (1 - Math.pow(1 - p, 4)));
      if (p < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);

  if (typeof value !== "number") return <>{value}</>;
  return <span className="tabular-nums">{(shown === value ? value : Math.round(shown)).toLocaleString()}</span>;
}
