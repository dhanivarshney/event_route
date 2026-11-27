export type EventMode = 'offline' | 'online' | 'hybrid';

export type EventCategory =
  | 'Hackathon'
  | 'Coding Competition'
  | 'Technical Workshop'
  | 'Robotics'
  | 'Startup & Ideation'
  | 'Design Competition'
  | 'College Fest'
  | 'Conference';

export type VerificationStatus =
  | 'verified'
  | 'needs_verification'
  | 'demo'
  | 'past';

export interface EventRecord {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  category: EventCategory;
  organizerName: string;
  collegeName: string;
  venueName: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  startAt: string; // ISO 8601 string
  endAt: string; // ISO 8601 string
  registrationDeadline: string; // ISO 8601 string
  registrationUrl: string;
  sourceUrl: string;
  lastVerifiedAt: string;
  verificationStatus: VerificationStatus;
  eventMode: EventMode;
  eligibility: string;
  skills: string[];
  fee: number | null; // null = free or unknown
  currency: string;
  prizePool?: string;
  imageUrl: string;
  isDemo: boolean;
  teamSize?: string;
  minTeamSize?: number;
  maxTeamSize?: number;
  participationType?: 'individual' | 'team' | 'both';
  featured?: boolean;
}

export interface UserPreferences {
  interests: string[];
  skills: string[];
  preferredCategories: EventCategory[];
  preferredModes: EventMode[];
  maxTravelDurationMinutes: number; // e.g. 90 mins
  maxDistanceKm: number;
  budgetPreference: 'all' | 'free_only' | 'paid_ok';
  experienceLevel: 'beginner' | 'intermediate' | 'advanced' | 'all';
  homeLocationName: string;
  homeLatitude: number;
  homeLongitude: number;
}

export type SavedEventStatus = 'interested' | 'planning' | 'registered' | 'attended';

export interface SavedEventItem {
  eventId: string;
  status: SavedEventStatus;
  savedAt: string;
  notes?: string;
  coordinationOpen?: boolean;
}

export interface TravelCoordination {
  eventId: string;
  userDisplayName: string;
  contactHandle?: string; // Telegram / Discord / College email
  departureLocation: string;
  preferredMode: 'metro' | 'driving' | 'shared_cab' | 'carpool';
  notes?: string;
  createdAt: string;
}

export interface FeasibilityInput {
  eventStartTime: string; // ISO
  estimatedTravelDurationMinutes: number; // minutes
  safetyBufferMinutes: number; // minutes default 30
  plannedDepartureTime?: string; // ISO, optional if user already picked a departure time
}

export type FeasibilityVerdict =
  | 'feasible'
  | 'tight'
  | 'risky'
  | 'too_late'
  | 'event_started'
  | 'insufficient_data';

export interface FeasibilityResult {
  verdict: FeasibilityVerdict;
  verdictLabel: string;
  verdictBadgeColor: 'green' | 'amber' | 'red' | 'gray';
  targetArrival: string; // ISO
  recommendedDeparture: string; // ISO
  estimatedArrival?: string; // ISO (if user picked plannedDeparture)
  safetyBufferMinutes: number;
  travelDurationMinutes: number;
  spareBufferMinutes?: number;
  explanation: string;
  advice: string[];
}

export interface MatchScoreResult {
  score: number; // 0 to 100
  reasons: string[];
  categoryMatch: boolean;
  skillMatches: string[];
  modeMatch: boolean;
  distanceFeasible: boolean;
}

export interface RouteEstimate {
  distanceKm: number;
  durationMinutes: number;
  geometryCoords?: [number, number][]; // [lat, lng] array
  provider: 'osrm' | 'haversine_fallback' | 'manual';
  summary?: string;
  isFallback: boolean;
}

export interface ClashResult {
  hasClash: boolean;
  clashType: 'overlap' | 'tight_travel' | 'deadline_passed' | 'none';
  severity: 'high' | 'medium' | 'info';
  description: string;
  eventAId?: string;
  eventBId?: string;
}

export interface StudentPersona {
  id: string;
  name: string;
  avatar: string;
  collegeName: string;
  collegeShort: string;
  branchYear: string;
  city: string;
  homeLatitude: number;
  homeLongitude: number;
  homeLocationName: string;
  interests: string[];
  skills: string[];
  preferredCategories: EventCategory[];
  preferredModes: EventMode[];
  maxTravelDurationMinutes: number;
  maxDistanceKm: number;
  budgetPreference: 'all' | 'free_only' | 'paid_ok';
  defaultSavedEventIds: string[];
  rollNo?: string;
  email?: string;
  githubUrl?: string;
  leetcodeHandle?: string;
  nearestMetroStation?: string;
  githubStats?: {
    username: string;
    publicRepos: number;
    languages: string[];
    topics: string[];
    lastSyncedAt: string;
  };
  leetcodeStats?: {
    username: string;
    totalSolved: number;
    easySolved: number;
    mediumSolved: number;
    hardSolved: number;
    topTags: string[];
    lastSyncedAt: string;
  };
}

export interface MetroStationStop {
  name: string;
  line: string; // e.g. 'Red Line', 'Blue Line', 'Yellow Line', 'Magenta Line', 'Aqua Line', 'Violet Line'
  lineColor: string; // hex code for UI badges
  isInterchange?: boolean;
  interchangeTo?: string;
  stationNumber?: number;
}

export interface MetroStationRoute {
  originStation: string;
  destinationStation: string;
  lines: string[]; // e.g. ['Red Line', 'Yellow Line']
  lineColors?: string[];
  interchanges: string[]; // e.g. ['Kashmere Gate']
  totalStations: number;
  estimatedTransitMinutes: number;
  fareInr: number;
  lastMileWalkingMinutes: number;
  firstMileWalkingMinutes: number;
  totalDistanceKm?: number;
  detailedStations?: MetroStationStop[];
  firstMileGuide?: string;
  lastMileGuide?: string;
  frequencyMinutes?: number;
  interchangeWaitMinutes?: number;
}

