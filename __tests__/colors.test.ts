import { descriptions, harmonies } from "../lib/colors";

test("handles primary and achromatic colors", () => {
  expect(descriptions("#000000")[3]).toBe("CMYK 0% 0% 0% 100%");
  expect(descriptions("#FFFFFF")[2]).toBe("hsl(0, 0%, 100%)");
  expect(descriptions("#FF00FF")[2]).toBe("hsl(300, 100%, 50%)");
  expect(harmonies("#FF0000")[0]).toBe("hsl(180, 100%, 50%)");
});
