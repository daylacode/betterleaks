type BoardPage = { rows: { id: number }[]; hasOlder: boolean };
export type PageState = {
  data?: BoardPage;
  stack: number[];
  index: number;
  loading: boolean;
  error: boolean;
};
export const initialPage: PageState = { stack: [0], index: 0, loading: false, error: false };

export function olderCursor({data, stack, index}: PageState) {
  const id = data?.rows.at(-1)?.id;
  return data?.hasOlder && id && Number.isSafeInteger(id) && id > 0 &&
    (!stack[index] || id < stack[index]) ? id : null;
}

export function createPager(render: (state: PageState) => void, request = fetch) {
  let state = initialPage;
  const controller = new AbortController();
  const {signal} = controller;
  async function load(move: "older" | "newer" | "latest" | "refresh" = "refresh") {
    if (signal.aborted || state.loading) return;
    let {stack, index} = state;
    if (move === "older") {
      const cursor = olderCursor(state);
      if (!cursor) return;
      if (stack[index + 1] !== cursor) stack = [...stack.slice(0, index + 1), cursor];
      index++;
    } else if (move === "newer") {
      if (!index) return;
      index--;
    } else if (move === "latest") index = 0;

    // Commit the new position only when the matching response is usable.
    const previous = state;
    state = {...state, loading: true, error: false};
    render(state);
    try {
      const response = await request("/api/board?before=" + stack[index], {signal});
      if (!response.ok) throw new Error("Board request failed");
      const data = await response.json() as BoardPage;
      if (!Array.isArray(data?.rows) || typeof data.hasOlder !== "boolean")
        throw new Error("Invalid board response");
      if (signal.aborted) return;
      state = {data, stack, index, loading: false, error: false};
    } catch {
      if (signal.aborted) return;
      state = {...previous, error: true};
    }
    render(state);
  }
  return {load, dispose: () => controller.abort()};
}
