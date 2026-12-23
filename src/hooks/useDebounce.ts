import { useEffect, useState } from 'react';

/**
 * Delays updating a value until the user stops changing it for `delay` ms.
 * Useful for search inputs and filters so we don't fire an API request on every keystroke.
 */
export function useDebounce<T>(value: T, delay = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}
