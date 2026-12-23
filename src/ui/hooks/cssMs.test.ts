import { cssMs } from "./useReducedMotion";

afterEach(() => document.documentElement.removeAttribute("style"));

it.each([
  ["55ms", 55],
  [".9s", 900], // « 900ms » raccourci par le build
  ["1.2s", 1200],
  ["", 42],
])("la durée « %s » se lit %d ms", (value, ms) => {
  document.documentElement.style.setProperty("--duree", value);
  expect(cssMs("--duree", 42)).toBe(ms);
});
