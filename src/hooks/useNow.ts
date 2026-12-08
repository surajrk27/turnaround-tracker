import { useEffect, useState } from 'react';

export function useNow(clock: () => number = Date.now, intervalMs = 10_000): number {
  const [now, setNow] = useState(clock);

  useEffect(() => {
    const id = setInterval(() => setNow(clock()), intervalMs);
    return () => clearInterval(id);
  }, [clock, intervalMs]);

  return now;
}
