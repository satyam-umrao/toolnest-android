import { router } from "expo-router";
import { createToolLauncher } from "../components/useOpenTool";
jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));

function screen() {
  let focused = true;
  const listeners = new Set<() => void>();
  const navigation = {
    isFocused: () => focused,
    addListener: jest.fn((_: string, callback: () => void) => {
      listeners.add(callback);
      return () => {
        listeners.delete(callback);
      };
    }),
  };
  return {
    navigation,
    blur() {
      focused = false;
      listeners.forEach((fn) => fn());
    },
    focus() {
      focused = true;
    },
  };
}
beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
});
afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});
test("rapid taps across cards open only one tool until back", () => {
  const page = screen();
  const first = createToolLauncher(page.navigation);
  const second = createToolLauncher(page.navigation);
  first("/studio");
  first("/studio");
  second("/reader");
  page.blur();
  second("/reader");
  expect(router.push).toHaveBeenCalledTimes(1);
  page.focus();
  second("/reader");
  expect(router.push).toHaveBeenCalledTimes(2);
  expect(router.push).toHaveBeenLastCalledWith("/reader");
});
test("a cancelled transition does not leave tools locked", () => {
  const open = createToolLauncher(screen().navigation);
  open("/studio");
  jest.runAllTimers();
  open("/studio");
  expect(router.push).toHaveBeenCalledTimes(2);
});
