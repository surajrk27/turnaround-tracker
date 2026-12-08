const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });

export const formatClock = (ms: number): string => clock.format(ms);

export const formatMinutes = (min: number): string => `${min > 0 ? '+' : ''}${min} min`;
