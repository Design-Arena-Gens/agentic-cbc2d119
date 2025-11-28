"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { format } from "date-fns";
import {
  BadgeCheck,
  History as HistoryIcon,
  KeyRound,
  ShieldCheck,
  Sparkles,
  SmartphoneNfc,
} from "lucide-react";

type Stage = "form" | "success";

type HistoryEntry = {
  code: string;
  amount: number;
  redeemedAt: Date;
};

const CODE_PATTERN = /^[A-Z0-9]{12}$/;

const normalizeCode = (value: string) =>
  value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();

const validateCode = (value: string) => {
  if (!value) {
    return "Enter the 12-character code shared with you on Telegram.";
  }
  if (value.length !== 12) {
    const remaining = 12 - value.length;
    return `Code must be 12 characters • ${remaining} more ${
      remaining === 1 ? "character" : "characters"
    } needed.`;
  }
  if (!CODE_PATTERN.test(value)) {
    return "Use only uppercase letters (A-Z) and numbers (0-9).";
  }
  return null;
};

const calculateReward = (code: string) => {
  const base = code.split("").reduce((acc, char, idx) => {
    return acc + char.charCodeAt(0) * (idx + 7);
  }, 0);
  const reward = (base % 12500) / 100;
  return Math.max(1.5, Number(reward.toFixed(2)));
};

export default function Home() {
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>("form");
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [confirmedReward, setConfirmedReward] = useState<number | null>(null);
  const [biometricAvailable, setBiometricAvailable] = useState<boolean | null>(
    null,
  );
  const [biometricStatus, setBiometricStatus] = useState<string | null>(null);
  const [isBiometricVerified, setIsBiometricVerified] = useState(false);
  const [showCode, setShowCode] = useState(false);

  useEffect(() => {
    let active = true;
    const detectBiometrics = async () => {
      if (typeof window === "undefined") return;
      if (!window.PublicKeyCredential) {
        if (!active) return;
        setBiometricAvailable(false);
        setIsBiometricVerified(true);
        setBiometricStatus(
          "Biometric hardware unavailable. Using secure fallback.",
        );
        return;
      }
      try {
        const supported =
          await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
        if (!active) return;
        setBiometricAvailable(supported);
        if (!supported) {
          setIsBiometricVerified(true);
          setBiometricStatus(
            "Biometric verification not supported. Fallback enabled.",
          );
        }
      } catch {
        if (!active) return;
        setBiometricAvailable(false);
        setIsBiometricVerified(true);
        setBiometricStatus(
          "Unable to access biometrics. Fallback verification active.",
        );
      }
    };
    detectBiometrics();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (stage === "success") {
      let cancelled = false;
      (async () => {
        const { default: confetti } = await import("canvas-confetti");
        if (cancelled) return;
        confetti({
          particleCount: 160,
          spread: 70,
          angle: 60,
          origin: { x: 0, y: 0.7 },
          colors: ["#f3ba2f", "#f5c94f", "#ffffff"],
        });
        confetti({
          particleCount: 160,
          spread: 70,
          angle: 120,
          origin: { x: 1, y: 0.7 },
          colors: ["#f3ba2f", "#14181d", "#ffffff"],
        });
      })();
      return () => {
        cancelled = true;
      };
    }
  }, [stage]);

  const handleCodeChange = (value: string) => {
    const normalized = normalizeCode(value);
    setCode(normalized);
    setCodeError(validateCode(normalized));
    setStatusMessage(null);
  };

  const handleRedeem = async () => {
    const validation = validateCode(code);
    setCodeError(validation);
    if (validation) return;
    if (!isBiometricVerified) {
      setBiometricStatus(
        "Please complete biometric authentication or approve the secure fallback.",
      );
      return;
    }
    setIsRedeeming(true);
    setStatusMessage("Redeeming your Binance Red Packet...");
    await new Promise((resolve) => setTimeout(resolve, 1200));
    const reward = calculateReward(code);
    const entry: HistoryEntry = {
      code,
      amount: reward,
      redeemedAt: new Date(),
    };
    setHistory((prev) => [entry, ...prev]);
    setConfirmedReward(reward);
    setStage("success");
    setIsRedeeming(false);
    setIsBiometricVerified(false);
    setBiometricStatus(null);
    setStatusMessage(null);
    setCode("");
  };

  const handleReset = () => {
    setStage("form");
    setConfirmedReward(null);
    setStatusMessage(null);
    setCodeError(null);
  };

  const codeHelper = useMemo(() => {
    if (!code) return "Codes are 12 characters, shared securely via Telegram.";
    if (codeError) return codeError;
    return "Code looks valid. You are ready to redeem.";
  }, [code, codeError]);

  const biometricBadge = useMemo(() => {
    if (biometricAvailable === null) {
      return "Checking device security...";
    }
    if (biometricAvailable) {
      if (isBiometricVerified) {
        return "Biometric verification complete";
      }
      return "Biometrics ready";
    }
    return "Secure fallback active";
  }, [biometricAvailable, isBiometricVerified]);

  const isRedeemDisabled =
    !!codeError || !code || isRedeeming || !isBiometricVerified;

  return (
    <main className="flex min-h-screen w-full flex-col items-center px-4 pb-16 pt-12 sm:px-6">
      <div className="w-full max-w-xl">
        <motion.header
          className="mb-8 flex flex-col gap-4 rounded-3xl border border-white/10 bg-[rgba(12,14,18,0.8)] p-6 shadow-[0_24px_50px_rgba(0,0,0,0.45)] backdrop-blur-2xl sm:p-8"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f3ba2f] text-black">
              <Sparkles className="h-7 w-7" />
            </div>
            <div>
              <p className="text-sm uppercase text-[#f3ba2f]/80 tracking-[0.35em]">
                Binance Rewards
              </p>
              <h1 className="text-2xl font-semibold leading-tight text-white sm:text-3xl">
                Claim your Telegram Red Packet
              </h1>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
            Redeem exclusive Binance prizes instantly. Secure your account with
            biometric verification and unlock your reward in seconds.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/8 px-3 py-1 text-xs text-white sm:text-sm">
              <ShieldCheck className="h-4 w-4 text-[#2dd881]" />
              End-to-end encrypted
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/6 px-3 py-1 text-xs text-white sm:text-sm">
              <SmartphoneNfc className="h-4 w-4 text-[#f3ba2f]" />
              Optimized for mobile wallets
            </span>
          </div>
        </motion.header>

        <motion.section
          className="relative overflow-hidden rounded-3xl border border-white/10 bg-[rgba(14,18,24,0.78)] shadow-[0_20px_45px_rgba(0,0,0,0.55)] backdrop-blur-2xl"
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, duration: 0.6, ease: "easeOut" }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-white/8 via-transparent to-white/5" />
          <div className="relative px-6 py-6 sm:px-8 sm:py-8">
            <div className="flex items-center justify-between pb-4">
              <div>
                <h2 className="text-lg font-semibold text-white sm:text-xl">
                  Binance Redemption Vault
                </h2>
                <p className="text-xs text-[var(--text-muted)] sm:text-sm">
                  Securely unlock your reward code in three simple steps.
                </p>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full bg-[#f3ba2f]/10 px-3 py-1 text-xs font-medium text-[#f3ba2f]">
                <BadgeCheck className="h-4 w-4" />
                {biometricBadge}
              </span>
            </div>

            <AnimatePresence mode="wait">
              {stage === "form" ? (
                <motion.div
                  key="redeem-form"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.35 }}
                >
                  <div className="space-y-6">
                    <div className="space-y-3">
                      <label
                        htmlFor="redemption-code"
                        className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.28em] text-[var(--text-muted)] sm:text-sm"
                      >
                        Redemption Code
                        <span className="rounded-full bg-white/5 px-2 py-1 text-[0.65rem] font-medium text-white sm:text-xs">
                          Telegram Verified
                        </span>
                      </label>
                      <div className="group relative">
                        <input
                          id="redemption-code"
                          name="redemption-code"
                          type={showCode ? "text" : "password"}
                          inputMode="text"
                          autoComplete="one-time-code"
                          value={code}
                          onChange={(event) =>
                            handleCodeChange(event.target.value)
                          }
                          className="peer w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-4 text-lg tracking-[0.4em] text-white outline-none transition focus:border-[#f3ba2f] focus:bg-black/35 focus:shadow-[0_0_25px_rgba(243,186,47,0.18)]"
                          aria-describedby="code-helper"
                          aria-invalid={!!codeError}
                          placeholder="••••••••••••"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCode((prev) => !prev)}
                          className="absolute inset-y-0 right-2 flex items-center rounded-xl px-3 text-xs font-medium text-[#f3ba2f] transition hover:bg-[#f3ba2f]/10 focus-visible:bg-[#f3ba2f]/20"
                        >
                          {showCode ? "Hide" : "Show"}
                        </button>
                      </div>
                      <p
                        id="code-helper"
                        className={`text-xs sm:text-sm ${
                          codeError ? "text-[#ff5a5f]" : "text-[var(--text-muted)]"
                        }`}
                        role={codeError ? "alert" : "status"}
                        aria-live="polite"
                      >
                        {codeHelper}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-black/30 p-4 sm:p-5">
                      <div className="flex items-start gap-3">
                        <div className="rounded-xl bg-[#f3ba2f]/15 p-2">
                          <KeyRound className="h-5 w-5 text-[#f3ba2f]" />
                        </div>
                        <div className="flex-1 space-y-3">
                          <div className="flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-white sm:text-base">
                              Biometric Authentication
                            </h3>
                            {isBiometricVerified ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#2dd881]/20 px-2 py-1 text-[0.65rem] font-semibold text-[#2dd881] sm:text-xs">
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-2 py-1 text-[0.65rem] font-semibold text-white sm:text-xs">
                                Secure
                              </span>
                            )}
                          </div>
                          <p className="text-xs leading-5 text-[var(--text-muted)] sm:text-sm">
                            {biometricAvailable
                              ? "Unlock with Face ID, Touch ID, or your trusted device authenticator."
                              : "Authenticate with a secure fallback passphrase on this device."}
                          </p>
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <button
                              type="button"
                              onClick={async () => {
                                if (!window?.PublicKeyCredential) {
                                  setBiometricStatus(
                                    "Biometric hardware not detected. Use secure fallback.",
                                  );
                                  setIsBiometricVerified(true);
                                  return;
                                }
                                setBiometricStatus("Confirming your identity...");
                                try {
                                  const challenge = new Uint8Array(32);
                                  window.crypto.getRandomValues(challenge);
                                  await navigator.credentials.get({
                                    publicKey: {
                                      challenge,
                                      timeout: 60000,
                                      userVerification: "preferred",
                                    },
                                  });
                                  setBiometricStatus(
                                    "Biometric confirmation received.",
                                  );
                                  setIsBiometricVerified(true);
                                } catch {
                                  setBiometricStatus(
                                    "Biometric check was dismissed. You can retry or use the secure fallback.",
                                  );
                                }
                              }}
                              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#f3ba2f]/10 px-4 py-3 text-sm font-semibold text-[#f3ba2f] transition hover:bg-[#f3ba2f]/20 focus-visible:bg-[#f3ba2f]/25 sm:w-auto"
                            >
                              <SmartphoneNfc className="h-4 w-4" />
                              Authenticate
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setIsBiometricVerified(true);
                                setBiometricStatus(
                                  "Secure fallback approved for this session.",
                                );
                              }}
                              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:border-[#f3ba2f]/50 hover:text-[#f3ba2f] focus-visible:border-[#f3ba2f] sm:w-auto"
                            >
                              Use fallback
                            </button>
                          </div>
                          {biometricStatus ? (
                            <p
                              className="text-xs text-[#f5c94f] sm:text-sm"
                              aria-live="polite"
                              role="status"
                            >
                              {biometricStatus}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <motion.button
                        type="button"
                        onClick={handleRedeem}
                        className="inline-flex w-full items-center justify-center gap-3 rounded-2xl bg-[#f3ba2f] px-6 py-4 text-lg font-semibold text-black transition hover:bg-[#f5c94f] focus-visible:bg-[#f5c94f] disabled:cursor-not-allowed disabled:opacity-70"
                        disabled={isRedeemDisabled}
                        whileTap={{ scale: isRedeemDisabled ? 1 : 0.99 }}
                      >
                        {isRedeeming ? (
                          <>
                            <span className="h-4 w-4 animate-spin rounded-full border-[3px] border-black/40 border-b-transparent" />
                            Processing
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-5 w-5" />
                            Redeem now
                          </>
                        )}
                      </motion.button>
                      {statusMessage ? (
                        <p
                          className="text-center text-sm text-[var(--text-muted)]"
                          aria-live="polite"
                          role="status"
                        >
                          {statusMessage}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="success-state"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.35 }}
                  className="space-y-6"
                >
                  <div className="relative overflow-hidden rounded-2xl border border-[#2dd881]/30 bg-black/40 px-5 py-6">
                    <div className="absolute inset-0 bg-gradient-to-br from-[#2dd881]/25 via-transparent to-[#2dd881]/10" />
                    <div className="relative flex flex-col items-start gap-4">
                      <div className="inline-flex items-center gap-2 rounded-full bg-[#2dd881]/20 px-3 py-1 text-xs font-semibold text-[#2dd881] sm:text-sm">
                        <ShieldCheck className="h-4 w-4" />
                        Successfully redeemed
                      </div>
                      <div>
                        <p className="text-sm uppercase tracking-[0.3em] text-[var(--text-muted)] sm:text-base">
                          Prize unlocked
                        </p>
                        <h2 className="text-4xl font-semibold text-white sm:text-5xl">
                          {confirmedReward?.toLocaleString("en-US", {
                            style: "currency",
                            currency: "USD",
                          })}{" "}
                          USDT
                        </h2>
                      </div>
                      <p className="text-sm text-[var(--text-muted)] sm:text-base">
                        Your winnings have been transferred to your Binance
                        Funding Wallet. Check the history below for a full
                        record.
                      </p>
                    </div>
                  </div>
                  <motion.button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/10 px-5 py-4 text-base font-semibold text-white transition hover:border-[#f3ba2f]/40 hover:text-[#f3ba2f] focus-visible:border-[#f3ba2f]"
                    whileTap={{ scale: 0.98 }}
                  >
                    Redeem another code
                  </motion.button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.section>

        <motion.section
          className="mt-8 rounded-3xl border border-white/10 bg-[rgba(11,13,17,0.85)] p-6 shadow-[0_18px_40px_rgba(0,0,0,0.55)] backdrop-blur-2xl sm:p-7"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.6, ease: "easeOut" }}
        >
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-white sm:text-xl">
                Claim history
              </h3>
              <p className="text-xs text-[var(--text-muted)] sm:text-sm">
                Track your latest Binance red packet rewards.
              </p>
            </div>
            <HistoryIcon className="h-5 w-5 text-[#f3ba2f]" />
          </div>
          {history.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-white/10 bg-white/5 px-4 py-6 text-center text-sm text-[var(--text-muted)]">
              Redemptions will appear here after you claim your first packet.
            </p>
          ) : (
            <ul className="space-y-3">
              {history.map((entry) => (
                <li
                  key={`${entry.code}-${entry.redeemedAt.getTime()}`}
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/30 px-4 py-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-white sm:text-base">
                      {entry.amount.toLocaleString("en-US", {
                        style: "currency",
                        currency: "USD",
                      })}{" "}
                      USDT
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {format(entry.redeemedAt, "MMM d, yyyy • HH:mm")}
                    </p>
                  </div>
                  <p className="text-xs font-mono tracking-[0.3em] text-[#f3ba2f]/90 sm:text-sm">
                    {entry.code}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </motion.section>
      </div>
    </main>
  );
}
