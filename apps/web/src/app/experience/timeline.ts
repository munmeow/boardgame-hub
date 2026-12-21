/** Client presentation only: never advance a server clock from these effects. */
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.(REDUCED_MOTION_QUERY).matches === true;
}

type Cancel = () => void;
type Defer = (callback: () => void, delay: number) => Cancel;
const defer: Defer = (callback, delay) => {
  const timer = window.setTimeout(callback, delay);
  return () => window.clearTimeout(timer);
};

/** Cancellation also guards against a timer already queued by the browser. */
export function scheduleTimelineStep(duration: number, advance: () => void, schedule: Defer = defer): Cancel {
  let active = true;
  const release = schedule(() => {
    if (!active) return;
    active = false;
    advance();
  }, duration);
  return () => {
    active = false;
    release();
  };
}
