import { showDialog, currentDialog, dismiss } from "../lib/dialog";
test("dismissal cancels a confirmation without running the action", () => {
  const onPress = jest.fn();
  showDialog("Clear?", undefined, [
    { text: "Clear", style: "destructive", onPress },
  ]);
  dismiss(currentDialog()!);
  expect(onPress).not.toHaveBeenCalled();
  expect(currentDialog()).toBeUndefined();
});
test("a double tap cannot confirm twice or dismiss a follow-up dialog", () => {
  const onPress = jest.fn(() => showDialog("Saved"));
  showDialog("Save?", undefined, [{ text: "Save", onPress }]);
  const dialog = currentDialog()!;
  dismiss(dialog, dialog.actions[0]);
  dismiss(dialog, dialog.actions[0]);
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(currentDialog()?.title).toBe("Saved");
  dismiss(currentDialog()!);
});
