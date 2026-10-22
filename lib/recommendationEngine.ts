import { EventRecord, UserPreferences, MatchScoreResult } from '../types';

/**
 * Transparent, explainable opportunity recommendation engine.
 * Computes a normalized match score from 0 to 100 based on:
 * - Category alignment (30%)
 * - Skills alignment (30%)
 * - Mode match (15%)
 * - Budget preference (15%)
 * - Distance feasibility (10%)
 *
 * Provides human-readable reasons explaining WHY the event matched.
 */
export function calculateMatchScore(
  event: EventRecord,
  preferences: UserPreferences,
  distanceKm?: number
): MatchScoreResult {
  let score = 0;
  const reasons: string[] = [];
  const skillMatches: string[] = [];

  // 1. Category Alignment (Max 30 pts)
  const categoryMatch = preferences.preferredCategories.includes(event.category);
  if (categoryMatch) {
    score += 30;
    reasons.push(`Direct match with your interest in "${event.category}"`);
  } else if (preferences.preferredCategories.length === 0) {
    // Neutral if user has no explicit preferences selected
    score += 15;
  }

  // 2. Skill Overlap & Coding Profile Synergy (Max 30 pts)
  if (preferences.skills.length > 0 && event.skills.length > 0) {
    const userSkillsLower = preferences.skills.map((s) => s.toLowerCase());
    event.skills.forEach((eventSkill) => {
      if (
        userSkillsLower.some(
          (us) =>
            us.includes(eventSkill.toLowerCase()) ||
            eventSkill.toLowerCase().includes(us)
        )
      ) {
        skillMatches.push(eventSkill);
      }
    });

    if (skillMatches.length > 0) {
      const matchRatio = Math.min(skillMatches.length / Math.min(preferences.skills.length, 3), 1);
      const points = Math.round(matchRatio * 30);
      score += points;
      reasons.push(
        `Direct match with your verified skills: ${skillMatches.slice(0, 3).join(', ')}${
          skillMatches.length > 3 ? ` +${skillMatches.length - 3} more` : ''
        }`
      );
    } else {
      score += 5; // Minimal baseline for non-matching specific skills
    }
  } else if (preferences.skills.length === 0) {
    // If student has not set any skills, transparently reflect lower match & guide them to complete profile
    score += 10;
    reasons.push('Add your skills or sync GitHub/LeetCode to boost profile match');
  } else {
    // If event has no specific skills listed
    score += 15;
  }

  // 3. Mode Preference (Max 15 pts)
  const modeMatch =
    preferences.preferredModes.length === 0 ||
    preferences.preferredModes.includes(event.eventMode);

  if (modeMatch) {
    score += 15;
    if (event.eventMode === 'offline') {
      reasons.push('In-person offline experience offering on-campus networking');
    } else if (event.eventMode === 'hybrid') {
      reasons.push('Hybrid format allows flexible participation options');
    } else {
      reasons.push('Virtual event — zero transit time required');
    }
  }

  // 4. Budget Preference (Max 15 pts)
  const isFree = event.fee === 0 || event.fee === null;
  if (preferences.budgetPreference === 'free_only') {
    if (isFree) {
      score += 15;
      reasons.push('Free registration with zero entry fee');
    } else {
      score += 0;
      reasons.push(`Paid event (₹${event.fee}) — outside free-only preference`);
    }
  } else {
    score += 15;
    if (isFree) {
      reasons.push('Free registration');
    } else if (event.fee) {
      reasons.push(`Budget-friendly fee (₹${event.fee})`);
    }
  }

  // 5. Distance Feasibility (Max 10 pts)
  let distanceFeasible = true;
  if (distanceKm !== undefined && event.eventMode !== 'online') {
    if (distanceKm <= preferences.maxDistanceKm) {
      score += 10;
      reasons.push(
        `Within your preferred travel radius (~${Math.round(distanceKm)} km from your base)`
      );
    } else {
      distanceFeasible = false;
      const penalty = Math.max(0, 10 - Math.round((distanceKm - preferences.maxDistanceKm) / 5));
      score += penalty;
      reasons.push(
        `Distance (~${Math.round(distanceKm)} km) is beyond your preferred ${preferences.maxDistanceKm} km limit`
      );
    }
  } else {
    score += 10;
  }

  // Normalized bounds [0, 100]
  score = Math.min(100, Math.max(0, Math.round(score)));

  return {
    score,
    reasons,
    categoryMatch,
    skillMatches,
    modeMatch,
    distanceFeasible
  };
}

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  interests: ['Artificial Intelligence', 'Machine Learning (AIML)', 'Deep Learning', 'Hackathons', 'Computer Vision'],
  skills: ['Python', 'Machine Learning', 'AI/ML', 'PyTorch', 'Next.js', 'FastAPI'],
  preferredCategories: ['Hackathon', 'Coding Competition', 'Technical Workshop'],
  preferredModes: ['offline', 'hybrid', 'online'],
  maxTravelDurationMinutes: 90,
  maxDistanceKm: 50,
  budgetPreference: 'all',
  experienceLevel: 'all',
  homeLocationName: 'RKGIT Campus, Delhi-Meerut Road, Ghaziabad',
  homeLatitude: 28.718,
  homeLongitude: 77.4475
};
