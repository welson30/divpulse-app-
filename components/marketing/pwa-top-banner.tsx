"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import Image from "next/image";

type Platform = "ios" | "android" | "desktop" | null;

function detectPlatform(): Platform {
  if (typeof window === "undefined") return null;
  const ua = navigator.userAgent;
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";
  if (/android/i.test(ua)) return "android";
  return "desktop";
}

function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (navigator as any).standalone === true
  );
}

const DISMISSED_KEY = "pp_top_banner_v2_dismissed";

export function PwaTopBanner() {
  const [visible, setVisible] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [platform, setPlatform] = useState<Platform>(null);
  const [showModal, setShowModal] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const bannerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    if (isStandalone()) return;
    if (sessionStorage.getItem(DISMISSED_KEY) === "1") return;
    const p = detectPlatform();
    setPlatform(p);
    setVisible(true);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  // Update CSS var so the fixed site header can push itself down
  useEffect(() => {
    const update = () => {
      const h = bannerRef.current?.offsetHeight ?? 0;
      document.documentElement.style.setProperty("--pwa-banner-h", `${h}px`);
    };
    update();
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("resize", update);
      document.documentElement.style.setProperty("--pwa-banner-h", "0px");
    };
  }, [visible]);

  function dismiss() {
    sessionStorage.setItem(DISMISSED_KEY, "1");
    setVisible(false);
    setShowModal(false);
    document.documentElement.style.setProperty("--pwa-banner-h", "0px");
  }

  async function handleAdd() {
    if (platform === "android" && deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") dismiss();
      setDeferredPrompt(null);
    } else {
      setShowModal(true);
    }
  }

  if (!visible) return null;

  return (
    <>
      {/* ── Top smart-app banner ── */}
      <div
        ref={bannerRef}
        className="flex w-full items-center gap-3 bg-[#c0392b] px-4 py-2.5 text-white"
      >
        {/* App icon */}
        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[12px] border border-white/20 bg-white/10">
          <Image src="/logo.svg" alt="PaidPrime" fill className="object-contain p-1.5" sizes="44px" />
        </div>

        {/* Text */}
        <div className="flex flex-1 flex-col leading-tight">
          <span className="text-[13px] font-bold leading-snug">
            Get the PaidPrime app — free
          </span>
          <span className="text-[11px] text-white/80">
            One tap from your Home Screen. No app store.
          </span>
        </div>

        {/* Add button */}
        <button
          onClick={handleAdd}
          className="shrink-0 rounded-full bg-white px-4 py-1.5 text-[13px] font-bold text-[#c0392b] transition-opacity hover:opacity-90"
        >
          Add
        </button>

        {/* Close */}
        <button
          onClick={dismiss}
          className="shrink-0 opacity-70 hover:opacity-100"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* ── Instructions modal — rendered via portal so z-index is relative to <body> ── */}
      {mounted && showModal && createPortal(
        <div
          className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/60"
          onClick={(e) => { if (e.target === e.currentTarget) setShowModal(false); }}
        >
          <div className="w-full max-w-sm overflow-y-auto rounded-t-2xl bg-white pb-10 shadow-2xl">
            {/* Header */}
            <div className="sticky top-0 flex items-center justify-between border-b border-gray-100 bg-white px-5 py-4">
              <div>
                <p className="text-[16px] font-bold text-gray-900">
                  Add PaidPrime to your Home Screen
                </p>
                <p className="text-[12px] text-gray-500">
                  Free · opens like an app · takes 10 seconds
                </p>
              </div>
              <button onClick={() => setShowModal(false)} className="ml-3 shrink-0 text-gray-400 hover:text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="px-5 pt-5">
              {platform === "ios" ? <IosInstructions onDone={dismiss} /> :
               platform === "android" ? <AndroidInstructions onDone={dismiss} /> :
               <DesktopMessage onDone={() => setShowModal(false)} />}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

/* ── Step component ── */
function Step({ n, text, children }: { n: number; text: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-5">
      <div className="mb-2 flex items-start gap-3">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-900 text-xs font-bold text-white">
          {n}
        </div>
        <p className="pt-0.5 text-[14px] text-gray-800 leading-snug">{text}</p>
      </div>
      {children && (
        <div className="ml-10 overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
          {children}
        </div>
      )}
    </div>
  );
}

/* ── iOS illustration: address bar ── */
function AddressBarIllustration() {
  return (
    <div className="flex items-center gap-2 px-3 py-2.5">
      {/* Circle menu icon circled in red */}
      <div className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[#e74c3c]">
        <svg width="14" height="10" viewBox="0 0 14 10" fill="none">
          <line x1="1" y1="1" x2="13" y2="1" stroke="#444" strokeWidth="1.5" strokeLinecap="round"/>
          <line x1="1" y1="5" x2="13" y2="5" stroke="#444" strokeWidth="1.5" strokeLinecap="round"/>
          <line x1="1" y1="9" x2="13" y2="9" stroke="#444" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
      </div>
      <div className="flex flex-1 items-center rounded-md bg-white px-2 py-1 text-[11px] text-gray-500 shadow-sm border border-gray-200">
        paidprime.com
      </div>
      <div className="h-5 w-5 shrink-0 text-gray-400">
        <svg viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd"/></svg>
      </div>
    </div>
  );
}

/* ── iOS illustration: share menu ── */
function ShareMenuIllustration() {
  return (
    <div className="px-3 py-2.5">
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-[#e74c3c]/30 bg-[#fff5f5] px-3 py-2.5">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#e74c3c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8"/>
            <polyline points="16 6 12 2 8 6"/>
            <line x1="12" y1="2" x2="12" y2="15"/>
          </svg>
          <span className="text-[13px] font-semibold text-[#e74c3c]">Share</span>
        </div>
        <div className="px-3 py-2 text-[13px] text-gray-400">Add to Bookmarks</div>
        <div className="px-3 py-2 text-[13px] text-gray-400">Find on Page</div>
      </div>
    </div>
  );
}

/* ── iOS illustration: add to home screen ── */
function AddToHomeScreenIllustration() {
  return (
    <div className="px-3 py-2.5">
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="px-3 py-2 text-[13px] text-gray-400">Add to Favorites</div>
        <div className="px-3 py-2 text-[13px] text-gray-400">Find on Page</div>
        <div className="flex items-center gap-3 border-t border-[#e74c3c]/30 bg-[#fff5f5] px-3 py-2.5">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#e74c3c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
            <line x1="12" y1="8" x2="12" y2="16"/>
            <line x1="8" y1="12" x2="16" y2="12"/>
          </svg>
          <span className="text-[13px] font-semibold text-[#e74c3c]">Add to Home Screen</span>
        </div>
      </div>
    </div>
  );
}

function IosInstructions({ onDone }: { onDone: () => void }) {
  return (
    <div>
      <Step n={1} text={<>In Safari, tap the <strong>≡ button</strong> in the address bar.</>}>
        <AddressBarIllustration />
      </Step>
      <Step n={2} text={<>Tap <strong>Share</strong> (older iPhones: the Share button is at the bottom).</>}>
        <ShareMenuIllustration />
      </Step>
      <Step n={3} text={<>Scroll down and tap <strong>Add to Home Screen</strong>.</>}>
        <AddToHomeScreenIllustration />
      </Step>
      <p className="mb-4 text-[11px] text-gray-400">
        Notifications only work when opened from the Home Screen icon.
      </p>
      <button
        onClick={onDone}
        className="w-full rounded-xl bg-gray-900 py-3 text-sm font-semibold text-white"
      >
        Got it
      </button>
    </div>
  );
}

function AndroidInstructions({ onDone }: { onDone: () => void }) {
  return (
    <div>
      <Step n={1} text={<>In Chrome, tap the <strong>⋮ menu</strong> (top right corner).</>} />
      <Step n={2} text={<>Tap <strong>Add to Home Screen</strong> or <strong>Install App</strong>.</>} />
      <Step n={3} text={<>Confirm by tapping <strong>Add</strong>. Done!</>} />
      <button
        onClick={onDone}
        className="mt-2 w-full rounded-xl bg-gray-900 py-3 text-sm font-semibold text-white"
      >
        Got it
      </button>
    </div>
  );
}

function DesktopMessage({ onDone }: { onDone: () => void }) {
  return (
    <div className="space-y-4">
      <p className="text-[14px] text-gray-700">
        Open <strong>paidprime.com</strong> on your iPhone or Android phone and tap{" "}
        <strong>Add</strong> in the banner at the top.
      </p>
      <p className="text-[12px] text-gray-500">
        Works on iPhone (Safari) and Android (Chrome). No app store needed.
      </p>
      <button
        onClick={onDone}
        className="w-full rounded-xl bg-gray-900 py-3 text-sm font-semibold text-white"
      >
        Got it
      </button>
    </div>
  );
}
