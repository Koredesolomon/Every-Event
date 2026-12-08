"use client";

import { Check, Clock } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/cn";
import "./checkin-demo.css";

/* A stand-in QR for the animation only. The real ticket QR is rendered by <QrTicket>. */
function SampleQr({ id }: { id: string }) {
  return (
    <svg width="104" height="104" viewBox="0 0 29 29" role="img" aria-label="Sample QR code" shapeRendering="crispEdges" className="block">
      <defs>
        <pattern id={id} width="8" height="8" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="2" height="1" />
          <rect x="3" y="0" width="1" height="1" />
          <rect x="5" y="1" width="2" height="1" />
          <rect x="1" y="2" width="1" height="2" />
          <rect x="3" y="3" width="2" height="1" />
          <rect x="6" y="3" width="1" height="2" />
          <rect x="0" y="5" width="1" height="1" />
          <rect x="2" y="5" width="2" height="2" />
          <rect x="5" y="5" width="1" height="1" />
          <rect x="7" y="6" width="1" height="1" />
          <rect x="4" y="7" width="2" height="1" />
        </pattern>
      </defs>
      <rect width="29" height="29" fill="#ffffff" />
      <rect width="29" height="29" fill={`url(#${id})`} />
      <rect x="0" y="0" width="9" height="9" fill="#ffffff" />
      <rect x="20" y="0" width="9" height="9" fill="#ffffff" />
      <rect x="0" y="20" width="9" height="9" fill="#ffffff" />
      <g fill="#0f1f1f">
        <rect x="1" y="1" width="7" height="7" />
        <rect x="21" y="1" width="7" height="7" />
        <rect x="1" y="21" width="7" height="7" />
      </g>
      <g fill="#ffffff">
        <rect x="2" y="2" width="5" height="5" />
        <rect x="22" y="2" width="5" height="5" />
        <rect x="2" y="22" width="5" height="5" />
      </g>
      <g fill="#0f1f1f">
        <rect x="3" y="3" width="3" height="3" />
        <rect x="23" y="3" width="3" height="3" />
        <rect x="3" y="23" width="3" height="3" />
      </g>
    </svg>
  );
}

type Scan = {
  name: string;
  initials: string;
  /** Used in the phone's welcome banner and the mascot's speech bubble. */
  first: string;
  code: string;
  detail: string;
  church: string;
  time: string;
  /** A repeat scan: amber "already checked in" instead of a welcome, and it does not add to the count. */
  again?: boolean;
  tone: string;
  /** Scatter: which side of the phone, top offset (px), nudge (px) and tilt (deg). Desktop only. */
  side: "left" | "right";
  top: number;
  dx: number;
  rot: number;
};

const scans: Scan[] = [
  { name: "Tolu Adeyemi", initials: "TA", first: "Tolu", code: "EE-TKT-7K3M9Q", detail: "Adult · Grace Chapel", church: "Grace Chapel", time: "9:41 AM", tone: "bg-teal-soft text-teal", side: "left", top: 20, dx: -30, rot: -1.5 },
  { name: "Emeka Nwosu", initials: "EN", first: "Emeka", code: "EE-TKT-9H5R1T", detail: "Youth · Hope Assembly", church: "Hope Assembly", time: "9:42 AM", tone: "bg-checked-in-soft text-checked-in", side: "right", top: 70, dx: 20, rot: 1.5 },
  { name: "Ada Okafor", initials: "AO", first: "Ada", code: "EE-TKT-4D8P2X", detail: "at 9:38 AM", church: "Grace Chapel", time: "9:43 AM", again: true, tone: "bg-warning-soft text-warning", side: "left", top: 150, dx: 24, rot: 1 },
  { name: "Chidi Eze", initials: "CE", first: "Chidi", code: "EE-TKT-2B6N8V", detail: "Student · Grace Chapel", church: "Grace Chapel", time: "9:43 AM", tone: "bg-teal-soft text-teal", side: "right", top: 210, dx: -20, rot: -1 },
  { name: "Funke Balogun", initials: "FB", first: "Funke", code: "EE-TKT-5M3Q7Z", detail: "Adult · Zion Parish", church: "Zion Parish", time: "9:44 AM", tone: "bg-checked-in-soft text-checked-in", side: "left", top: 290, dx: -50, rot: -2 },
  { name: "Samuel Bello", initials: "SB", first: "Samuel", code: "EE-TKT-8K1W4C", detail: "Adult · Hope Assembly", church: "Hope Assembly", time: "9:45 AM", tone: "bg-teal-soft text-teal", side: "right", top: 350, dx: 40, rot: 2 },
  { name: "Ngozi Obi", initials: "NO", first: "Ngozi", code: "EE-TKT-6T9H2L", detail: "Youth · Zion Parish", church: "Zion Parish", time: "9:46 AM", tone: "bg-checked-in-soft text-checked-in", side: "left", top: 430, dx: 0, rot: 1.5 },
  { name: "Yusuf Danjuma", initials: "YD", first: "Yusuf", code: "EE-TKT-3R7J5X", detail: "Adult · Grace Chapel", church: "Grace Chapel", time: "9:47 AM", tone: "bg-teal-soft text-teal", side: "right", top: 490, dx: -10, rot: -1.5 },
];

/** People already counted before the demo starts. */
const START_COUNT = 312;
/** One scan takes this long (it matches the 2.4s keyframes). */
const SCAN_MS = 2400;
/** The notification pops up this long after a scan starts, just as its welcome banner appears. */
const NOTICE_AT_MS = 1300;
const FIRST_SCAN_MS = 500;

const brackets = [
  "top-0 left-0 border-t-[3px] border-l-[3px] rounded-tl-lg",
  "top-0 right-0 border-t-[3px] border-r-[3px] rounded-tr-lg",
  "bottom-0 left-0 border-b-[3px] border-l-[3px] rounded-bl-lg",
  "right-0 bottom-0 border-r-[3px] border-b-[3px] rounded-br-lg",
];

function ScanCycle({ scan, index }: { scan: Scan; index: number }) {
  const bracket = scan.again ? "ee-s-brka" : "ee-s-brk";
  return (
    <div className="absolute inset-0">
      <div className="absolute inset-0 flex items-center justify-center pb-24">
        <div className="ee-s-tk relative h-[196px] w-[176px]">
          <div className="absolute inset-[14px] flex flex-col items-center justify-center gap-1.5 rounded-xl bg-white">
            <SampleQr id={`qs${index}`} />
            <span className="text-[11px] leading-[14px] font-semibold tracking-[0.06em] text-[#0f1f1f] tabular-nums">{scan.code}</span>
          </div>
          {brackets.map((pos) => (
            <span key={pos} className={`${bracket} absolute size-[26px] border-solid border-current ${pos}`} />
          ))}
          <span className="ee-s-sl" />
        </div>
      </div>
      <div
        className={cn(
          "ee-s-res absolute right-0 bottom-0 left-0 flex items-center gap-3 px-4 pt-3.5 pb-[18px]",
          scan.again ? "bg-[#eeb155] text-[#0f1f1f]" : "bg-[#1e7b34] text-white",
        )}
      >
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full bg-white", scan.again ? "text-[#6f4a03]" : "text-[#1e7b34]")}>
          {scan.again ? <Clock size={22} strokeWidth={2.5} aria-hidden="true" /> : <Check size={22} strokeWidth={2.5} aria-hidden="true" />}
        </span>
        <div className="min-w-0">
          <div className="font-display text-[18px] leading-[22px] font-semibold whitespace-nowrap">
            {scan.again ? `Already in, ${scan.first}` : `Welcome, ${scan.first}`}
          </div>
          <div className="text-small leading-[18px] font-semibold">{scan.again ? "Already checked in" : "Checked in"}</div>
          <div className="text-label">{scan.detail}</div>
        </div>
      </div>
    </div>
  );
}

/** The mascot holding a phone that scans tickets. `playing` is the scan in progress, or null when idle. */
function PhoneScene({ playing }: { playing: number | null }) {
  const scan = playing === null ? null : scans[playing];
  return (
    <div
      className="relative h-[calc(560px*var(--s))] w-[calc(340px*var(--s))] lg:absolute lg:top-0 lg:left-1/2 lg:-translate-x-1/2"
    >
      <div className="absolute top-0 left-0 h-[560px] w-[340px] origin-top-left [scale:var(--s)]">
        <svg className="animate-float absolute top-0 left-0 overflow-visible" width="340" height="340" viewBox="0 0 340 340">
          <g key={playing ?? "idle"} className={cn("ee-arm", scan && "ee-s-arm")}>
            <line x1="96" y1="196" x2="96" y2="306" stroke="#0f5c5c" strokeWidth="24" strokeLinecap="round" />
            <circle cx="96" cy="314" r="14" fill="#8a5a3c" />
          </g>
          <path d="M70 340V190q0-60 60-72h80q60 12 60 72V340z" fill="#0f5c5c" />
          <path d="M152 118l18 26 18-26z" fill="#f7fafa" />
          <rect x="160" y="92" width="20" height="30" rx="8" fill="#8a5a3c" />
          <circle cx="132" cy="68" r="7" fill="#8a5a3c" />
          <circle cx="208" cy="68" r="7" fill="#8a5a3c" />
          <circle cx="170" cy="64" r="37" fill="#8a5a3c" />
          <path d="M133 62a37 37 0 0 1 74 0q-16-20-37-18-21-2-37 18z" fill="#1b1210" />
          <ellipse className="ee-eye" cx="157" cy="68" rx="3.5" ry="4" fill="#1b1210" />
          <ellipse className="ee-eye" cx="183" cy="68" rx="3.5" ry="4" fill="#1b1210" />
          <path d="M156 82q14 14 28 0" fill="none" stroke="#1b1210" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="196" y="150" width="30" height="20" rx="4" fill="#c7db5a" />
        </svg>

        <div className="absolute top-[124px] left-12 z-[2] box-border h-[436px] w-[244px] rounded-[38px] bg-[#0f1f1f] p-2 shadow-[0_18px_40px_rgba(15,31,31,0.22)]">
          <div className="relative h-full w-full overflow-hidden rounded-[30px] bg-[linear-gradient(165deg,#244848,#0f1f1f)]">
            <div className="absolute top-3 right-4 left-4 z-[2] flex items-center justify-between text-label text-white/85">
              <span>Main gate</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#c7db5a]" />
                Offline ready
              </span>
            </div>
            {scan && playing !== null ? (
              <ScanCycle key={playing} scan={scan} index={playing} />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center pb-24 text-small text-white/60">Ready to scan</div>
            )}
          </div>
        </div>

        <svg className="pointer-events-none absolute top-0 left-0 z-[3]" width="340" height="560" viewBox="0 0 340 560">
          <ellipse cx="294" cy="330" rx="13" ry="30" fill="#8a5a3c" />
          <ellipse cx="282" cy="296" rx="9" ry="17" transform="rotate(-18 282 296)" fill="#8a5a3c" />
        </svg>
        {scan ? (
          <div key={playing} className="ee-bub ee-s-bub">
            {scan.again ? `Hello again, ${scan.first}!` : `Welcome, ${scan.first}!`}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** One arrival, pinned beside the phone. Scattered on desktop, a short stack below the phone on smaller screens. */
function Notice({ scan, index, visible }: { scan: Scan; index: number; visible: boolean }) {
  const style = { "--top": `${scan.top}px`, "--dx": `${scan.dx}px`, "--rot": `${scan.rot}deg` } as CSSProperties;
  return (
    <div
      style={style}
      className={cn(
        "relative w-[85%] [rotate:var(--rot)] lg:[translate:var(--dx)_0] flex-col gap-0 rounded-lg border border-line bg-card p-3 text-left shadow-[0_14px_32px_rgba(15,31,31,0.14)] sm:w-[320px]",
        "lg:absolute lg:top-[calc(var(--top)*var(--s))] lg:w-[260px]",
        scan.side === "left" ? "self-start lg:right-[calc(50%+180px)]" : "self-end lg:left-[calc(50%+180px)]",
        index >= 4 ? "hidden lg:flex" : "flex",
        visible ? "ee-notice" : "invisible",
      )}
    >
      <div className="flex items-center gap-3">
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full text-small font-semibold", scan.tone)}>
          {scan.initials}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate font-semibold text-ink">{scan.name}</span>
            <span className="shrink-0 text-label font-normal text-ink-muted tabular-nums">{scan.time}</span>
          </span>
          <span className="truncate text-small text-ink-muted">
            {scan.again ? "Already checked in" : `Checked in · ${scan.church}`}
          </span>
        </span>
      </div>
    </div>
  );
}

export function CheckInDemo() {
  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  /** How many arrivals are pinned beside the phone. */
  const [shown, setShown] = useState(0);
  /** The scan the phone is playing right now, or null when it is idle. */
  const [playing, setPlaying] = useState<number | null>(null);

  // Scroll trigger: start once a third of the section is on screen, reset once it is almost scrolled away.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.35) {
          setInView(true);
          // No motion: just show every arrival at once.
          if (reduced) setShown(scans.length);
        } else if (entry.intersectionRatio < 0.15) {
          setInView(false);
          setShown(0);
          setPlaying(null);
        }
      },
      { threshold: [0, 0.15, 0.35] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The sequence: one scan after another, each followed by its notification, which then stays.
  useEffect(() => {
    if (!inView || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timers: number[] = [];
    scans.forEach((_, i) => {
      const start = FIRST_SCAN_MS + i * SCAN_MS;
      timers.push(window.setTimeout(() => setPlaying(i), start));
      timers.push(window.setTimeout(() => setShown(i + 1), start + NOTICE_AT_MS));
    });
    timers.push(window.setTimeout(() => setPlaying(null), FIRST_SCAN_MS + scans.length * SCAN_MS));
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [inView]);

  const arrived = START_COUNT + scans.slice(0, shown).filter((s) => !s.again).length;

  return (
    <section ref={sectionRef} aria-labelledby="checkin-heading" className="flex flex-col items-center gap-8 py-2 text-center">
      <div className="flex flex-col items-center gap-3">
        <div className="text-small font-semibold text-teal">Check-in that works offline</div>
        <h2 id="checkin-heading" className="text-h1">
          Everyone gets a warm welcome.
        </h2>
        <p className="text-body text-ink-muted">
          <span className="xl:block">Scan, smile, next person. It keeps working when</span>{" "}
          <span className="xl:block">the signal drops and catches up when it returns.</span>
        </p>
      </div>

      {/* Decorative: the notifications only illustrate the product. --s shrinks the phone on narrow screens. */}
      <div
        aria-hidden="true"
        className="relative flex w-full flex-col items-center [--s:0.8] min-[360px]:[--s:0.9] min-[400px]:[--s:1] lg:block lg:h-[calc(560px*var(--s)+64px)]"
      >
        <PhoneScene playing={playing} />
        <div className="mt-5 flex items-center gap-2 text-body text-ink-muted lg:absolute lg:top-[calc(560px*var(--s)+16px)] lg:left-1/2 lg:mt-0 lg:-translate-x-1/2">
          <span className="size-2.5 animate-pulse-dot rounded-full bg-checked-in" />
          <span className="font-display text-h2 text-ink tabular-nums">{arrived}</span>
          people have arrived
        </div>
        <div className="mt-6 flex w-full flex-col gap-3 lg:contents">
          {scans.map((scan, i) => (
            <Notice key={scan.code} scan={scan} index={i} visible={shown > i} />
          ))}
        </div>
      </div>
    </section>
  );
}
