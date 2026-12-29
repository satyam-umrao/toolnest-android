import { router, useNavigation, type Href } from "expo-router";

// All buttons on one route share the same navigation object. Lock before
// dispatch, since another press can arrive before React updates the screen.
const opening = new WeakSet<object>();

export function useOpenTool() {
  return createToolLauncher(useNavigation());
}

export function createToolLauncher(navigation: {
  isFocused(): boolean;
  addListener(event: "blur", callback: () => void): () => void;
}) {
  return (href: Href) => {
    if (!navigation.isFocused() || opening.has(navigation)) return;
    opening.add(navigation);
    function release() {
      clearTimeout(timer);
      unsubscribe();
      opening.delete(navigation);
    }
    const unsubscribe = navigation.addListener("blur", release);
    // Recover if a navigation request is cancelled without leaving the page.
    const timer = setTimeout(release, 1500);
    try {
      router.push(href);
    } catch (error) {
      release();
      throw error;
    }
  };
}
