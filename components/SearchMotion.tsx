import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from "react";
import { Animated, Keyboard, Easing } from "react-native";
import { Motion } from "./ui";

function useController() {
  const motion = useContext(Motion);
  const [searchAnim] = useState(() => new Animated.Value(0));
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<number | null>(null);
  const [categoryAnim] = useState(() => new Animated.Value(0));
  const expandAnim = category === null ? searchAnim : categoryAnim;
  const active = React.useRef(false);
  const showCategory = useCallback(
    (index: number) => {
      Keyboard.dismiss();
      searchAnim.setValue(0);
      setCategory(index);
      setOpen(true);
    },
    [searchAnim],
  );
  const close = useCallback(() => {
    Keyboard.dismiss();
    setOpen(false);
    if (!motion) {
      categoryAnim.setValue(0);
      setCategory(null);
    }
  }, [motion, categoryAnim]);
  const show = useCallback(() => {
    Keyboard.dismiss();
    setCategory(null);
    setOpen(true);
  }, []);
  useEffect(() => {
    if (!open && !active.current) return;
    active.current = open;
    if (!motion) {
      expandAnim.setValue(open ? 1 : 0);
      return;
    }
    const slide = Animated.timing(expandAnim, {
      toValue: open ? 1 : 0,
      duration: open ? 285 : 235,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    const start = () =>
      slide.start(({ finished }) => {
        // Keep outgoing content visible until the sheet finishes sliding down.
        if (finished && !open) {
          setCategory(null);
        }
      });
    // Let the first layout of the sheet commit before advancing its native timeline.
    const frame = open ? requestAnimationFrame(start) : undefined;
    if (!open) start();
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      slide.stop();
    };
  }, [open, motion, expandAnim]);
  // Keep the search animation graph attached while a category uses the dock.
  return {
    expandAnim,
    searchAnim,
    open,
    show,
    close,
    category,
    showCategory,
  };
}
const Context = createContext<ReturnType<typeof useController> | null>(null);
export function SearchProvider({ children }: { children: React.ReactNode }) {
  const value = useController();
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useSearchMotion() {
  const value = useContext(Context);
  if (!value) throw Error("SearchProvider required");
  return value;
}
export function tween(
  value: Animated.Value,
  inputRange: number[],
  outputRange: number[],
) {
  return value.interpolate({ inputRange, outputRange, extrapolate: "clamp" });
}
