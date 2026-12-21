import { expect, it } from "vitest";
import { createConnectionEpoch } from "./connectionEpoch";

it("invalidates all old callbacks without affecting a separate game connection", () => {
  const rail = createConnectionEpoch();
  const abyss = createConnectionEpoch();
  const staleAction = rail.capture(), staleList = rail.capture(), abyssAction = abyss.capture();
  rail.rotate();
  const resumedAction = rail.capture();
  expect(staleAction()).toBe(false);
  expect(staleList()).toBe(false);
  expect(resumedAction()).toBe(true);
  expect(abyssAction()).toBe(true);
  rail.rotate();
  expect(resumedAction()).toBe(false);
});
