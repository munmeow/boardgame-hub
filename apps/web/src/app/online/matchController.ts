// In an online match the server is authoritative: never also run the local reducer.
export type MatchController<Action> =
  | { mode: "local"; apply: (action: Action) => void }
  | { mode: "online"; send: (action: Action) => void };

export function dispatchMatchAction<Action>(controller: MatchController<Action>, action: Action) {
  if (controller.mode === "online") controller.send(action);
  else controller.apply(action);
}
