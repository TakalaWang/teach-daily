import type { Round } from "./study";

export function duration(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}

// Allocate elapsed whole seconds exactly once, including after resume and at timeout.
export function recordTime(r: Round, now: number): Round {
  if (!r.deadline || !r.seconds || r.end) return r;
  const id = r.ids[r.i];
  const elapsed = Math.floor((Math.min(now, r.deadline) - r.start) / 1000);
  const counted = Object.values(r.seconds).reduce((a, b) => a + b, 0);
  const delta = Math.max(0, elapsed - counted);
  return {
    ...r,
    seconds: { ...r.seconds, [id]: (r.seconds[id] || 0) + delta },
  };
}
