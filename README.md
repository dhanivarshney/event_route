<div align="center">

# 🧭 EventRoute — Navigate the Opportunity

### **Collegiate Hackathon Discovery, Real-Time Geospatial Radar & Deterministic Commute Planner**

*"Discover authentic collegiate hackathons. Know with certainty if you can make it."*

[![Live App](https://img.shields.io/badge/Live_App-eventroute.webbsite.dpdns.org-10b981?style=for-the-badge&logo=vercel&logoColor=white)](https://eventroute.webbsite.dpdns.org/)
[![Next.js](https://img.shields.io/badge/Next.js-16.4-000000?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3-20232a?style=for-the-badge&logo=react&logoColor=61dafb)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178c6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.0-0f172a?style=for-the-badge&logo=tailwind-css&logoColor=38bdf8)](https://tailwindcss.com/)
[![Leaflet](https://img.shields.io/badge/Leaflet-1.9.4-199900?style=for-the-badge&logo=leaflet&logoColor=white)](https://leafletjs.com/)
[![Capacitor](https://img.shields.io/badge/Android-Capacitor_8-119EFF?style=for-the-badge&logo=capacitor&logoColor=white)](https://capacitorjs.com/)

[Overview](#-1-the-problem--our-solution) · [Screenshots](#-2-product-showcase) · [Architecture](#-3-system-architecture) · [Algorithms & Scoring](#-4-core-algorithms--engines) · [Features](#-5-key-features) · [Routes & APIs](#-6-routes--api-endpoints) · [Project Structure](#-7-project-structure) · [Quick Start](#-8-getting-started)

</div>

---

## 🎯 1. The Problem & Our Solution

College students across India miss out on career-defining hackathons, coding duels, and innovation challenges not from a lack of talent, but from **fragmented discovery** and **unplanned commute logistics**.

| Pain Point | Traditional Aggregators | How **EventRoute** Solves It |
| :--- | :--- | :--- |
| **Expired & Dead Links** | Show past events or generic landing pages | Strict real-time active filtering (`isEventActive`) over live **Unstop API** streams — zero expired listings |
| **Irrelevant Geography** | Bury local campus events under national noise | **90% Local Collegiate + 10% National Flagship** smart distribution centered on your campus |
| **Commute Uncertainty** | Leave students guessing arrival times | **"Can I Make It?" Feasibility Engine** calculates exact departure windows with safety buffers |
| **Opaque Recommendations** | Black-box sorting with no reasoning | **Explainable 0–100 Match Score** synced with live **GitHub** & **LeetCode** profiles |
| **Schedule Conflicts** | Manual tracking across tabs | Built-in **Clash Detector** + one-click **RFC 5545 `.ics`** calendar export |

> **Core User Journey:** `Discover` ➔ `Match` ➔ `Compare` ➔ `Plan Route` ➔ `Attend`

---

## 📸 2. Product Showcase

<table>
  <tr>
    <td align="center" width="33%">
      <strong>Student Sign In &amp; Guest Portal</strong><br/>
      <sub>Clean light UI with Student ID auth &amp; Guest mode</sub>
      <br/><br/>
      <img src="public/screenshots/login.png" alt="EventRoute Login Page" width="100%"/>
    </td>
    <td align="center" width="33%">
      <strong>Discovery Dashboard (<code>/events</code>)</strong><br/>
      <sub>90/10 live feed, match scores &amp; profile alerts</sub>
      <br/><br/>
      <img src="public/screenshots/dashboard.png" alt="EventRoute Dashboard" width="100%"/>
    </td>
    <td align="center" width="33%">
      <strong>Geospatial Map Explorer (<code>/explore</code>)</strong><br/>
      <sub>Mode/Entry/Category pills &amp; location-rich cards</sub>
      <br/><br/>
      <img src="public/screenshots/explore.png" alt="EventRoute Map Explorer" width="100%"/>
    </td>
  </tr>
</table>

---

## 🏗️ 3. System Architecture

EventRoute runs a hybrid **Next.js 16 App Router** architecture with server-side API aggregation, deterministic client-side engines, `localStorage` reactive persistence, and an optional **Capacitor Android** wrapper.

```mermaid
flowchart TB
    subgraph Client["🖥️ Client Layer (Web + Capacitor Android)"]
        UI["Next.js 16 App Router Pages<br/>(/events, /explore, /planner, /feasibility, /my-journey)"]
        Engines["Deterministic Engines<br/>• recommendationEngine.ts<br/>• feasibilityEngine.ts<br/>• clashDetector.ts"]
        Store["Reactive localStorage Adapter<br/>(lib/storage.ts)"]
        MapUI["Interactive Map<br/>(Leaflet 1.9 + OpenStreetMap)"]
    end

    subgraph Server["⚡ Next.js API Layer"]
        LiveAPI["/api/live-events<br/>• Live Fetch + Active Filter<br/>• 90/10 Regional Split<br/>• Solo/Team Classification"]
        SyncAPI["/api/sync-profile<br/>• GitHub REST Adapter<br/>• LeetCode GraphQL Adapter"]
        Geo["Venue Geocoder<br/>(lib/venueGeocoder.ts)"]
    end

    subgraph External["🌐 External Data & GIS Services"]
        Unstop["Unstop Opportunity API"]
        GitHub["GitHub REST API<br/>(api.github.com)"]
        LeetCode["LeetCode GraphQL<br/>(leetcode.com/graphql)"]
        OSRM["OSRM Road Routing<br/>(+ Haversine Fallback)"]
    end

    UI <--> Engines
    UI <--> Store
    UI <--> MapUI
    UI --> LiveAPI
    UI --> SyncAPI
    UI --> OSRM

    LiveAPI --> Unstop
    LiveAPI --> Geo
    SyncAPI --> GitHub
    SyncAPI --> LeetCode
```

---

## ⚙️ 4. Core Algorithms & Engines

### A. Explainable Opportunity Match Engine (`lib/recommendationEngine.ts`)

Every hackathon receives a transparent, normalized **0–100 Match Score** with human-readable bullet justifications (`reasons[]` and `skillMatches[]`):

```mermaid
pie showData
    title Match Score Weighting (100 Points Total)
    "Category Alignment (30 pts)" : 30
    "Skills & GitHub/LeetCode Synergy (30 pts)" : 30
    "Mode Match: Offline / Online / Hybrid (15 pts)" : 15
    "Budget Preference (15 pts)" : 15
    "Distance Feasibility (10 pts)" : 10
```

| Factor | Weight | How It Is Evaluated |
| :--- | :---: | :--- |
| **Category Alignment** | `30%` | Matches event category (`Hackathon`, `Designathon`, `Coding Duel`, etc.) against student preferences |
| **Skills & Coding Profile Synergy** | `30%` | Cross-references required tech tags with verified **GitHub** repo languages/topics & **LeetCode** DSA tags |
| **Participation Mode** | `15%` | Aligns `offline`, `hybrid`, or `online` format with student's preferred attendance mode |
| **Budget Preference** | `15%` | Evaluates entry fee (`₹0` / free vs. paid) against student's `free_only` or flexible budget setting |
| **Distance Feasibility** | `10%` | Scores Haversine / OSRM distance from the student's home campus against max travel radius |

---

### B. "Can I Make It?" Feasibility Engine (`lib/feasibilityEngine.ts`)

A deterministic temporal evaluator that prevents late arrivals and gate disqualifications:

$$\text{Target Arrival} = \text{Event Start Time} - \text{Safety Buffer}$$
$$\text{Recommended Departure} = \text{Target Arrival} - \text{Estimated Travel Duration}$$
$$\text{Remaining Buffer} = \text{Event Start Time} - (\text{Planned Departure} + \text{Estimated Travel Duration})$$

```mermaid
flowchart LR
    Start["Input:<br/>Event Start + Travel Time<br/>+ Safety Buffer (15–90m)"] --> PastCheck{"Event Start < Now?"}
    PastCheck -- Yes --> Past["🔴 event_started<br/>Event Already Underway / Past"]
    PastCheck -- No --> Calc["Compute Remaining Buffer<br/>vs. Safety Buffer"]
    Calc --> Neg{"Remaining < 0m?"}
    Neg -- Yes --> Late["🔴 too_late<br/>Arrival Too Late"]
    Neg -- No --> Risk{"Remaining < 10m?"}
    Risk -- Yes --> Risky["🔴 risky<br/>Extremely Risky"]
    Risk -- No --> TightCheck{"Remaining < Safety Buffer?"}
    TightCheck -- Yes --> Tight["🟡 tight<br/>Tight Schedule"]
    TightCheck -- No --> Feasible["🟢 feasible<br/>Looks Feasible"]
```

---

### C. Live Opportunity & 90/10 Regional Pipeline (`app/api/live-events/route.ts`)

```mermaid
flowchart LR
    Fetch["Fetch Live Opportunities<br/>(Unstop API)"] --> Filter["Active Event Guard<br/>(isEventActive — Drop Past Events)"]
    Filter --> Classify["Classify Entry Type<br/>(Solo / Team / Solo or Team)"]
    Classify --> Geocode["Resolve Campus GPS<br/>(40+ Indian Hubs + Nominatim)"]
    Geocode --> Split["90/10 Smart Distribution<br/>• 90% Nearby Regional Events<br/>• 10% Top National Flagships"]
    Split --> Cache["Client + Server TTL Cache<br/>(lib/liveEventsClient.ts)"]
```

---

## ✨ 5. Key Features

<details open>
<summary><strong>🗺️ Interactive Geospatial Map Radar (<code>/explore</code>)</strong></summary>

- **Map-First Layout:** Full interactive **Leaflet + OpenStreetMap** radar paired with a scrollable sidebar of live hackathon cards.
- **Compact Top Filter Bar:** Filter instantly by **Mode** (`All Modes` · `Offline` · `Online` · `Hybrid`), **Entry Type** (`All` · `Solo` · `Team` · `Solo / Team`), and **Category** (`Hackathon` · `Designathon` · `Coding Duel`).
- **Location-Rich Cards:** Each sidebar card displays venue name, city, mode badge, participation badge (`Solo Only`, `Team`, `Solo or Team`), and Haversine distance from your departure base.
- **Pan-to-Discover:** Dragging the map triggers a `400ms` debounced `dragend` handler that resolves the nearest Indian tech hub and loads local hackathons without camera snap-back.

</details>

<details>
<summary><strong>🧠 Authentic GitHub & LeetCode Profile Sync (<code>/profile</code>)</strong></summary>

- **GitHub REST API (`api.github.com`):** Extracts real programming languages and repository topics from public repositories.
- **LeetCode GraphQL (`leetcode.com/graphql`):** Pulls live solved problem counts (`Easy`, `Medium`, `Hard`) and mastered algorithmic domains.
- **Zero Fake Data:** Empty profiles are never silently filled with mock skills — clear completion alerts guide students to sync or customize their stack.

</details>

<details>
<summary><strong>🛣️ OSRM Road Routing, Clash Detection & Calendar Export</strong></summary>

- **Real Road Geometry (`lib/routeService.ts`):** Queries OpenStreetMap's OSRM routing service for actual driving/transit geometry and travel time, with instant Haversine fallback.
- **Schedule Clash Detector (`lib/clashDetector.ts`):** Scans your saved itinerary in `/my-journey` and flags overlapping competition schedules before you register.
- **RFC 5545 `.ics` Export:** One-click calendar export for any saved event.

</details>

<details>
<summary><strong>📱 Cross-Platform Android Support (Capacitor 8)</strong></summary>

- Configured via `capacitor.config.ts` (`appId: com.eventroute.app`) with native Android project files under `android/`, bringing the live web app to mobile devices.

</details>

---

## 🧭 6. Routes & API Endpoints

### Application Pages

| Route | View | Purpose |
| :--- | :--- | :--- |
| `/` | **Landing Page** | Hero showcase, interactive feasibility preview, and live stats |
| `/events` | **Discovery Dashboard** | 90/10 regional feed, search, mode/category filters, and AI match scores |
| `/events/[id]` | **Event Details** | Eligibility, team size range, countdown, feasibility widget, and registration link |
| `/explore` | **Map Radar** | Interactive Leaflet map with top Mode/Entry/Category pills and location-rich side cards |
| `/planner` | **Commute Planner** | OSRM route geometry, travel duration, distance metrics, and Google Maps deep-links |
| `/feasibility` | **Feasibility Sandbox** | Interactive "Can I Make It?" calculator with departure & buffer controls |
| `/compare` | **Comparison Matrix** | Side-by-side comparison for up to 3 hackathons |
| `/my-journey` | **Student Itinerary** | Saved events tracker, schedule clash alerts, and `.ics` export |
| `/profile` | **Student Persona** | Home campus, skills, interests, travel radius, and GitHub/LeetCode sync |

### Backend API Routes

| Endpoint | Method | Description |
| :--- | :---: | :--- |
| `/api/live-events` | `GET` | Streams active Unstop hackathons with `?city=`, `?scope=all`, or `?id=` filtering, 90/10 split, and geocoding |
| `/api/sync-profile` | `POST` | Fetches verified developer skills & stats from GitHub REST and LeetCode GraphQL APIs |

---

## 📂 7. Project Structure

```text
Event Route/
├── app/
│   ├── api/
│   │   ├── live-events/route.ts      # Live Unstop pipeline, 90/10 split & active filter
│   │   └── sync-profile/route.ts     # GitHub REST + LeetCode GraphQL sync
│   ├── compare/page.tsx              # Side-by-side hackathon comparison
│   ├── events/
│   │   ├── page.tsx                  # Discovery dashboard
│   │   └── [id]/page.tsx             # Dynamic event detail page
│   ├── explore/page.tsx              # Interactive Leaflet map + compact filter bar
│   ├── feasibility/page.tsx          # "Can I Make It?" sandbox
│   ├── my-journey/page.tsx           # Saved itinerary + clash alerts + .ics export
│   ├── planner/page.tsx              # OSRM commute route planner
│   └── profile/page.tsx              # Student persona & coding profile sync
├── components/
│   ├── Map/
│   │   ├── LeafletMap.tsx            # Leaflet map with dragend pan-to-discover
│   │   └── MapWrapper.tsx            # Client-only dynamic map wrapper
│   ├── ComparisonDrawer.tsx          # Multi-event comparison tray
│   ├── EventCard.tsx                 # Discovery card with match & mode badges
│   ├── EventDetailsClient.tsx        # Event detail view & feasibility integration
│   ├── FeasibilityWidget.tsx         # Embedded arrival & buffer evaluator
│   └── MetroTransitCard.tsx          # Metro/transit advisory card
├── lib/
│   ├── clashDetector.ts              # Schedule overlap detection
│   ├── dateUtils.ts                  # Active event filtering & relative countdowns
│   ├── feasibilityEngine.ts          # Deterministic departure & buffer math
│   ├── liveEventsClient.ts           # Client hook & 10-min localStorage cache
│   ├── recommendationEngine.ts       # Weighted 0–100 explainable match engine
│   ├── routeService.ts               # OSRM routing + Haversine fallback
│   ├── storage.ts                    # Reactive localStorage adapter
│   └── venueGeocoder.ts              # 40+ Indian campus coordinates + Nominatim
├── data/                             # Seed fallback events & demo campus locations
├── types/                            # Strict TypeScript domain interfaces
├── tests/                            # Deterministic engine unit tests
├── android/                          # Capacitor 8 Android wrapper project
└── capacitor.config.ts               # Capacitor configuration
```

---

## 🚀 8. Getting Started

### Prerequisites
- **Node.js** `v18.0.0+` (`v20.x` or `v22.x` recommended)
- **npm** `v9.0.0+`

### Installation & Local Development

```bash
# 1. Clone the repository
git clone https://github.com/dhanivarshney/event_route.git
cd event_route

# 2. Install dependencies
npm install

# 3. (Optional) Configure environment variables
cp .env.example .env.local

# 4. Start the development server
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser. No paid API keys are required — EventRoute works out of the box using live public APIs and `localStorage`.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts Next.js 16.4 development server |
| `npm run build` | Builds optimized production bundle with Turbopack & TypeScript checks |
| `npm run start` | Runs the production Next.js server |
| `npm run lint` | Runs ESLint across the codebase |

---

## 🛡️ Data Integrity & Privacy

- **Active Events Only:** Past or expired hackathons are filtered out across all pages and caches via `filterActiveEvents()`.
- **Local-First Privacy:** Student persona, skills, saved events, and preferences stay in the browser's `localStorage` without unauthorized third-party tracking.
- **Commute Advisory:** Transit durations are modeled estimates using OSRM road geometry and standard buffers — always verify live metro/traffic conditions before departure.

---

<div align="center">

**Built for Indian Collegiate Builders** · Distributed under the **MIT License**

</div>
