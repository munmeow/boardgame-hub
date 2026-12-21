import { expect, it, vi } from "vitest";
import { dispatchMatchAction } from "./matchController";

it("runs the local reducer only for a local move", () => {
  const apply=vi.fn(),send=vi.fn(),action={kind:"choose",id:"first"};
  dispatchMatchAction({mode:"local",apply},action);
  expect(apply).toHaveBeenCalledExactlyOnceWith(action);
  expect(send).not.toHaveBeenCalled();
  apply.mockClear();
  dispatchMatchAction({mode:"online",send},action);
  expect(send).toHaveBeenCalledExactlyOnceWith(action);
  expect(apply).not.toHaveBeenCalled();
});
