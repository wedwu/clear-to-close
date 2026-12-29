import { useEffect, useRef } from "react";
import { useLocation } from "react-router";

/**
 * Moves focus to the page heading after in-app navigation, so keyboard and screen reader users
 * start at the new content. The first page load is left alone, as in a normal site.
 */
export function usePageFocus<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const { key } = useLocation();
  const entry = useRef(key);
  useEffect(() => {
    if (entry.current !== "default") ref.current?.focus();
  }, []);
  return ref;
}
