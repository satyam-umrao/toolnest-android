export type Action = {
  text: string;
  style?: "destructive";
  onPress?: () => void;
};
export type Kind =
  "help" | "reset" | "bookmarks" | "success" | "error" | "file" | "info";
export type Dialog = {
  id: number;
  title: string;
  message?: string;
  actions: Action[];
  kind: Kind;
};
let sequence = 0;
const queue: Dialog[] = [];
const listeners = new Set<() => void>();
function notify() {
  listeners.forEach((fn) => fn());
}
export function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export function currentDialog() {
  return queue[0] as Dialog | undefined;
}
export function showDialog(
  title: string,
  message?: string,
  actions: Action[] = [{ text: "OK" }],
  kind: Kind = "info",
) {
  queue.push({ id: ++sequence, title, message, actions, kind });
  notify();
}
// Ignore late presses from an old dialog, including when it opened a confirmation.
export function dismiss(dialog: Dialog, action?: Action) {
  if (currentDialog() !== dialog) return;
  queue.shift();
  notify();
  action?.onPress?.();
}
