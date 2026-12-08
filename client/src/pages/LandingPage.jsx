import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  ClipboardList,
  EyeOff,
  FileSearch,
  LockKeyhole,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const STEPS = [
  {
    number: '1',
    title: 'Report your lost or found item',
    description:
      'Share the item category, colour, brand, campus location, and an optional photo. Sensitive details stay private.',
    icon: ClipboardList,
  },
  {
    number: '2',
    title: 'AI finds possible matches',
    description:
      'Our matching pipeline analyzes images and descriptions to surface relevant candidates with clear match reasons.',
    icon: Sparkles,
  },
  {
    number: '3',
    title: 'Verify ownership and recover your item',
    description:
      'Answer tailored verification questions privately, coordinate with campus staff if needed, and confirm handover.',
    icon: ShieldCheck,
  },
];

const FEATURES = [
  {
    title: 'Transparent AI Matching',
    description:
      'Every suggested match explains why items align across category, description, colour, brand, location, and timing.',
    icon: FileSearch,
  },
  {
    title: 'Privacy-First Found Reports',
    description:
      'ID numbers, serials, and hidden markings are never published publicly—they are reserved solely for verification.',
    icon: EyeOff,
  },
  {
    title: 'Guided Ownership Verification',
    description:
      'Multi-question checks and campus staff review ensure belongings are returned only to their rightful owners.',
    icon: LockKeyhole,
  },
  {
    title: 'Instant Recovery Alerts',
    description:
      'Stay updated on potential matches, verification requests, handover scheduling, and recovery confirmations.',
    icon: BellRing,
  },
];

const SAMPLE_MATCH_FACTORS = [
  'Similar category',
  'Similar colour',
  'Similar brand',
  'Nearby location',
  'Compatible dates',
];

export function LandingPage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-20">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-skyaccent-200 bg-skyaccent-50 px-3.5 py-1 text-xs font-semibold text-navy-900">
              <Sparkles className="h-3.5 w-3.5 text-skyaccent-600" aria-hidden="true" />
              Lost something? Let AI find it.
            </div>

            <h1 className="mt-5 text-3xl font-bold tracking-tight text-navy-900 sm:text-5xl sm:leading-tight">
              Lost something on campus? Let&apos;s find it.
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Found ID! connects students who lost belongings with students and campus staff who
              found them. AI-assisted image and description matching ranks likely candidates while
              keeping private identifying details protected until ownership is verified.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                to="/report-lost"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-navy-800"
              >
                Report Lost Item
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/report-found"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-navy-900/20 bg-skyaccent-50 px-6 py-3 text-sm font-semibold text-navy-900 transition-colors hover:bg-skyaccent-100"
              >
                Report Found Item
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Weighted, explainable matching
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Staff-assisted handovers
              </span>
            </div>
          </div>

          {/* Illustrative Match Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Example AI Match Preview
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                  Potential Match
                </span>
              </div>

              <div className="mt-4 space-y-3">
                <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-semibold text-slate-500">Lost Report</p>
                  <p className="mt-1 text-sm font-semibold text-navy-900">
                    Black Samsung Water Bottle
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-skyaccent-600" aria-hidden="true" />
                    Near Central Library
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-semibold text-slate-500">Found Report</p>
                  <p className="mt-1 text-sm font-semibold text-navy-900">
                    Black Samsung Insulated Bottle
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-skyaccent-600" aria-hidden="true" />
                    Central Library Lobby Desk
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-lg border border-slate-200 bg-white p-3.5">
                <p className="text-xs font-semibold text-navy-900">Why AI matched these items</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {SAMPLE_MATCH_FACTORS.map((factor) => (
                    <span
                      key={factor}
                      className="rounded-md bg-skyaccent-50 px-2 py-1 text-xs font-medium text-navy-800"
                    >
                      {factor}
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-xs text-slate-500">
                  Next step: Owner answers verification questions before handover is approved.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
            How It Works
          </h2>
          <p className="mt-2 text-base text-slate-600">
            Three structured steps from reporting an item to verified campus recovery.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <article
                key={step.number}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-skyaccent-100 text-navy-900">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Step {step.number}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-navy-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.description}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
              Built for Campus Trust &amp; Speed
            </h2>
            <p className="mt-2 text-base text-slate-600">
              Designed for students, campus staff, and administrators to collaborate safely.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className="flex gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-6"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-skyaccent-400">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-navy-900">{feature.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {feature.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="border-t border-slate-200 bg-navy-900 text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              Ready to report or browse campus items?
            </h2>
            <p className="mt-1.5 text-sm text-skyaccent-100">
              Create a student account to track reports, receive match alerts, and verify ownership.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/register"
              className="rounded-lg bg-skyaccent-400 px-5 py-2.5 text-sm font-semibold text-navy-950 transition-colors hover:bg-skyaccent-200"
            >
              Create Account
            </Link>
            <Link
              to="/browse"
              className="rounded-lg border border-white/25 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              Browse Reports
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
