import { EventRecord, ClashResult } from '../types';
import { calculateHaversineDistanceKm } from './routeService';
import { formatDateTime } from './dateUtils';

/**
 * Smart Clash Detector:
 * Checks a list of saved events to detect:
 * 1. Schedule Overlaps: Event A and Event B run simultaneously.
 * 2. Tight Travel Conflicts: Event A finishes, but time until Event B starts is less than travel duration + buffer.
 * 3. Approaching Registration Deadlines: Events with deadlines within 48 hours or passed.
 */
export function detectScheduleClashes(events: EventRecord[], referenceNowMs?: number): ClashResult[] {
  const results: ClashResult[] = [];
  if (events.length === 0) return results;

  const now = referenceNowMs ?? new Date('2026-10-10T21:00:00+05:30').getTime();

  // 1. Check registration deadlines
  events.forEach((ev) => {
    const deadlineMs = new Date(ev.registrationDeadline).getTime();
    if (!isNaN(deadlineMs)) {
      const diffHrs = (deadlineMs - now) / (1000 * 60 * 60);
      if (diffHrs < 0) {
        results.push({
          hasClash: true,
          clashType: 'deadline_passed',
          severity: 'info',
          description: `Registration for "${ev.title}" closed on ${formatDateTime(
            ev.registrationDeadline
          )}.`,
          eventAId: ev.id
        });
      } else if (diffHrs <= 48) {
        results.push({
          hasClash: true,
          clashType: 'deadline_passed',
          severity: 'medium',
          description: `Urgent: Registration for "${ev.title}" closes in ${Math.round(
            diffHrs
          )} hours (${formatDateTime(ev.registrationDeadline)})!`,
          eventAId: ev.id
        });
      }
    }
  });

  // 2. Pairwise comparison of event timings
  const sorted = [...events].sort(
    (a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime()
  );

  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const evA = sorted[i];
      const evB = sorted[j];

      const startA = new Date(evA.startAt).getTime();
      const endA = new Date(evA.endAt).getTime();
      const startB = new Date(evB.startAt).getTime();
      const endB = new Date(evB.endAt).getTime();

      // Check Direct Time Overlap
      // Overlap condition: startA < endB && startB < endA
      if (startA < endB && startB < endA) {
        results.push({
          hasClash: true,
          clashType: 'overlap',
          severity: 'high',
          description: `Schedule Overlap: "${evA.title}" (${evA.collegeName}) overlaps with "${evB.title}" (${evB.collegeName}).`,
          eventAId: evA.id,
          eventBId: evB.id
        });
        continue;
      }

      // Check Tight Travel between back-to-back offline events
      // Time gap between end of A and start of B
      if (evA.eventMode !== 'online' && evB.eventMode !== 'online') {
        const gapMinutes = (startB - endA) / (1000 * 60);

        // If the gap is positive but under 5 hours, evaluate transit time
        if (gapMinutes >= 0 && gapMinutes < 300) {
          const distKm = calculateHaversineDistanceKm(
            evA.latitude,
            evA.longitude,
            evB.latitude,
            evB.longitude
          );
          // Estimated road duration: dist * 1.35 road factor / 28 km/h + 30 min buffer
          const estimatedTransitMinutes = Math.round((distKm * 1.35 * 60) / 28) + 30;

          if (gapMinutes < estimatedTransitMinutes) {
            results.push({
              hasClash: true,
              clashType: 'tight_travel',
              severity: 'high',
              description: `Impossible Transit: Only ${Math.round(
                gapMinutes
              )} minutes between "${evA.title}" ending and "${evB.title}" starting. Estimated transit between ${
                evA.city
              } and ${evB.city} requires ~${estimatedTransitMinutes} mins.`,
              eventAId: evA.id,
              eventBId: evB.id
            });
          }
        }
      }
    }
  }

  return results;
}
