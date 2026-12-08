import { createContext, useContext } from 'react';
import type { CountryCode } from './country';

export const CountryContext = createContext<{ canManage: boolean; timeZone: string; region?: CountryCode }>({ canManage: false, timeZone: 'Africa/Kampala' });
export const useCountryContext = () => useContext(CountryContext);

/** Date-only business dates keep their calendar day; instants use the viewer's zone. */
export function formatViewerDate(value: string, timeZone: string, withTime = true): string {
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(dateOnly ? `${value}T12:00:00Z` : value);
  if (!Number.isFinite(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: dateOnly ? 'UTC' : timeZone, day: 'numeric', month: 'short', year: 'numeric',
    ...(!dateOnly && withTime ? { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' } as const : {}),
  }).format(date);
}
