import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { toISODate } from '../utils/plannerMath';
import { followToday, msUntilTomorrow } from '../utils/today';

/** Current local date. Updates at midnight and whenever the app comes back to the foreground. */
export function useTodayIso(): string {
  const [todayIso, setTodayIso] = useState(() => toISODate());

  useEffect(() => {
    const refresh = () => setTodayIso(toISODate());
    const timeout = window.setTimeout(refresh, msUntilTomorrow(new Date()) + 100);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearTimeout(timeout);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [todayIso]);

  return todayIso;
}

/** Date field state that starts on today and keeps following it until the user picks another day. */
export function useDateFollowingToday(
  todayIso: string,
  initial: string = todayIso,
): [string, Dispatch<SetStateAction<string>>] {
  const [value, setValue] = useState(initial);
  const previousToday = useRef(todayIso);

  useEffect(() => {
    const from = previousToday.current;
    if (from === todayIso) return;
    previousToday.current = todayIso;
    setValue((current) => followToday(current, from, todayIso));
  }, [todayIso]);

  return [value, setValue];
}
