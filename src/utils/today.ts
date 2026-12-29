export function msUntilTomorrow(now: Date): number {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return midnight.getTime() - now.getTime();
}

/** Moves a date field to the new day only if it was still showing the previous "today". */
export function followToday(value: string, previousToday: string, today: string): string {
  return value === previousToday ? today : value;
}
