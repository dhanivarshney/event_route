import { calculateFeasibility } from '../lib/feasibilityEngine';
import { calculateHaversineDistanceKm } from '../lib/routeService';
import { detectScheduleClashes } from '../lib/clashDetector';
import { calculateMatchScore, DEFAULT_USER_PREFERENCES } from '../lib/recommendationEngine';
import { SEED_EVENTS } from '../data/seedEvents';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

console.log('Running EventRoute Business Logic & Feasibility Test Suite...\n');

const DETERMINISTIC_TEST_NOW = new Date('2026-10-10T21:00:00+05:30');

// Test 1: Standard Feasibility Calculation
{
  const eventStart = '2026-10-24T10:00:00+05:30';
  const travelDuration = 75; // 75 mins
  const buffer = 20; // 20 mins
  const result = calculateFeasibility(
    {
      eventStartTime: eventStart,
      estimatedTravelDurationMinutes: travelDuration,
      safetyBufferMinutes: buffer
    },
    DETERMINISTIC_TEST_NOW
  );

  const targetArrival = new Date(result.targetArrival);
  const recDeparture = new Date(result.recommendedDeparture);

  assert(result.verdict === 'feasible', 'Verdict should be feasible');
  assert(targetArrival.getHours() === 9 && targetArrival.getMinutes() === 40, 'Target arrival should be 9:40 AM');
  assert(recDeparture.getHours() === 8 && recDeparture.getMinutes() === 25, 'Recommended departure should be 8:25 AM');
  console.log('✔ Test 1 Passed: Departure calculation (Event 10:00 AM - 20m buffer - 75m travel = 8:25 AM departure)');
}

// Test 2: User Planned Departure is Too Late
{
  const eventStart = '2026-10-24T10:00:00+05:30';
  const travelDuration = 60; // 60 mins
  const buffer = 15;
  // Student leaves at 9:30 AM (will arrive at 10:30 AM, 30 mins after start)
  const plannedDeparture = '2026-10-24T09:30:00+05:30';

  const result = calculateFeasibility(
    {
      eventStartTime: eventStart,
      estimatedTravelDurationMinutes: travelDuration,
      safetyBufferMinutes: buffer,
      plannedDepartureTime: plannedDeparture
    },
    DETERMINISTIC_TEST_NOW
  );

  assert(result.verdict === 'too_late', 'Verdict should be too_late');
  assert(result.verdictBadgeColor === 'red', 'Badge should be red');
  console.log('✔ Test 2 Passed: Late planned departure correctly detected as too_late');
}

// Test 3: Haversine distance accuracy between AKGEC and KIET
{
  const akgec = { lat: 28.6756, lon: 77.5028 };
  const kiet = { lat: 28.7532, lon: 77.4975 };
  const dist = calculateHaversineDistanceKm(akgec.lat, akgec.lon, kiet.lat, kiet.lon);

  // Approximately 8.6 km straight line
  assert(dist > 7 && dist < 11, `Expected distance ~8.6km, got ${dist}`);
  console.log(`✔ Test 3 Passed: AKGEC to KIET Haversine distance calculated accurately (~${dist.toFixed(1)} km)`);
}

// Test 4: Recommendation Match Score
{
  const event = SEED_EVENTS[0]; // HackDelhi NCR 2026 (Hackathon, Python, TypeScript, AI/ML)
  const matchResult = calculateMatchScore(event, DEFAULT_USER_PREFERENCES, 12);

  assert(matchResult.score >= 70, `Match score should be high for aligned hackathon, got ${matchResult.score}`);
  assert(matchResult.categoryMatch === true, 'Category match should be true');
  assert(matchResult.reasons.length > 0, 'Reasons list should not be empty');
  console.log(`✔ Test 4 Passed: Match score calculation works with explainable reasons (Score: ${matchResult.score})`);
}

// Test 5: Clash Detector between overlapping events
{
  const clashes = detectScheduleClashes(SEED_EVENTS);
  assert(clashes.length > 0, 'Should detect clashes in seed event dataset');
  console.log(`✔ Test 5 Passed: Detected ${clashes.length} schedule warnings/clashes in test events`);
}

console.log('\nAll 5 Unit Tests Passed Successfully!');
