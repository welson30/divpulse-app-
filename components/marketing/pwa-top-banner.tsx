"use client";

import { useState, useEffect } from "react";
import { X, Share, PlusSquare, Smartphone } from "lucide-react";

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

const DISMISSED_KEY = "pp_top_banner_dismissed";

export function PwaTopBanner() {
  const [visible, setVisible] = useState(false);
  const [platform, setPlatform] = useState<Platform>(null);
  const [showModal, setShowModal] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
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

  // Keep --pwa-banner-h CSS var in sync so the fixed header knows how far to push down
  useEffect(() => {
    document.documentElement.style.setProperty("--pwa-banner-h", visible ? "44px" : "0px");
    return () => {
      document.documentElement.style.setProperty("--pwa-banner-h", "0px");
    };
  }, [visible]);

  function dismiss() {
    sessionStorage.setItem(DISMISSED_KEY, "1");
    setVisible(false);
    setShowModal(false);
  }

  async function handleInstall() {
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
      {/* ── Top Banner ── */}
      <div className="relative z-50 w-full bg-gradient-to-r from-[#c0392b] via-[#e74c3c] to-[#c0392b] text-white shadow-lg">
        <div className="mx-auto flex max-w-[1320px] items-center gap-3 px-4 py-2.5 md:gap-5 md:px-8">
          {/* App icon */}
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
            <Smartphone className="h-5 w-5 text-white" />
          </div>

          {/* Text */}
          <div className="flex flex-1 flex-col leading-tight sm:flex-row sm:items-center sm:gap-2">
            <span className="text-sm font-bold">
              📲 Adicione o PaidPrime na sua tela inicial
            </span>
            <span className="hidden text-white/80 sm:inline">—</span>
            <span className="text-xs text-white/90 sm:text-sm">
              abre como app + alertas de dividendos em tempo real
            </span>
          </div>

          {/* CTA */}
          <button
            onClick={handleInstall}
            className="shrink-0 rounded-full bg-white px-4 py-1.5 text-xs font-bold text-[#c0392b] transition-opacity hover:opacity-90 md:text-sm"
          >
            Instalar grátis
          </button>

          {/* Close */}
          <button
            onClick={dismiss}
            className="shrink-0 rounded-full p-1 opacity-70 transition-opacity hover:opacity-100"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* ── Install Modal ── */}
      {showModal && (
        <div
          className="fixed inset-0 z-[200] flex items-end justify-center bg-black/70 lg:items-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowModal(false);
          }}
        >
          <div className="w-full max-w-sm rounded-t-2xl bg-[#161a1f] p-6 pb-10 shadow-2xl lg:rounded-2xl">
            {/* Header */}
            <div className="mb-5 flex items-start gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#e74c3c] to-[#c0392b]">
                <Smartphone className="h-7 w-7 text-white" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold text-white">
                  📲 Adicione o PaidPrime — grátis
                </p>
                <p className="mt-0.5 text-xs text-[#8a9099]">
                  Abre como app nativo + alertas de dividendos
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="text-[#8a9099] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {platform === "ios" ? (
              <IosSteps onDone={dismiss} />
            ) : platform === "android" ? (
              <AndroidSteps onDone={dismiss} />
            ) : (
              <DesktopSteps onDone={() => setShowModal(false)} />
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
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e74c3c] text-xs font-bold text-white">
        {n}
      </div>
      <p className="pt-0.5 text-sm leading-snug text-[#c8cdd4]">{children}</p>
    </div>
  );
}

function IosSteps({ onDone }: { onDone: () => void }) {
  return (
    <div className="space-y-4">
      <Step n={1}>
        No Safari, toque no ícone{" "}
        <Share className="inline h-4 w-4 align-text-bottom" />{" "}
        <strong className="text-white">Compartilhar</strong>.
      </Step>
      <Step n={2}>
        Role e toque em{" "}
        <strong className="text-white">
          <PlusSquare className="inline h-4 w-4 align-text-bottom" /> Adicionar
          à Tela de Início
        </strong>
        .
      </Step>
      <Step n={3}>
        Mantenha <strong className="text-white">Abrir como Web App</strong>{" "}
        ativado e toque em <strong className="text-white">Adicionar</strong>.
      </Step>
      <Step n={4}>
        Abra pelo ícone na tela inicial. Pronto!
      </Step>
      <p className="text-[10px] text-[#8a9099]">
        Os alertas só funcionam quando aberto pelo ícone na tela inicial.
      </p>
      <button
        onClick={onDone}
        className="mt-2 w-full rounded-xl bg-[#e74c3c] py-3 text-sm font-semibold text-white"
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
        No Chrome, toque no menu <strong className="text-white">⋮</strong> (3
        pontos, canto superior direito).
      </Step>
      <Step n={2}>
        Toque em{" "}
        <strong className="text-white">Adicionar à tela inicial</strong> ou{" "}
        <strong className="text-white">Instalar app</strong>.
      </Step>
      <Step n={3}>
        Confirme tocando em <strong className="text-white">Adicionar</strong>.
      </Step>
      <Step n={4}>
        Abra pelo ícone na tela inicial. Pronto!
      </Step>
      <button
        onClick={onDone}
        className="mt-2 w-full rounded-xl bg-[#e74c3c] py-3 text-sm font-semibold text-white"
      >
        Entendi, fechar
      </button>
    </div>
  );
}

function DesktopSteps({ onDone }: { onDone: () => void }) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-[#c8cdd4]">
        Acesse <strong className="text-white">paidprime.com</strong> pelo celular
        e toque em <strong className="text-white">Instalar grátis</strong> para
        adicionar na tela inicial.
      </p>
      <p className="text-xs text-[#8a9099]">
        Funciona no iPhone (Safari) e Android (Chrome).
      </p>
      <button
        onClick={onDone}
        className="mt-2 w-full rounded-xl bg-[#e74c3c] py-3 text-sm font-semibold text-white"
      >
        Entendi
      </button>
    </div>
  );
}
