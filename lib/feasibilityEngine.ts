import { FeasibilityInput, FeasibilityResult, FeasibilityVerdict } from '../types';
import { formatTimeOnly, formatDurationMinutes } from './dateUtils';

/**
 * Feasibility Engine ("Can I Make It?")
 * Deterministic business logic calculating target arrival, recommended departure, and safety buffer tolerances.
 *
 * Core Math:
 * Target Arrival = Event Start Time − Safety Buffer
 * Recommended Departure = Target Arrival − Estimated Travel Duration
 * Estimated Arrival = Planned Departure + Estimated Travel Duration (when user specifies planned departure)
 */
export function calculateFeasibility(input: FeasibilityInput, referenceNow?: Date): FeasibilityResult {
  const {
    eventStartTime,
    estimatedTravelDurationMinutes,
    safetyBufferMinutes,
    plannedDepartureTime
  } = input;

  const eventStartDate = new Date(eventStartTime);
  // Deterministic baseline if referenceNow is omitted
  const now = referenceNow || new Date('2026-10-10T21:00:00+05:30');

  // Guard: Invalid event date or missing travel estimate
  if (isNaN(eventStartDate.getTime()) || estimatedTravelDurationMinutes <= 0) {
    return {
      verdict: 'insufficient_data',
      verdictLabel: 'Insufficient Information',
      verdictBadgeColor: 'gray',
      targetArrival: '',
      recommendedDeparture: '',
      safetyBufferMinutes,
      travelDurationMinutes: estimatedTravelDurationMinutes,
      explanation: 'Missing travel estimate or invalid event start time to compute feasibility.',
      advice: ['Enter an origin location to calculate route travel time or specify minutes manually.']
    };
  }

  // Guard: Event already started or past
  if (eventStartDate.getTime() < now.getTime()) {
    return {
      verdict: 'event_started',
      verdictLabel: 'Event Already Underway / Past',
      verdictBadgeColor: 'red',
      targetArrival: eventStartDate.toISOString(),
      recommendedDeparture: eventStartDate.toISOString(),
      safetyBufferMinutes,
      travelDurationMinutes: estimatedTravelDurationMinutes,
      explanation: 'This event has already started or concluded. You cannot attend on time.',
      advice: ['Check upcoming events in the discovery dashboard or explore virtual recordings.']
    };
  }

  // Calculate Target Arrival = Event Start - Safety Buffer
  const targetArrivalMs = eventStartDate.getTime() - safetyBufferMinutes * 60 * 1000;
  const targetArrivalDate = new Date(targetArrivalMs);

  // Calculate Recommended Departure = Target Arrival - Estimated Travel Duration
  const recommendedDepartureMs = targetArrivalMs - estimatedTravelDurationMinutes * 60 * 1000;
  const recommendedDepartureDate = new Date(recommendedDepartureMs);

  let verdict: FeasibilityVerdict = 'feasible';
  let verdictLabel = 'Looks Feasible';
  let verdictBadgeColor: 'green' | 'amber' | 'red' | 'gray' = 'green';
  let spareBufferMinutes: number | undefined = safetyBufferMinutes;
  let explanation = '';
  const advice: string[] = [];

  // If user passed a specific planned departure time, assess if it makes them on time
  if (plannedDepartureTime) {
    const plannedDepDate = new Date(plannedDepartureTime);
    if (!isNaN(plannedDepDate.getTime())) {
      const estimatedArrivalMs = plannedDepDate.getTime() + estimatedTravelDurationMinutes * 60 * 1000;
      const estimatedArrivalDate = new Date(estimatedArrivalMs);

      // Remaining buffer = Event Start Time - Estimated Arrival Time
      const bufferRemainingMinutes = (eventStartDate.getTime() - estimatedArrivalMs) / (60 * 1000);
      spareBufferMinutes = Math.round(bufferRemainingMinutes);

      if (bufferRemainingMinutes < 0) {
        // Late arrival
        verdict = 'too_late';
        verdictLabel = 'Arrival Too Late';
        verdictBadgeColor = 'red';
        explanation = `Leaving at ${formatTimeOnly(plannedDepartureTime)} means arriving at ~${formatTimeOnly(estimatedArrivalDate.toISOString())}, which is ${Math.abs(Math.round(bufferRemainingMinutes))} minutes after the event starts.`;
        advice.push(
          `Depart at or before ${formatTimeOnly(recommendedDepartureDate.toISOString())} to arrive safely.`,
          'Consider rapid metro lines or direct cabs instead of multi-transfer routes.'
        );
      } else if (bufferRemainingMinutes < 10) {
        verdict = 'risky';
        verdictLabel = 'Extremely Risky';
        verdictBadgeColor = 'red';
        explanation = `Your planned arrival is only ${Math.round(bufferRemainingMinutes)} minutes before start. Any minor traffic delay or registration queue will make you miss entry.`;
        advice.push(
          'Increase your buffer by departing at least 20-30 minutes earlier.',
          'Campus entry gates and biometric verification often take 10-15 minutes.'
        );
      } else if (bufferRemainingMinutes < safetyBufferMinutes) {
        verdict = 'tight';
        verdictLabel = 'Tight Schedule';
        verdictBadgeColor = 'amber';
        explanation = `You have a spare cushion of ${Math.round(bufferRemainingMinutes)} minutes, which is lower than your desired ${safetyBufferMinutes} min safety buffer.`;
        advice.push(
          'Keep your college ID and entry QR ready before arriving to speed up registration.',
          'Monitor Delhi-NCR traffic choke points like Gazipur, Kalindi Kunj, or Pari Chowk.'
        );
      } else {
        verdict = 'feasible';
        verdictLabel = 'Comfortable Journey';
        verdictBadgeColor = 'green';
        explanation = `Leaving at ${formatTimeOnly(plannedDepartureTime)} provides a comfortable ${Math.round(bufferRemainingMinutes)} minute safety margin before the event begins.`;
        advice.push(
          'Your schedule accounts for both travel time and unexpected campus delays.',
          'Check metro cards or transit passes beforehand.'
        );
      }

      return {
        verdict,
        verdictLabel,
        verdictBadgeColor,
        targetArrival: targetArrivalDate.toISOString(),
        recommendedDeparture: recommendedDepartureDate.toISOString(),
        estimatedArrival: estimatedArrivalDate.toISOString(),
        safetyBufferMinutes,
        travelDurationMinutes: estimatedTravelDurationMinutes,
        spareBufferMinutes,
        explanation,
        advice
      };
    }
  }

  // No specific planned departure provided: evaluate whether recommended departure is in the future
  const nowMs = now.getTime();
  const minutesUntilRecommendedDep = (recommendedDepartureMs - nowMs) / (60 * 1000);

  if (minutesUntilRecommendedDep < 0) {
    // If recommended departure has already passed, student needs to leave immediately or is running late
    const minutesUntilEvent = (eventStartDate.getTime() - nowMs) / (60 * 1000);
    const possibleBufferNow = minutesUntilEvent - estimatedTravelDurationMinutes;

    if (possibleBufferNow < 0) {
      verdict = 'too_late';
      verdictLabel = 'No Longer Feasible';
      verdictBadgeColor = 'red';
      explanation = `Even if you leave right now, travel time (${formatDurationMinutes(estimatedTravelDurationMinutes)}) exceeds the remaining time until the event starts.`;
      advice.push(
        'The event start time cannot be reached without an unavoidable delay.',
        'Contact organizers if late arrivals are allowed for your track.'
      );
    } else if (possibleBufferNow < 15) {
      verdict = 'tight';
      verdictLabel = 'Urgent: Depart Immediately';
      verdictBadgeColor = 'amber';
      explanation = `Your ideal departure window has passed. Leaving immediately still allows you to arrive ~${Math.round(possibleBufferNow)} minutes before start.`;
      advice.push(
        'Leave right away without further delay.',
        'Opt for express highway or metro corridors.'
      );
    }
  } else {
    verdict = 'feasible';
    verdictLabel = 'Feasible with Recommended Departure';
    verdictBadgeColor = 'green';
    explanation = `To comfortably arrive at the venue by ${formatTimeOnly(targetArrivalDate.toISOString())} (${safetyBufferMinutes} min before start), you should depart by ${formatTimeOnly(recommendedDepartureDate.toISOString())}.`;
    advice.push(
      `Estimated travel duration: ${formatDurationMinutes(estimatedTravelDurationMinutes)}.`,
      `Safety buffer of ${safetyBufferMinutes} minutes gives you ample room for registration and finding the hall.`
    );
  }

  return {
    verdict,
    verdictLabel,
    verdictBadgeColor,
    targetArrival: targetArrivalDate.toISOString(),
    recommendedDeparture: recommendedDepartureDate.toISOString(),
    safetyBufferMinutes,
    travelDurationMinutes: estimatedTravelDurationMinutes,
    spareBufferMinutes,
    explanation,
    advice
  };
}
