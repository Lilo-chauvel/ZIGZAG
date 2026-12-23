import { act, renderHook } from "@testing-library/react";
import type { Cell } from "../../core/types";
import { useSlide } from "./useSlide";

const row = (n: number): Cell[] => Array.from({ length: n }, (_, c) => [0, c] as const);
const LONG = row(6), SHORT = row(2);

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

/** Avance milliseconde par milliseconde jusqu'à la fin de l'animation ; renvoie les longueurs affichées et la durée. */
function watch(result: { current: ReturnType<typeof useSlide> }) {
  const seen = [result.current.visible];
  let ms = 0;
  while (result.current.sliding && ms < 2000) {
    act(() => void vi.advanceTimersByTime(1));
    ms++;
    if (result.current.visible !== seen.at(-1)) seen.push(result.current.visible);
  }
  return { seen, ms };
}

const setup = (path: Cell[], reduced = false) =>
  renderHook(({ path, undos }) => useSlide(path, undos, reduced, 55), { initialProps: { path, undos: 0 } });

it("annuler recule case par case, un peu plus vite que le dash", () => {
  const { result, rerender } = setup(SHORT);
  rerender({ path: LONG, undos: 0 });
  const dash = watch(result);
  expect(dash.seen).toEqual([2, 3, 4, 5, 6]);

  rerender({ path: SHORT, undos: 1 });
  const undo = watch(result);
  expect(undo.seen).toEqual([6, 5, 4, 3, 2]);
  expect(undo.ms).toBeLessThan(dash.ms);
  expect(undo.ms).toBeGreaterThan(dash.ms / 2);
});

it("Recommencer est immédiat, même pendant un retour en arrière", () => {
  const { result, rerender } = setup(LONG);
  rerender({ path: SHORT, undos: 1 });
  expect(result.current.sliding).toBe(true);
  rerender({ path: [], undos: 0 });
  expect(result.current).toMatchObject({ visible: 0, sliding: false });
});

it("mouvement réduit : l'annulation est immédiate", () => {
  const { result, rerender } = setup(LONG, true);
  rerender({ path: SHORT, undos: 1 });
  expect(result.current).toMatchObject({ visible: 2, sliding: false });
});
