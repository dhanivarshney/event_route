# EventRoute — Navigate the Opportunity
> **AI-Powered Collegiate Hackathon Discovery, Real-Time Opportunity Radar & Intelligent Commute Planner**  
> *"Discover authentic collegiate hackathons. Know with certainty if you can make it."*

[![Next.js](https://img.shields.io/badge/Next.js-16.4-black.svg?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3-blue.svg?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue.svg?logo=typescript)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-CSS-38bdf8.svg?logo=tailwindcss)](https://tailwindcss.com/)
[![Leaflet](https://img.shields.io/badge/Leaflet-1.9-green.svg?logo=leaflet)](https://leafletjs.com/)
[![Unstop](https://img.shields.io/badge/Live_Data-Unstop_API-orange.svg)](https://unstop.com/)

---

## 1. Product Overview

College students across India frequently miss out on career-defining hackathons, robotics challenges, and coding competitions because:
- **Scattered Information:** Opportunity announcements are fragmented across Instagram stories, WhatsApp groups, and campus noticeboards.
- **Outdated / Fake Listings:** Aggregators often feature expired competitions, broken links, or generic homepages rather than active registration forms.
- **Commute Bottlenecks:** Students register without calculating **whether they can physically reach the venue on time**, leading to gate disqualifications caused by metro transfers, security queues, and regional traffic chokepoints.
- **Schedule Overlaps:** Simultaneous deadlines and clashing dates prevent students from planning a practical competition itinerary.

**EventRoute** solves this with a cohesive 5-step journey:  
**Discover &rarr; Match &rarr; Compare &rarr; Plan Route &rarr; Attend**

---

## 2. Core Features & Architectural Highlights

### 🎯 1. 90% Local Collegiate + 10% National Flagship Smart Distribution
- **Location-First Feed:** Dynamically prioritizes hackathons held within the student's local collegiate cluster (e.g., Delhi-NCR, Ghaziabad, Noida, Bengaluru, Mumbai).
- **88–90% Local Coverage:** Connects students directly with neighborhood campus competitions (e.g., *IPEC Ghaziabad, JIIT Noida, NIET Greater Noida, DTU Delhi, Galgotias University*).
- **10% Premier National Flagships:** Keeps students informed of top-tier nationwide innovation challenges (e.g., *Smart India Hackathon (SIH 2026), IIT Bombay Techfest, IIT Delhi Tryst*).
- **Direct, Working Portals:** Every single opportunity is grounded in verified, active registration URLs with zero dead or placeholder links.

### 🗺️ 2. Seamless Geospatial Map Radar (Auto-Appear on Drag)
- Built with an interactive Leaflet and OpenStreetMap integration.
- **Zero-Click Exploration:** As the student drags or pans the map to any region across India, a debounced geospatial engine (400ms) automatically resolves the nearest campus hub and streams live hackathon markers without requiring any "Search this area" button click.
- **Smooth Viewport Preservation:** Uses `disableAutoFitBounds` during pan sessions so new venue markers seamlessly materialize right before the student's eyes without camera snapping.

### 🚀 3. The Signature "Can I Make It?" Feasibility Engine
Unlike generic listing boards, EventRoute provides a deterministic transit feasibility evaluation:
- **Target Arrival:** `Event Start Time − Required Safety Buffer`
- **Recommended Departure:** `Target Arrival − Estimated Road Transit Duration`
- **Estimated Arrival:** `Planned Departure + Travel Duration`
- **Configurable Buffer Margins:** 15m to 90m buffers for security gates, badge registration desks, and transit transfers.
- **Honest Assessments:** Outputs practical advisories:
  - *"Looks feasible with current estimate"*
  - *"Tight schedule — consider leaving earlier"*
  - *"Your planned departure may be too late"*

### 🧠 4. Real Coding Profile Sync (GitHub & LeetCode) & Explainable AI Matching
Provides a transparent, weighted match score (0–100) grounded in authentic student data:
- **Live GitHub Verification:** Directly syncs public repository languages (e.g., Python, C++, TypeScript, Rust) and repository topics via the official GitHub REST API (`api.github.com`).
- **Official LeetCode GraphQL Sync:** Queries the official `leetcode.com/graphql` endpoint for live solved counts (`Easy`, `Medium`, `Hard`) and mastered DSA tag domains (e.g., *Dynamic Programming, Graph, Binary Search, Trees, Arrays*).
- **Zero Mock Fallbacks & Incomplete Profile Alerts:** Empty profiles are **never automatically pre-filled with fake data**. If details or skills are missing, EventRoute actively alerts the student with actionable completion banners, preserving authentic recommendations.
- **Match Engine Breakdown:**
  - Tech stack & skills overlap (30%)
  - Category interests (30%)
  - Participation mode: Offline, Hybrid, Online (15%)
  - Budget preference (15%)
  - Distance from student's base campus (10%)
- **Plain-English Justifications:** Displays clear bulleted rationales explaining why each hackathon matches the active student persona.

### 🛣️ 5. Road Navigation & Schedule Clash Detector
- **Routing Engine:** Real road distances and driving geometry powered by OpenStreetMap's OSRM routing service with instant Haversine fallback.
- **Schedule Clash Detector:** Identifies conflicting dates across saved competitions in the student's journey.
- **One-Click Calendar Export:** Single-click RFC 5545 `.ics` calendar invitation download.

---

## 3. Tech Stack

- **Framework:** Next.js 16.4 (App Router with Turbopack & Cache Components)
- **Language:** TypeScript 5.0 (Strict mode enabled)
- **UI & Styling:** Tailwind CSS 4.0, Lucide React icons, Canvas Confetti
- **Mapping & GIS:** Leaflet 1.9, OpenStreetMap, OSRM road geometry
- **Live Opportunity Stream:** Real-time authoritative Unstop Opportunity API with server-side caching (30-minute rolling TTL)
- **State & Storage:** Reactive `localStorage` adapter with cross-tab custom events

---

## 4. Route Map & Pages

| Route | Page | Description |
|---|---|---|
| `/` | Landing Page | Hero showcase, interactive feasibility preview, feature walkthrough, and live statistics |
| `/events` | Discovery Dashboard | 90/10 ratio feed, search bar, tech tags, mode filters, and AI match scores |
| `/events/[id]` | Event Details | Dynamic details, eligibility, schedule countdown, feasibility widget, and direct registration button |
| `/explore` | Interactive Map Radar | Full-screen interactive Leaflet map that dynamically auto-populates hackathons as you pan |
| `/planner` | Commute Planner | OSRM road route geometry, transit duration, distance metrics, and Google Maps deep-links |
| `/feasibility` | Feasibility Sandbox | Interactive "Can I Make It?" calculator with real-time departure and arrival sliders |
| `/compare` | Comparison Matrix | Side-by-side comparison tray for up to 3 selected competitions |
| `/my-journey` | Student Itinerary | Personal event tracker, schedule clash alerts, and RFC 5545 `.ics` export |
| `/profile` | Student Persona | Active profile customization (home campus, skills, interests, max travel radius) |

---

## 5. Getting Started

### Prerequisites
- Node.js `v18.0.0` or higher (`v20.x` or `v22.x` recommended)
- npm `v9.0.0` or higher

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-username/eventroute.git
cd eventroute

# 2. Install dependencies
npm install

# 3. Configure environment variables (optional)
cp .env.example .env.local
```

### Running the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your web browser.

### Building for Production

```bash
npm run build
npm run start
```

---

## 6. Real-Time Data & Privacy Ethics

- **Zero Dummy Data:** All hackathon records in the directory represent authentic collegiate events hosted by recognized institutions with direct, functional registration portals.
- **Local-First Privacy:** Student profile attributes, saved itineraries, and travel preferences are stored locally in the browser's storage without unauthorized third-party tracking.
- **Commute Disclaimers:** Travel durations and transit buffers are modeled estimations based on standard road conditions and average transit speeds. Students are always advised to account for local weather and metro advisories.

---

## 7. License

Distributed under the MIT License. See `LICENSE` for more information.
