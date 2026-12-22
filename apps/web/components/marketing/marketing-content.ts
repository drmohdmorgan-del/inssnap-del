/**
 * TASK-011 — shared marketing content.
 *
 * Static copy only. Nothing here may read from the database, the store,
 * or any session state — public pages are marketing surfaces with no
 * access to organization data. Copy stays in building/pilot-stage
 * language: no launched-product claims, no revenue or results figures,
 * no customer names or numbers.
 *
 * Sources: INSSNAPP_Latest_Scope_2026.pdf (§1 Product Vision & Operating
 * Model, §3 Abstracted MVP Scope), docs/MASTER_SPEC.md.
 */

export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/#real-estate", label: "Real Estate" },
  { href: "/#auto", label: "Auto" },
  { href: "/#labor", label: "Labor" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/contact", label: "Contact" },
] as const;

export type WorkflowStep = { title: string; detail: string };

/** End-to-end workflow: from management sign-up to lease. */
export const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    title: "Management sends eligible units",
    detail:
      "Management sends the units approved for showing. A unit that is not eligible never appears for a prospect. Management, not INSSNAPP, decides which units qualify.",
  },
  {
    title: "Resident Available NOW",
    detail:
      "The person living in the unit flips a simple switch: Available NOW. Nobody books a tour of their home until the resident confirms that the time works.",
  },
  {
    title: "Prospect request",
    detail:
      "A prospect asks to see a unit. They never get the resident's phone number or email. The request goes through INSSNAPP and remains there.",
  },
  {
    title: "Resident accepts",
    detail:
      "The resident says yes or no. No answer, no showing.",
  },
  {
    title: "Broker check (optional)",
    detail:
      "Some buildings want a broker involved. When they do, the broker is assigned and confirmed before anyone confirms a time.",
  },
  {
    title: "Confirmed",
    detail:
      "Once everyone agrees, the unit is held for that time slot. Two tours cannot be scheduled for the same home at the same time.",
  },
  {
    title: "Showing",
    detail:
      "The tour starts with a check-in. INSSNAPP follows it until the visitor leaves.",
  },
  {
    title: "Completed",
    detail:
      "When the tour ends, the hold is released. Then the prospect decides what to do next.",
  },
  {
    title: "Apply / Watch / Decline",
    detail:
      "Apply, keep watching the unit, or pass. The prospect picks one, and leasing sees the answer immediately.",
  },
];

export type RoleCard = {
  role: string;
  platform: string;
  headline: string;
  bullets: string[];
};

export const ROLE_CARDS: RoleCard[] = [
  {
    role: "Management",
    platform: "Web",
    headline: "See every building and unit in one place",
    bullets: [
      "Watch showings as they happen",
      "Keep properties, buildings, and units up to date",
      "Invite residents and see who joined",
      "Check that the PMS feed is connected",
      "Reports on requests, response times, and participation",
    ],
  },
  {
    role: "Control Center / Super Admin",
    platform: "Web",
    headline: "The view across the whole platform",
    bullets: [
      "Every organization at a glance",
      "Follow each showing from request to outcome",
      "See whether each integration is healthy",
      "Audit log and security events",
      "System settings and feature switches",
    ],
  },
  {
    role: "Resident",
    platform: "Mobile",
    headline: "It is your home. You set the times.",
    bullets: [
      "One switch: Available NOW, or not",
      "Your resident and unit status, verified",
      "Showing requests come to you first",
      "Accept or decline, then follow the tour live",
      "Close out the tour and rate how it went",
    ],
  },
  {
    role: "Prospect",
    platform: "Mobile",
    headline: "Looking for a place? Start here.",
    bullets: [
      "Browse units that can actually be shown",
      "Ask for a tour in one step",
      "See where your request stands, live",
      "After the tour: apply, watch, or pass",
    ],
  },
  {
    role: "Broker",
    platform: "Mobile",
    headline: "Brought in when the building wants a broker",
    bullets: [
      "Your assigned showings, in one queue",
      "Take an assignment or turn it down",
      "Check in and follow the tour live",
      "Complete and rate after the tour",
    ],
  },
];

export type ServiceCard = {
  title: string;
  detail: string;
  bullets: string[];
};

export const SERVICE_CARDS: ServiceCard[] = [
  {
    title: "Showing-engine coordination",
    detail:
      "This service keeps the showing process controlled and transparent. Eligibility is checked before a request goes anywhere, and no step can be skipped.",
    bullets: [
      "A unit is held during its time slot, so it cannot be double-booked.",
      "Safe to retry. Tapping twice does not create two bookings.",
      "Each role may perform only the actions its permissions allow.",
      "Every important step is written to an audit log that cannot be edited",
    ],
  },
  {
    title: "Management web portal",
    detail:
      "Where property teams run the day-to-day, on a desktop.",
    bullets: [
      "A dashboard that shows tours as they happen",
      "Properties, units, and who is eligible",
      "Resident sign-ups and participation",
      "Simple reports, plus PMS connection status",
    ],
  },
  {
    title: "Resident mobile experience",
    detail:
      "Built for the person who lives there. One screen handles the task.",
    bullets: [
      "The Available NOW switch",
      "Requests land in one inbox",
      "Accept or decline with one tap",
      "Live status, close-out, and rating",
    ],
  },
  {
    title: "Prospect mobile experience",
    detail:
      "For the person hoping to move in. It also works on one screen.",
    bullets: [
      "Find eligible units and read the details",
      "Request a tour without ever seeing the resident's contact details",
      "Follow your request and your tour, live",
      "Finish with apply, watch, or decline",
    ],
  },
  {
    title: "Broker mobile experience",
    detail:
      "For brokers, when a building brings one in.",
    bullets: [
      "Assigned showings in one queue",
      "Accept or decline each assignment",
      "Check in when the tour starts",
      "Close out and rate the tour",
    ],
  },
  {
    title: "Control Center",
    detail:
      "The Super Admin side. This is where IEC runs the platform itself.",
    bullets: [
      "Every organization at a glance",
      "Showing workflow and engine health",
      "Integration status",
      "Audit log and security events",
    ],
  },
];

export const MOBILE_NOTE =
  "Residents, prospects, and brokers each get their own view in the same app. It runs on iOS and Android, and each job fits on one screen.";
