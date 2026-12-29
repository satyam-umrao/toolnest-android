import { tools } from "../lib/tools";
import { details } from "../lib/toolDetails";

test("every tool in the grid has a matching workspace", () => {
  expect(Object.keys(details).sort()).toEqual(
    tools.map((tool) => tool.id).sort(),
  );
});
