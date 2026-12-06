import { Link } from "react-router-dom";
import {
  ArrowRight,
  Trophy,
  Users,
  Swords,
  ShieldCheck,
  Menu,
  X,
  Zap,
  MessageCircle,
  Play,
  Sparkles,
  Globe,
  Lock,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import GamesCarousel from "../components/landing/GamesCarousel";
import { lazy, Suspense } from "react";

const DemoModal = lazy(() => import("../components/landing/DemoModal"));
import MusicSettings from "../components/MusicSettings";

const navLinks = [
  { href: "#home", label: "Home" },
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#community", label: "Community" },
];

const strengths = [
  {
    icon: ShieldCheck,
    title: "Confirmed results",
    text: "Both players confirm every match before it counts.",
    tone: "text-emerald-300 bg-emerald-400/10 border-emerald-400/20",
  },
  {
    icon: Lock,
    title: "Challenge-first messaging",
    text: "Private conversations open once a challenge is accepted.",
    tone: "text-cyan-300 bg-cyan-400/10 border-cyan-400/20",
  },
  {
    icon: Globe,
    title: "Campus-wide discovery",
    text: "Find gamers across universities and tertiary institutions.",
    tone: "text-blue-300 bg-blue-400/10 border-blue-400/20",
  },
  {
    icon: Trophy,
    title: "Live leaderboards",
    text: "Your ranking moves with every confirmed result.",
    tone: "text-amber-300 bg-amber-400/10 border-amber-400/20",
  },
];

const features = [
  {
    icon: Users,
    title: "Discover Players",
    description:
      "Find gamers from different institutions who play the games you love.",
    color: "text-violet-400",
    accentBar: "bg-violet-400",
    background: "bg-violet-500/10",
    border: "hover:border-violet-400/40",
    glow: "group-hover:shadow-violet-500/15",
  },
  {
    icon: Swords,
    title: "Challenge Opponents",
    description:
      "Send challenges, accept matches and put your skills to the test.",
    color: "text-blue-400",
    accentBar: "bg-blue-400",
    background: "bg-blue-500/10",
    border: "hover:border-blue-400/40",
    glow: "group-hover:shadow-blue-500/15",
  },
  {
    icon: MessageCircle,
    title: "Private Messaging",
    description:
      "Connect through private in-app conversations once your challenge is accepted.",
    color: "text-cyan-400",
    accentBar: "bg-cyan-400",
    background: "bg-cyan-500/10",
    border: "hover:border-cyan-400/40",
    glow: "group-hover:shadow-cyan-400/15",
  },
  {
    icon: ShieldCheck,
    title: "Verified Results",
    description:
      "Confirm match results with your opponent and build trusted records.",
    color: "text-emerald-400",
    accentBar: "bg-emerald-400",
    background: "bg-emerald-500/10",
    border: "hover:border-emerald-400/40",
    glow: "group-hover:shadow-emerald-400/15",
  },
  {
    icon: Trophy,
    title: "Climb Leaderboards",
    description:
      "See where you stand as confirmed match results build your competitive record.",
    color: "text-amber-400",
    accentBar: "bg-amber-400",
    background: "bg-amber-500/10",
    border: "hover:border-amber-400/40",
    glow: "group-hover:shadow-amber-400/15",
  },
];

const journey = [
  {
    number: "01",
    title: "Create your profile",
    description:
      "Join the community and select your institution, department, level and favourite games.",
  },
  {
    number: "02",
    title: "Discover gamers",
    description:
      "Find players across institutions who share your gaming interests.",
  },
  {
    number: "03",
    title: "Challenge and connect",
    description:
      "Send challenges, compete and unlock private messaging when your challenge is accepted.",
  },
  {
    number: "04",
    title: "Confirm your results",
    description:
      "Verify match outcomes and build a competitive record that contributes to your ranking.",
  },
];

const stages = [
  {
    number: "01",
    title: "DISCOVER",
    description: "Find your next opponent.",
    color: "text-violet-300",
    glow: "bg-violet-400",
    line: "bg-violet-400/70",
  },
  {
    number: "02",
    title: "CHALLENGE",
    description: "Put your skills to the test.",
    color: "text-blue-300",
    glow: "bg-blue-400",
    line: "bg-blue-400/70",
  },
  {
    number: "03",
    title: "RISE",
    description: "Build your competitive record.",
    color: "text-cyan-300",
    glow: "bg-cyan-400",
    line: "bg-cyan-400/70",
  },
];

/* Reveals an element when it scrolls into view. Shows immediately when
   reduced motion is requested or IntersectionObserver is unavailable. */
function useReveal() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    const reduce =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    if (reduce || !("IntersectionObserver" in window)) {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
}

function Reveal({ children, delay = 0, className = "" }) {
  const { ref, visible } = useReveal();

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${
        visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}

function SectionGlow({ className }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute rounded-full blur-[120px] ${className}`}
    />
  );
}

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);

  // Escape closes the mobile menu.
  useEffect(() => {
    if (!menuOpen) return undefined;

    function handleKeyDown(event) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  return (
    <main className="site-atmosphere min-h-screen overflow-x-clip">
      {demoOpen && (
        <Suspense fallback={null}>
          <DemoModal isOpen={demoOpen} onClose={() => setDemoOpen(false)} />
        </Suspense>
      )}

      {/* Navigation */}
      <header className="sticky top-0 z-50 border-b border-white/5 bg-[#080817]/60 backdrop-blur-xl">
        <nav
          aria-label="Main"
          className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 lg:px-8"
        >
          <Link to="/" className="flex shrink-0 items-center">
            <img
              src="/images/cgh-logo-full.png"
              alt="Campus Gamers Hub"
              className="h-11 w-auto max-w-[240px] object-contain"
            />
          </Link>

          <div className="hidden items-center gap-8 text-sm text-slate-300 md:flex">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="transition hover:text-white"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <MusicSettings />

            <Link
              to="/login"
              className="rounded-lg px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/5"
            >
              Login
            </Link>

            <Link
              to="/register"
              className="flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold shadow-lg shadow-violet-600/20 transition hover:bg-violet-500"
            >
              Get Started <ArrowRight size={16} />
            </Link>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <MusicSettings />

            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="rounded-lg border border-white/10 p-2"
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </nav>

        {menuOpen && (
          <div
            id="mobile-menu"
            className="absolute left-0 right-0 top-full border-b border-white/10 bg-[#101a30] p-5 shadow-2xl md:hidden"
          >
            <div className="flex flex-col gap-5 text-sm text-slate-300">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                >
                  {link.label}
                </a>
              ))}

              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="border-t border-white/10 pt-4"
              >
                Login
              </Link>

              <Link
                to="/register"
                onClick={() => setMenuOpen(false)}
                className="rounded-lg bg-violet-600 px-5 py-3 text-center font-semibold text-white"
              >
                Get Started
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero: approved, unchanged */}
      <section
        id="home"
        className="hero-section relative isolate overflow-hidden"
      >
        {/* Ambient lighting */}
        <div className="pointer-events-none absolute -left-40 top-10 h-96 w-96 rounded-full bg-violet-600/20 blur-[120px]" />
        <div className="pointer-events-none absolute right-0 top-0 h-[600px] w-[600px] rounded-full bg-blue-600/15 blur-[150px]" />

        {/* Background artwork */}
        <div className="hero-artwork pointer-events-none absolute inset-y-0 right-0 z-0 w-full lg:w-[72%]">
          <img
            src="/images/campus-gamers-hero.jpg"
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover object-center"
          />
        </div>

        {/* Hero content */}
        <div className="relative z-10 mx-auto grid max-w-7xl items-center px-5 py-24 lg:min-h-[680px] lg:grid-cols-2 lg:px-8 lg:py-28">
          <div className="max-w-2xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-500/10 px-4 py-2 text-xs font-medium text-violet-300 backdrop-blur-md">
              <Zap size={14} />
              THE GAMING COMMUNITY FOR STUDENTS
            </div>

            <h1 className="hero-headline-motion text-5xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl lg:text-7xl">
              <span className="hero-line-loop hero-line-delay-1 block">
                Find Your <span className="text-violet-400">Squad.</span>
              </span>

              <span className="hero-line-loop hero-line-delay-2 block">
                Play. <span className="text-violet-400">Compete.</span>
              </span>

              <span className="hero-line-loop hero-line-delay-3 block bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">
                Connect.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
              Your campus gaming experience starts here. Discover gamers across
              universities and tertiary institutions in Nigeria, challenge
              opponents and build your competitive reputation.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                to="/register"
                className="flex w-full items-center justify-center gap-3 rounded-xl bg-violet-600 px-7 py-4 font-semibold shadow-xl shadow-violet-600/30 transition hover:-translate-y-1 hover:bg-violet-500 sm:w-auto"
              >
                Join the Community <ArrowRight size={19} />
              </Link>

              <Link
                to="/login"
                className="flex w-full items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] px-7 py-4 font-semibold backdrop-blur-md transition hover:border-violet-400/50 hover:bg-white/[0.08] sm:w-auto"
              >
                Already a member? Login
              </Link>

              <button
                type="button"
                onClick={() => setDemoOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-7 py-4 font-semibold backdrop-blur-md transition hover:border-violet-400/50 hover:bg-white/[0.08] sm:w-auto"
              >
                <Play size={19} fill="currentColor" />
                Watch Demo
              </button>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 text-sm text-slate-300">
              <span className="flex items-center gap-2">
                <ShieldCheck size={17} className="text-emerald-400" />
                Verified match results
              </span>

              <span className="flex items-center gap-2">
                <Users size={17} className="text-blue-400" />
                Multiple institutions
              </span>
            </div>
          </div>
        </div>
      </section>

      <GamesCarousel />

      {/* Platform strengths */}
      <section className="relative overflow-hidden px-5 py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {strengths.map((item, index) => {
              const Icon = item.icon;

              return (
                <Reveal key={item.title} delay={index * 90}>
                  <div className="group flex h-full items-start gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:border-white/15 hover:bg-white/[0.04]">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${item.tone}`}
                    >
                      <Icon size={20} aria-hidden="true" />
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white">
                        {item.title}
                      </p>
                      <p className="mt-1.5 text-xs leading-6 text-slate-400">
                        {item.text}
                      </p>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="relative scroll-mt-24 overflow-hidden border-t border-white/5 py-24"
      >
        <SectionGlow className="-left-40 top-20 h-96 w-96 bg-violet-600/10" />
        <SectionGlow className="-right-40 bottom-10 h-96 w-96 bg-blue-600/10" />

        <div className="relative mx-auto max-w-7xl px-5 lg:px-8">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-violet-400">
                Built for the community
              </p>

              <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
                Everything starts with a connection.
              </h2>

              <p className="mt-5 leading-7 text-slate-400">
                Find players, compete fairly and make your gaming achievements
                count.
              </p>
            </div>
          </Reveal>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              const featured = index === 0;

              return (
                <Reveal
                  key={feature.title}
                  delay={index * 80}
                  className={featured ? "lg:col-span-2" : ""}
                >
                  <div
                    className={`group relative h-full overflow-hidden rounded-2xl border border-white/[0.07] bg-[#101a30] transition-all duration-300 hover:-translate-y-2 hover:shadow-xl ${feature.border} ${feature.glow} ${
                      featured ? "p-8 sm:p-10" : "p-7"
                    }`}
                  >
                    {featured && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-violet-500/15 blur-[80px]"
                      />
                    )}

                    <div
                      className={`relative flex items-center justify-center rounded-xl ${feature.background} transition-transform duration-300 group-hover:scale-110 ${
                        featured ? "h-16 w-16" : "h-14 w-14"
                      }`}
                    >
                      <Icon
                        size={featured ? 30 : 27}
                        className={feature.color}
                        aria-hidden="true"
                      />
                    </div>

                    <h3
                      className={`relative mt-7 font-bold tracking-tight text-white ${
                        featured ? "text-2xl" : "text-lg"
                      }`}
                    >
                      {feature.title}
                    </h3>

                    <p
                      className={`relative mt-3 leading-7 text-slate-400 ${
                        featured ? "max-w-md text-base" : "text-sm"
                      }`}
                    >
                      {feature.description}
                    </p>

                    <div
                      className={`absolute bottom-0 left-0 h-[2px] w-0 transition-all duration-500 group-hover:w-full ${feature.accentBar}`}
                    />
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works: connected timeline */}
      <section
        id="how-it-works"
        className="relative scroll-mt-24 overflow-hidden py-24"
      >
        <SectionGlow className="left-1/2 top-1/3 h-80 w-80 -translate-x-1/2 bg-cyan-500/[0.06]" />

        <div className="relative mx-auto max-w-7xl px-5 lg:px-8">
          <Reveal>
            <div className="text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-violet-400">
                Getting started
              </p>

              <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
                Your journey starts here.
              </h2>
            </div>
          </Reveal>

          <div className="relative mt-16 grid gap-12 md:grid-cols-4 md:gap-6">
            {/* Connecting line behind the nodes (desktop) */}
            <div
              aria-hidden="true"
              className="absolute left-[12.5%] right-[12.5%] top-7 hidden h-px bg-gradient-to-r from-violet-500/0 via-violet-400/50 to-cyan-400/0 md:block"
            />

            {journey.map((step, index) => (
              <Reveal key={step.number} delay={index * 120}>
                <div className="relative text-center md:text-left">
                  <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-400/25 bg-[#0c1428] shadow-lg shadow-violet-900/20 md:mx-0">
                    <span className="text-sm font-black text-violet-300">
                      {step.number}
                    </span>
                  </div>

                  <h3 className="mt-6 text-lg font-bold text-white">
                    {step.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-slate-400">
                    {step.description}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Community CTA: progression panel, approved direction */}
      <section
        id="community"
        className="relative scroll-mt-24 px-5 pb-24 lg:px-8"
      >
        <Reveal>
          <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl border border-violet-400/20 bg-[#090D1B]">
            <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-violet-600/20 blur-[120px]" />
            <div className="pointer-events-none absolute -bottom-40 right-0 h-96 w-96 rounded-full bg-blue-600/20 blur-[120px]" />

            <div className="relative grid items-center gap-12 px-7 py-14 sm:px-12 lg:grid-cols-[1.2fr_0.8fr] lg:px-16 lg:py-20">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-500/10 px-4 py-2 text-xs font-semibold tracking-wider text-violet-300">
                  <Zap size={14} />
                  THE NEXT MATCH STARTS WITH YOU
                </div>

                <h2 className="mt-7 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
                  This is where your game gets{" "}
                  <span className="bg-gradient-to-r from-violet-400 via-blue-400 to-cyan-400 bg-clip-text text-transparent">
                    bigger.
                  </span>
                </h2>

                <p className="mt-6 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
                  Meet your next opponent. Build your reputation. Compete with
                  gamers across Nigerian campuses and become part of something
                  bigger.
                </p>

                <div className="mt-9 flex flex-wrap items-center gap-4">
                  <Link
                    to="/register"
                    className="group inline-flex items-center gap-3 rounded-xl bg-violet-600 px-7 py-4 font-bold text-white shadow-xl shadow-violet-600/20 transition duration-300 hover:-translate-y-1 hover:bg-violet-500"
                  >
                    Enter the Community
                    <ArrowRight
                      size={19}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </Link>

                  <span className="text-sm text-slate-400">
                    Your next chapter starts here.
                  </span>
                </div>
              </div>

              <div className="relative mx-auto w-full max-w-sm">
                <div className="pointer-events-none absolute -inset-8 rounded-full bg-violet-600/10 blur-[80px]" />

                <div className="relative overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0B1020]/95 p-7 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-8">
                  <div className="pointer-events-none absolute -right-5 top-12 select-none text-[170px] font-black leading-none tracking-tighter text-white/[0.025]">
                    01
                  </div>

                  <div className="relative flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.22em] text-violet-300">
                        Your next chapter
                      </p>
                      <p className="mt-2 text-[10px] font-medium tracking-[0.16em] text-slate-500">
                        FROM DISCOVERY TO COMPETITION
                      </p>
                    </div>

                    <span className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-[10px] font-semibold tracking-widest text-slate-400">
                      CGH / 001
                    </span>
                  </div>

                  <div className="relative my-9 border-b border-white/[0.07] pb-7">
                    <h3 className="text-4xl font-black tracking-tight text-white sm:text-5xl">
                      01 <span className="text-slate-700">—</span> 03
                    </h3>
                    <p className="mt-2 text-[10px] font-medium uppercase tracking-[0.18em] text-slate-500">
                      The competitive journey
                    </p>
                  </div>

                  <div className="relative space-y-8">
                    {stages.map((stage, index) => (
                      <div key={stage.number} className="relative flex gap-5">
                        <div className="relative flex flex-col items-center">
                          <div
                            className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-xs font-bold ${stage.color}`}
                          >
                            {stage.number}
                          </div>

                          {index !== stages.length - 1 && (
                            <div className="absolute top-10 h-[68px] w-px bg-gradient-to-b from-white/20 to-white/[0.03]" />
                          )}
                        </div>

                        <div className="flex-1 pb-1">
                          <div className="flex items-center justify-between">
                            <h4 className="text-sm font-bold tracking-[0.16em] text-white">
                              {stage.title}
                            </h4>

                            <div
                              className={`h-1.5 w-1.5 rounded-full ${stage.glow} shadow-[0_0_10px_currentColor]`}
                            />
                          </div>

                          <p className="mt-2 text-xs leading-6 text-slate-400">
                            {stage.description}
                          </p>

                          <div className="mt-3 h-px w-full bg-white/[0.06]">
                            <div className={`h-px w-1/3 ${stage.line}`} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-9 flex items-center justify-between border-t border-white/[0.07] pt-5">
                    <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">
                      Your journey starts here
                    </span>

                    <ArrowRight size={17} className="text-violet-300" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Footer */}
      <footer className="relative border-t border-white/5 bg-[#070b17] px-5 py-14 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <img
              src="/images/cgh-logo-full.png"
              alt="Campus Gamers Hub"
              className="h-11 w-auto max-w-[240px] object-contain"
            />

            <p className="mt-5 max-w-sm text-sm leading-7 text-slate-400">
              Built for Nigerian campus gamers. Find your squad, play, compete
              and connect.
            </p>

            <div className="mt-6 flex items-center gap-2 text-xs text-slate-500">
              <Sparkles
                size={14}
                className="text-violet-400"
                aria-hidden="true"
              />
              Find your squad. Play. Compete. Connect.
            </div>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-6 text-sm">
            <div className="flex flex-col gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
                Explore
              </p>
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="text-slate-400 transition hover:text-white"
                >
                  {link.label}
                </a>
              ))}
            </div>

            <div className="flex flex-col gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
                Account
              </p>
              <Link
                to="/login"
                className="text-slate-400 transition hover:text-white"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="text-slate-400 transition hover:text-white"
              >
                Register
              </Link>
              <button
                type="button"
                onClick={() => setDemoOpen(true)}
                className="text-left text-slate-400 transition hover:text-white"
              >
                Watch the demo
              </button>
            </div>
          </nav>
        </div>

        <div className="mx-auto mt-12 flex max-w-7xl flex-col gap-2 border-t border-white/5 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Campus Gamers Hub. All rights reserved.
          </p>
          <p>Sample demo content is illustrative only.</p>
        </div>
      </footer>
    </main>
  );
}
