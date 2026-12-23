import { fireEvent, renderHook } from "@testing-library/react";
import { useKeyboard } from "./useKeyboard";

const setup = () => {
  const dir = vi.fn(), restart = vi.fn();
  renderHook(() => useKeyboard({ dir, restart }));
  return { dir, restart };
};

it.each([
  ["haut", ["ArrowUp", "z", "w", "Z"]],
  ["bas", ["ArrowDown", "s"]],
  ["gauche", ["ArrowLeft", "q", "a"]],
  ["droite", ["ArrowRight", "d"]],
] as const)("%s : flèches, ZQSD et WASD", (expected, keys) => {
  const { dir } = setup();
  for (const key of keys) fireEvent.keyDown(window, { key });
  expect(dir.mock.calls).toEqual(keys.map(() => [expected, false]));
});

it("laisse au navigateur ses raccourcis (Ctrl+R recharge la page)", () => {
  const { dir, restart } = setup();
  for (const mod of ["ctrlKey", "metaKey", "altKey"]) {
    expect(fireEvent.keyDown(window, { key: "r", [mod]: true })).toBe(true); // pas de preventDefault
    fireEvent.keyDown(window, { key: "ArrowLeft", [mod]: true });
  }
  expect(restart).not.toHaveBeenCalled();
  expect(dir).not.toHaveBeenCalled();
});

it("une touche maintenue ne répète que les directions", () => {
  const { dir, restart } = setup();
  fireEvent.keyDown(window, { key: "r", repeat: true });
  fireEvent.keyDown(window, { key: "ArrowUp", repeat: true });
  expect(restart).not.toHaveBeenCalled();
  expect(dir).toHaveBeenCalledWith("haut", true);
});
