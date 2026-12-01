"use client";

import { useState, useEffect } from "react";
import { X, Smartphone, Share, PlusSquare } from "lucide-react";
import { cn } from "@/lib/utils";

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

const DISMISSED_KEY = "pp_install_banner_dismissed";

export function InstallAppBanner() {
  const [platform, setPlatform] = useState<Platform>(null);
  const [dismissed, setDismissed] = useState(true); // start hidden; hydrate below
  const [showModal, setShowModal] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const p = detectPlatform();
    setPlatform(p);

    // Don't show if already installed
    if (isStandalone()) return;

    // Don't show on desktop (no PWA install flow shown here)
    if (p === "desktop") return;

    // Don't show if dismissed in this session
    const wasDismissed = sessionStorage.getItem(DISMISSED_KEY) === "1";
    if (wasDismissed) return;

    setDismissed(false);

    // Capture Android native install prompt
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  function dismiss() {
    sessionStorage.setItem(DISMISSED_KEY, "1");
    setDismissed(true);
    setShowModal(false);
  }

  async function handleGetApp() {
    if (platform === "android" && deferredPrompt) {
      // Native Android install
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") dismiss();
      setDeferredPrompt(null);
    } else {
      // iOS or Android without native prompt → show instructions
      setShowModal(true);
    }
  }

  if (dismissed) return null;

  return (
    <>
      {/* Sticky banner */}
      <div className="flex items-center gap-3 bg-[#4c82f7] px-4 py-2.5 text-white lg:hidden">
        <Smartphone className="h-4 w-4 shrink-0" />
        <p className="flex-1 text-sm font-medium leading-tight">
          Adicione o PaidPrime na sua tela inicial — abre como app
        </p>
        <button
          onClick={handleGetApp}
          className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#4c82f7]"
        >
          Instalar
        </button>
        <button onClick={dismiss} className="shrink-0 opacity-80 hover:opacity-100">
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Instructions modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 lg:items-center"
          onClick={(e) => { if (e.target === e.currentTarget) setShowModal(false); }}
        >
          <div className="w-full max-w-sm rounded-t-2xl bg-[#161a1f] p-6 pb-10 shadow-2xl lg:rounded-2xl">
            {/* Header */}
            <div className="mb-5 flex items-start gap-3">
              {/* App icon */}
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#4c82f7]">
                <Smartphone className="h-7 w-7 text-white" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-white">
                  📲 Adicione o PaidPrime — grátis
                </p>
                <p className="mt-0.5 text-xs text-[#8a9099]">
                  Abre como app + recebe alertas de dividendos
                </p>
              </div>
              <button onClick={() => setShowModal(false)} className="text-[#8a9099] hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Steps */}
            {platform === "ios" ? (
              <IosSteps onDone={dismiss} />
            ) : (
              <AndroidSteps onDone={dismiss} />
            )}
          </div>
        </div>
      )}
    </>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#4c82f7] text-xs font-bold text-white">
        {n}
      </div>
      <p className="pt-0.5 text-sm text-[#c8cdd4] leading-snug">{children}</p>
    </div>
  );
}

function IosSteps({ onDone }: { onDone: () => void }) {
  return (
    <div className="space-y-4">
      <Step n={1}>
        No Safari, toque no ícone <Share className="inline h-4 w-4 align-text-bottom" />{" "}
        <strong className="text-white">Compartilhar</strong> (barra inferior ou endereço).
      </Step>
      <Step n={2}>
        Role para baixo e toque em{" "}
        <strong className="text-white">
          <PlusSquare className="inline h-4 w-4 align-text-bottom" /> Adicionar à Tela de Início
        </strong>
        .
      </Step>
      <Step n={3}>
        Mantenha <strong className="text-white">Abrir como Web App</strong> ativado e toque em{" "}
        <strong className="text-white">Adicionar</strong>.
      </Step>
      <Step n={4}>
        Abra o <strong className="text-white">PaidPrime</strong> pelo ícone na tela inicial. Pronto!
      </Step>
      <p className="text-[10px] text-[#8a9099]">
        Os alertas só funcionam quando aberto pelo ícone na tela inicial.
      </p>
      <button
        onClick={onDone}
        className="mt-2 w-full rounded-xl bg-[#4c82f7] py-3 text-sm font-semibold text-white"
      >
        Entendi, fechar
      </button>
    </div>
  );
}

function AndroidSteps({ onDone }: { onDone: () => void }) {
  return (
    <div className="space-y-4">
      <Step n={1}>
        No Chrome, toque no menu{" "}
        <strong className="text-white">⋮</strong> (3 pontos, canto superior direito).
      </Step>
      <Step n={2}>
        Toque em <strong className="text-white">Adicionar à tela inicial</strong> (ou{" "}
        <strong className="text-white">Instalar app</strong>).
      </Step>
      <Step n={3}>
        Confirme tocando em <strong className="text-white">Adicionar</strong>. O Chrome instala em um passo.
      </Step>
      <Step n={4}>
        Abra o <strong className="text-white">PaidPrime</strong> pelo ícone na tela inicial. Pronto!
      </Step>
      <button
        onClick={onDone}
        className="mt-2 w-full rounded-xl bg-[#4c82f7] py-3 text-sm font-semibold text-white"
      >
        Entendi, fechar
      </button>
    </div>
  );
}

// ─── Topbar button (visible on all screen sizes when not installed) ─────────
export function GetAppButton() {
  const [hidden, setHidden] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [platform, setPlatform] = useState<Platform>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    if (isStandalone()) return;
    const p = detectPlatform();
    setPlatform(p);
    setHidden(false);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  async function handleClick() {
    if (platform === "android" && deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") setHidden(true);
      setDeferredPrompt(null);
    } else {
      setShowModal(true);
    }
  }

  if (hidden) return null;

  return (
    <>
      <button
        onClick={handleClick}
        className={cn(
          "flex items-center gap-1.5 rounded-full border border-[#4c82f7]/40 bg-[#4c82f7]/10 px-3 py-1.5 text-xs font-semibold text-[#4c82f7] transition-colors hover:bg-[#4c82f7]/20"
        )}
      >
        <Smartphone className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Get the app</span>
      </button>

      {showModal && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 lg:items-center"
          onClick={(e) => { if (e.target === e.currentTarget) setShowModal(false); }}
        >
          <div className="w-full max-w-sm rounded-t-2xl bg-[#161a1f] p-6 pb-10 shadow-2xl lg:rounded-2xl">
            <div className="mb-5 flex items-start gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#4c82f7]">
                <Smartphone className="h-7 w-7 text-white" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-white">📲 Adicione o PaidPrime — grátis</p>
                <p className="mt-0.5 text-xs text-[#8a9099]">Abre como app + recebe alertas de dividendos</p>
              </div>
              <button onClick={() => setShowModal(false)} className="text-[#8a9099] hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            {platform === "ios" ? (
              <IosSteps onDone={() => { setShowModal(false); setHidden(true); }} />
            ) : platform === "android" ? (
              <AndroidSteps onDone={() => { setShowModal(false); setHidden(true); }} />
            ) : (
              <DesktopSteps onDone={() => setShowModal(false)} />
            )}
          </div>
        </div>
      )}
    </>
  );
}

function DesktopSteps({ onDone }: { onDone: () => void }) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-[#c8cdd4]">
        Abra <strong className="text-white">paidprime.com</strong> no celular e toque em{" "}
        <strong className="text-white">Get the app</strong> para instalar.
      </p>
      <p className="text-xs text-[#8a9099]">
        Funciona no iPhone (Safari) e Android (Chrome). Os alertas de dividendos chegam pelo app instalado.
      </p>
      <button
        onClick={onDone}
        className="mt-2 w-full rounded-xl bg-[#4c82f7] py-3 text-sm font-semibold text-white"
      >
        Entendi
      </button>
    </div>
  );
}
