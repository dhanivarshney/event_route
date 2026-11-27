/**
 * Date and Time utilities for EventRoute
 * Handles timezone formatting, relative countdowns, active-event checks, and RFC 5545 .ics generation
 */

export function isEventActive(
  event: {
    endAt?: string;
    registrationDeadline?: string;
    verificationStatus?: string;
  },
  referenceNowMs: number = Date.now()
): boolean {
  if (!event) return false;
  if (event.verificationStatus === 'past') return false;

  const endMs = event.endAt ? new Date(event.endAt).getTime() : NaN;
  const regMs = event.registrationDeadline ? new Date(event.registrationDeadline).getTime() : NaN;

  if (isNaN(endMs) && isNaN(regMs)) return false;
  if (!isNaN(endMs) && endMs <= referenceNowMs) return false;
  if (!isNaN(regMs) && regMs <= referenceNowMs) return false;

  return true;
}

export function filterActiveEvents<
  T extends {
    endAt?: string;
    registrationDeadline?: string;
    verificationStatus?: string;
  }
>(events: T[], referenceNowMs: number = Date.now()): T[] {
  return events.filter((ev) => isEventActive(ev, referenceNowMs));
}

export function formatDateTime(isoString: string): string {
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return 'Date TBD';
    return d.toLocaleString('en-IN', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  } catch {
    return 'Date TBD';
  }
}

export function formatDateOnly(isoString: string): string {
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return 'Date TBD';
    return d.toLocaleDateString('en-IN', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  } catch {
    return 'Date TBD';
  }
}

export function formatTimeOnly(isoString: string): string {
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return 'Time TBD';
    return d.toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  } catch {
    return 'Time TBD';
  }
}

export function getRelativeCountdown(targetIso: string, referenceNowMs?: number): {
  label: string;
  isPast: boolean;
  daysRemaining: number;
  hoursRemaining: number;
} {
  const target = new Date(targetIso).getTime();
  const now = referenceNowMs ?? Date.now();
  const diff = target - now;

  if (isNaN(target)) {
    return { label: 'Date unknown', isPast: false, daysRemaining: 0, hoursRemaining: 0 };
  }

  if (diff <= 0) {
    return { label: 'Event started or completed', isPast: true, daysRemaining: 0, hoursRemaining: 0 };
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

  let label = '';
  if (days > 1) {
    label = `${days} days left`;
  } else if (days === 1) {
    label = 'Tomorrow';
  } else if (hours > 0) {
    label = `In ${hours} hours`;
  } else {
    label = 'Starting soon';
  }

  return { label, isPast: false, daysRemaining: days, hoursRemaining: hours };
}

export function formatDurationMinutes(minutes: number): string {
  if (minutes < 60) {
    return `${Math.round(minutes)} min`;
  }
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (mins === 0) {
    return `${hrs} hr`;
  }
  return `${hrs} hr ${mins} min`;
}

/**
 * Generate iCalendar RFC 5545 string for downloading and opening in Google / Apple Calendar
 */
export function generateICalendarEvent({
  title,
  description,
  venueName,
  address,
  startAt,
  endAt,
  url
}: {
  title: string;
  description: string;
  venueName: string;
  address: string;
  startAt: string;
  endAt: string;
  url: string;
}): string {
  const formatIcsDate = (isoStr: string) => {
    const d = new Date(isoStr);
    return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  };

  const escapeIcs = (str: string) => {
    return str.replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  };

  const startDateFormatted = formatIcsDate(startAt);
  const endDateFormatted = formatIcsDate(endAt);
  const nowFormatted = formatIcsDate(new Date().toISOString());
  const uid = `eventroute-${Date.now()}-${Math.random().toString(36).substring(2, 9)}@eventroute.app`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//EventRoute//Smart Event Journey//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${nowFormatted}`,
    `DTSTART:${startDateFormatted}`,
    `DTEND:${endDateFormatted}`,
    `SUMMARY:${escapeIcs(title)}`,
    `DESCRIPTION:${escapeIcs(description + `\\n\\nRegistration & Details: ${url}`)}`,
    `LOCATION:${escapeIcs(`${venueName}, ${address}`)}`,
    `URL:${url}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');
}
