/** Invalidate asynchronous callbacks from a disconnected or replaced connection. */
export function createConnectionEpoch() {
  let generation = 0;
  return {
    rotate() { generation++; },
    capture() {
      const current = generation;
      return () => generation === current;
    },
  };
}
