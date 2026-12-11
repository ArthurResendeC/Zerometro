import { useEffect, useState } from "react";

/** Devolve `value` só depois de `wait` ms sem mudar (para buscas e filtros). */
export function useDebouncedValue<T>(value: T, wait: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), wait);
    return () => clearTimeout(id);
  }, [value, wait]);
  return debounced;
}
