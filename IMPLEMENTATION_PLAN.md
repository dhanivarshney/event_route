# Implementation Plan — EventRoute

**Product Tagline:** *“Discover the event. Know if you can make it.”*  
**Platform:** Next.js (App Router) + TypeScript + Tailwind CSS + Leaflet / OSRM + Local Storage Adapter

---

## 1. Executive Architecture & Design Philosophy

EventRoute solves a critical pain point for college students across Delhi-NCR and inter-college hubs: discovering high-value opportunities (hackathons, coding contests, robotics fests, conferences) while simultaneously calculating whether they can realistically reach the venue on time.

### Core Pillars
1. **Explainable AI Opportunity Matching:** Transparent scoring (0–100) based on student skills, interests, budget, and distance.
2. **Signature "Can I Make It?" Feasibility Engine:** Deterministic journey calculations accounting for event start time, road travel duration, configurable safety buffers, and practical travel advisories.
3. **Interactive Visual Explorer & Route Planner:** Leaflet-powered maps, OSRM road routing with graceful Haversine fallback, and one-click Google Maps navigation integration.
4. **Smart Clash Detector & Timeline:** Identifies schedule overlaps and physically impossible back-to-back travel between venues.
5. **My Event Journey Dashboard:** Personal tracking (Interested → Planning → Registered → Attended), calendar ICS export, and team-up travel coordination.
6. **Verified Intelligence:** Honest labeling of verified sources vs. demo records, avoiding phantom promises or fake real-time claims.

---

## 2. Directory Structure & File Map

```
c:/Users/hp/Event Route/
├── types/
│   └── index.ts                      # EventRecord, UserPreferences, Feasibility, Routes, Clash models
├── data/
│   ├── seedEvents.ts                 # 15 realistic Delhi-NCR / Ghaziabad / Noida college events
│   └── demoLocations.ts              # Predefined college campuses and hubs (AKGEC, IITD, DTU, etc.)
├── lib/
│   ├── dateUtils.ts                  # Safe time formatting, ISO calculations, countdowns
│   ├── feasibilityEngine.ts          # Pure logic: Target Arrival, Departure Recommendation, Buffer checks
│   ├── recommendationEngine.ts       # Explainable 0-100 matching algorithm with textual reasoning
│   ├── clashDetector.ts              # Overlap & inter-event travel feasibility checker
│   ├── routeService.ts               # OSRM public API integration + robust Haversine/speed fallback
│   ├── calendarExport.ts             # RFC 5545 standard .ics file generator
│   └── storage.ts                    # LocalStorage adapter with reactive hooks + Supabase-ready interface
├── components/
│   ├── Navbar.tsx                    # Header with responsive navigation, logo, and quick links
│   ├── Footer.tsx                    # Professional footer with disclaimers and external links
│   ├── VerificationBadge.tsx         # Visual status indicator (Verified, Needs Check, Demo)
│   ├── FeasibilityWidget.tsx         # Interactive "Can I Make It?" calculator with slider & verdict
│   ├── MatchScoreBadge.tsx           # Transparent match breakdown badge
│   ├── EventCard.tsx                 # Rich event card with actions: View, Plan, Compare, Save
│   ├── EventFilters.tsx              # Search, category, mode, fee, distance & sorting controls
│   ├── Map/
│   │   ├── LeafletMap.tsx            # Dynamic client-only Leaflet map with markers & route polyline
│   │   └── MapWrapper.tsx            # Next.js dynamic import wrapper (SSR-safe)
│   ├── ComparisonDrawer.tsx          # Side-by-side comparison modal/tray for 2–3 events
│   ├── TravelCoordinationModal.tsx   # Team-up and carpool/metro travel squad preference modal
│   └── ClashAlertBanner.tsx          # Alerting banner for schedule overlaps in journey
├── app/
│   ├── layout.tsx                    # Root layout with font, metadata, navigation, footer
│   ├── page.tsx                      # High-impact Landing Page with interactive preview & value prop
│   ├── events/
│   │   └── page.tsx                  # Full Discovery Dashboard (search, filter, sort, match score)
│   ├── events/[id]/
│   │   └── page.tsx                  # Deep Event Details with venue preview & embedded feasibility
│   ├── explore/
│   │   └── page.tsx                  # Interactive Map Explorer (dual list & map view)
│   ├── planner/
│   │   └── page.tsx                  # Dedicated Road Route & Journey Planner with OSRM
│   ├── feasibility/
│   │   └── page.tsx                  # Standalone "Can I Make It?" testing sandbox & engine
│   ├── compare/
│   │   └── page.tsx                  # Dedicated side-by-side comparison matrix
│   └── my-journey/
│       └── page.tsx                  # Student journey dashboard, saved items, clash detector, ICS export
├── tests/
│   ├── feasibility.test.ts           # Unit tests for feasibility calculations and edge cases
│   ├── recommendation.test.ts        # Unit tests for matching algorithm
│   └── clashDetector.test.ts         # Unit tests for schedule conflict logic
```

---

## 3. Detailed Component & Feature Implementation Roadmap

### Phase 1: Foundation & Data Architecture (In Progress)
- [x] Configure TypeScript definitions (`types/index.ts`) for events, preferences, feasibility, routing, and clashes.
- [ ] Create `data/seedEvents.ts` with 15 realistic student events across Ghaziabad (AKGEC, KIET, ABES), Greater Noida (Galgotias, Bennett), Delhi (IIT Delhi, DTU, NSUT, IIIT Delhi), and Noida (Amity, JSS).
- [ ] Create `data/demoLocations.ts` with student hubs for quick selection in departure time calculations.
- [ ] Implement `lib/dateUtils.ts` with timezone-safe formatting, countdown timers, and RFC-compliant `.ics` generation.

### Phase 2: Core Business Logic & Engines (Deterministic & Testable)
- [ ] **Feasibility Engine (`lib/feasibilityEngine.ts`)**:
  - `Target Arrival = Event Start Time - Safety Buffer`
  - `Recommended Departure = Target Arrival - Estimated Travel Duration`
  - `Estimated Arrival = Planned Departure + Estimated Travel Duration`
  - Honest status thresholds: `feasible`, `tight`, `risky`, `too_late`, `event_started`, `insufficient_data`.
  - Comprehensive explanations and safety margin metrics.
- [ ] **Explainable Match Engine (`lib/recommendationEngine.ts`)**:
  - Normalized weights: Category (35%), Skills (25%), Mode (15%), Distance (15%), Budget (10%).
  - Textual bulleted justification: *"Why this matches you"*.
- [ ] **Clash Detector (`lib/clashDetector.ts`)**:
  - Calculates time gaps between consecutive saved events.
  - Compares available time against travel duration between venues.
- [ ] **Unit Tests (`tests/`)**:
  - Run node test runner / custom assertions validating buffer boundaries, midnight cross-overs, and negative margins.

### Phase 3: Route & Geolocation Services
- [ ] **OSRM Routing Integration (`lib/routeService.ts`)**:
  - Public OSRM driving service query (`https://router.project-osrm.org/route/v1/driving/...`).
  - Safe timeout fallback to Haversine straight-line distance with standard urban transit speed (25 km/h) clearly flagged as an estimate.
  - External Google Maps direction deeplink generator (`https://www.google.com/maps/dir/?api=1&origin=...&destination=...`).

### Phase 4: UI/UX & Page Development
- [ ] **Layout & Navigation**:
  - Sleek modern top navbar with route indicators, saved event badge counter, and responsive mobile sheet menu.
- [ ] **Page A: Landing Page (`/`)**:
  - Hero section: *"Discover Opportunities. Plan Your Journey."*
  - Live interactive "Can I Make It?" quick demo calculator directly on the hero.
  - Feature highlights, "How it works" 4-step flow, and featured events preview.
- [ ] **Page B: Event Discovery Dashboard (`/events`)**:
  - Instant live filter bar: search, category pills, mode buttons, free-only toggle, max distance slider, sort dropdown.
  - Event cards featuring tags, countdowns, verification badges, match scores, and action buttons.
- [ ] **Page C: Event Details (`/events/[id]`)**:
  - Detailed overview: rules, prizes, organizer verification, countdown, venue coordinates, dynamic map preview, and direct journey planner launcher.
- [ ] **Page D: Map Explorer (`/explore`)**:
  - Split screen: interactive Leaflet map + scrollable event cards.
  - Marker clustering/highlighting on hover and click.
- [ ] **Page E: Journey Planner (`/planner`)**:
  - Origin selector (Presets: Hostels/Metro stations or custom coordinates), destination event picker.
  - Turn-by-turn road distance, travel duration, map polyline, and external navigation link.
- [ ] **Page F: "Can I Make It?" Feasibility Suite (`/feasibility`)**:
  - Dedicated interactive workbench allowing students to test scenarios, adjust buffer sliders (10m to 90m), and inspect arrival guarantees disclaimer.
- [ ] **Page G: My Event Journey & Clash Management (`/my-journey`)**:
  - Timeline of saved/registered events, conflict warnings, .ics calendar export button, and team-up travel coordination hub.
- [ ] **Page H: Event Comparison (`/compare`)**:
  - Side-by-side comparison table for up to 3 selected events.

### Phase 5: Verification, Quality Assurance & Build
- [ ] Verify local storage state management for guest users.
- [ ] Run automated tests for feasibility and clash algorithms.
- [ ] Run `npm run build` to verify clean Next.js 16 production compilation with zero TypeScript or Turbopack errors.
- [ ] Generate comprehensive documentation and hackathon presentation guide.
