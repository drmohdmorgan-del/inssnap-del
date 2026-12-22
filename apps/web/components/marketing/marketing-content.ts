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
      "It starts with management, who choose which units may be shown. Anything they leave off the list never reaches a prospect — that call stays with them, not with INSSNAPP.",
  },
  {
    title: "Resident Available NOW",
    detail:
      "When a tour time suits them, the resident flips one switch: Available NOW. Until they do, nobody books a visit to their home.",
  },
  {
    title: "Prospect request",
    detail:
      "A prospect asks to see the unit, and the request travels through INSSNAPP. The resident's phone number and email are never handed over.",
  },
  {
    title: "Resident accepts",
    detail:
      "Yes or no — that is the resident's to say. Silence means the showing does not happen.",
  },
  {
    title: "Broker check (optional)",
    detail:
      "Not every building uses a broker. Where one is required, the broker is assigned first; only then is a time confirmed.",
  },
  {
    title: "Confirmed",
    detail:
      "With everyone in agreement, that time slot is held for the one tour. A second tour cannot land on top of it.",
  },
  {
    title: "Showing",
    detail:
      "Check-in marks the start. From there INSSNAPP tracks the visit until the visitor is out the door.",
  },
  {
    title: "Completed",
    detail:
      "The hold lifts when the tour wraps up, and the next move belongs to the prospect.",
  },
  {
    title: "Apply / Watch / Decline",
    detail:
      "Apply, keep an eye on the unit, or walk away. Whichever they choose, leasing sees it right away.",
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
    headline: "Every building, every unit, on one screen",
    bullets: [
      "Showings as they happen, not after the fact",
      "Keep properties, buildings, and units up to date",
      "Invite residents and see who joined",
      "Check that the PMS feed is connected",
      "How fast residents respond, and how many take part",
    ],
  },
  {
    role: "Control Center / Super Admin",
    platform: "Web",
    headline: "For IEC, the whole platform at once",
    bullets: [
      "All organizations, side by side",
      "A showing followed from first request to final outcome",
      "Whether each integration is actually working",
      "Audit log and security events",
      "Settings and feature switches for the platform",
    ],
  },
  {
    role: "Resident",
    platform: "Mobile",
    headline: "It is your home. You set the times.",
    bullets: [
      "One switch: Available NOW, or not",
      "Your residency and unit, verified once",
      "Requests reach you before anyone else",
      "Say yes or no, then watch the tour as it runs",
      "When it ends, close it out and rate it",
    ],
  },
  {
    role: "Prospect",
    platform: "Mobile",
    headline: "Looking for a place? Start here.",
    bullets: [
      "Only units that can really be shown",
      "One step to ask for a tour",
      "Your request, tracked while you wait",
      "Afterward: apply, watch, or pass",
    ],
  },
  {
    role: "Broker",
    platform: "Mobile",
    headline: "Called in only when the building asks",
    bullets: [
      "Your assignments, gathered in one queue",
      "Take it, or turn it down",
      "Check in, then follow the visit",
      "Close it out and leave a rating",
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
    title: "The showing engine",
    detail:
      "Underneath everything sits the engine. It checks eligibility before a request moves, and it will not let anyone skip a step.",
    bullets: [
      "A held time slot cannot be booked twice.",
      "Tap twice by mistake and you still get one booking, not two.",
      "People can do only what their role allows — nothing more.",
      "Important steps land in an audit log nobody can rewrite",
    ],
  },
  {
    title: "For management, on the web",
    detail:
      "Property teams do their daily work here, from a desk.",
    bullets: [
      "Tours on a dashboard, as they happen",
      "Which properties and units are eligible, and which are not",
      "Who signed up, and who is taking part",
      "Plain reports, and whether the PMS feed is connected",
    ],
  },
  {
    title: "For the resident, on their phone",
    detail:
      "Made for the person who actually lives there.",
    bullets: [
      "The Available NOW switch",
      "Every request in one inbox",
      "One tap to accept, one to decline",
      "Status while it runs, then close-out and a rating",
    ],
  },
  {
    title: "For the prospect, on their phone",
    detail:
      "For whoever hopes to move in next.",
    bullets: [
      "Eligible units, with the details that matter",
      "Ask for a tour without ever seeing how to reach the resident",
      "Follow the request, then the tour itself",
      "End with a decision: apply, watch, or decline",
    ],
  },
  {
    title: "For the broker, when one is involved",
    detail:
      "Some buildings bring a broker in. This is their view.",
    bullets: [
      "Assignments waiting in a single queue",
      "Accept an assignment, or pass on it",
      "Check in as the tour begins",
      "Close out afterward and rate it",
    ],
  },
  {
    title: "Control Center",
    detail:
      "IEC runs the platform from here — the Super Admin side.",
    bullets: [
      "Every organization IEC serves",
      "How showings are moving, and whether the engine is healthy",
      "The state of each integration",
      "Security events, next to the audit log",
    ],
  },
];

export const MOBILE_NOTE =
  "One app, three different views — resident, prospect, broker — on iOS and Android alike.";
