"use client";

import { useState } from "react";
import {
  SpeakerHigh,
  Broadcast,
  PaperPlaneTilt,
  BellSimple,
  CheckCircle,
  Warning,
  Users,
  EnvelopeSimple,
  DeviceMobile,
  ArrowRight,
  ShieldCheck,
  Check,
} from "@phosphor-icons/react";
import { playNotificationSound } from "@/lib/sound";

interface SentBroadcast {
  id: string;
  title: string;
  body: string;
  target: string;
  channels: string[];
  sentAt: string;
  status: "Delivered";
}

export function AdminCommunicationsCenter() {
  const [target, setTarget] = useState<"all" | "sellers" | "buyers" | "user">("all");
  const [targetEmail, setTargetEmail] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [url, setUrl] = useState("/dashboard");
  const [enablePush, setEnablePush] = useState(true);
  const [enableEmail, setEnableEmail] = useState(true);

  const [isSending, setIsSending] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [history, setHistory] = useState<SentBroadcast[]>([
    {
      id: "bc-101",
      title: "Escrow Handshake Protocol Activated",
      body: "All physical collections must now be authorized via the buyer's 6-digit release OTP.",
      target: "All Users",
      channels: ["Web Push", "Email"],
      sentAt: "10 minutes ago",
      status: "Delivered",
    },
    {
      id: "bc-102",
      title: "Weekend Computer Village Meetup Advisory",
      body: "Security teams are stationed at Slot Hub and Ikeja Medical Centre for safe buyer inspection.",
      target: "Verified Sellers",
      channels: ["Web Push"],
      sentAt: "2 hours ago",
      status: "Delivered",
    },
  ]);

  // Test sound locally
  const handleTestChime = () => {
    playNotificationSound();
    setFeedback({
      type: "success",
      message: "Audio chime played successfully. Both in-app alerts and browser pushes use this tone.",
    });
    setTimeout(() => setFeedback(null), 4000);
  };

  // Immediate 1-Click Test Push to this browser
  const handleImmediateDeviceTest = async () => {
    playNotificationSound();

    try {
      if (typeof window !== "undefined" && "Notification" in window) {
        if (Notification.permission === "default") {
          await Notification.requestPermission();
        }

        if (Notification.permission === "granted") {
          new Notification("Akube9ja Device Alert Test", {
            body: "Your device is configured to receive instant escrow updates with sound.",
            icon: "/icons/icon-192.png",
          });
        }
      }

      // Also call server push broadcast
      await fetch("/api/push/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Akube9ja Test Notification",
          body: "Push notification system operational with audio chime.",
          url: "/admin",
        }),
      });

      setFeedback({
        type: "success",
        message: "Device notification and audio chime triggered successfully!",
      });
      setTimeout(() => setFeedback(null), 4000);
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err?.message || "Failed to trigger device notification.",
      });
    }
  };

  // Handle Form Dispatch
  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      setFeedback({ type: "error", message: "Notification title and body are required." });
      return;
    }
    if (target === "user" && !targetEmail.trim()) {
      setFeedback({ type: "error", message: "Please specify the recipient user email." });
      return;
    }

    setIsSending(true);
    setFeedback(null);

    try {
      // 1. Play sound chime locally for immediate tactile confirmation
      playNotificationSound();

      // 2. Dispatch via push API route
      const res = await fetch("/api/push/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          body: body.trim(),
          url: url.trim() || "/dashboard",
          target,
          targetUserEmail: target === "user" ? targetEmail.trim() : undefined,
          sendEmail: enableEmail,
        }),
      });

      const data = await res.json();

      if (data.success) {
        const channels: string[] = [];
        if (enablePush) channels.push("Web Push");
        if (enableEmail) channels.push("Email");

        const targetLabel =
          target === "all"
            ? "All Users"
            : target === "sellers"
            ? "Verified Sellers"
            : target === "buyers"
            ? "Verified Buyers"
            : targetEmail.trim();

        setHistory((prev) => [
          {
            id: `bc-${Date.now().toString().slice(-4)}`,
            title: title.trim(),
            body: body.trim(),
            target: targetLabel,
            channels,
            sentAt: "Just now",
            status: "Delivered",
          },
          ...prev,
        ]);

        setFeedback({
          type: "success",
          message: `Broadcast dispatched successfully! Push notifications and emails sent with chime sound.`,
        });

        setTitle("");
        setBody("");
      } else {
        setFeedback({
          type: "error",
          message: data.error || "Failed to broadcast notification.",
        });
      }
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err?.message || "Failed to dispatch broadcast.",
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Overview Banner */}
      <div className="rounded-[22px] border border-stone-200 bg-white p-6 sm:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-100 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                <Broadcast className="h-4 w-4" weight="bold" />
              </span>
              <h2 className="text-lg font-semibold tracking-tight text-stone-900">
                Communications &amp; Alerts Dispatch
              </h2>
            </div>
            <p className="text-xs text-stone-500">
              Send real-time Web Push alerts and transactional emails to platform participants with audible chime.
            </p>
          </div>

          {/* Quick Sound & Device Test Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleTestChime}
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 active:scale-[0.96] transition-all"
            >
              <SpeakerHigh className="h-4 w-4 text-brand-700" weight="bold" />
              <span>Test Audio Chime</span>
            </button>
            <button
              type="button"
              onClick={handleImmediateDeviceTest}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-4 py-2 text-xs font-semibold text-white hover:bg-black active:scale-[0.96] transition-all"
            >
              <BellSimple className="h-4 w-4 text-brand-400" weight="bold" />
              <span>Send Test Push to My Device</span>
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`flex items-start gap-2.5 rounded-[14px] p-3.5 text-xs font-medium border ${
              feedback.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-rose-50 text-rose-800 border-rose-200"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" weight="fill" />
            ) : (
              <Warning className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" weight="fill" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        <form onSubmit={handleDispatch} className="space-y-5 pt-2">
          {/* Target Audience Selector */}
          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-2">
              Select Recipient Audience
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { id: "all", label: "All Users (Broadcast)", icon: Users },
                { id: "sellers", label: "Verified Sellers", icon: ShieldCheck },
                { id: "buyers", label: "Verified Buyers", icon: DeviceMobile },
                { id: "user", label: "Specific User", icon: EnvelopeSimple },
              ].map((opt) => {
                const Icon = opt.icon;
                const isSelected = target === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTarget(opt.id as any)}
                    className={`flex items-center gap-2 p-3 rounded-[14px] border text-xs font-medium transition-all text-left active:scale-[0.98] ${
                      isSelected
                        ? "border-brand-700 bg-brand-50/60 text-brand-900 shadow-sm font-semibold"
                        : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${isSelected ? "text-brand-700" : "text-stone-400"}`} weight="bold" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Specific Email Input */}
          {target === "user" && (
            <div>
              <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-1">
                Recipient Email Address <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center">
                <EnvelopeSimple weight="bold" className="absolute left-3.5 h-4 w-4 text-stone-400" />
                <input
                  type="email"
                  required
                  placeholder="e.g. emeka.okafor@akube9ja.com"
                  value={targetEmail}
                  onChange={(e) => setTargetEmail(e.target.value)}
                  className="w-full rounded-full border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-xs text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none transition-colors"
                />
              </div>
            </div>
          )}

          {/* Channels Selection */}
          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-2">
              Dispatch Channels
            </label>
            <div className="flex items-center gap-4 flex-wrap">
              <label className="flex items-center gap-2 rounded-full border border-stone-200 bg-stone-50 px-4 py-2 text-xs font-medium text-stone-800 cursor-pointer hover:bg-stone-100 transition-colors">
                <input
                  type="checkbox"
                  checked={enablePush}
                  onChange={(e) => setEnablePush(e.target.checked)}
                  className="h-4 w-4 rounded border-stone-300 text-brand-700 accent-brand-700"
                />
                <span>Web Push &amp; In-App Chime</span>
              </label>

              <label className="flex items-center gap-2 rounded-full border border-stone-200 bg-stone-50 px-4 py-2 text-xs font-medium text-stone-800 cursor-pointer hover:bg-stone-100 transition-colors">
                <input
                  type="checkbox"
                  checked={enableEmail}
                  onChange={(e) => setEnableEmail(e.target.checked)}
                  className="h-4 w-4 rounded border-stone-300 text-brand-700 accent-brand-700"
                />
                <span>Transactional Email (Delivrie)</span>
              </label>
            </div>
          </div>

          {/* Title & Action URL */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-1">
                Notification Headline / Subject <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Escrow Handshake Ready: Collect Item"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-[14px] border border-stone-200 bg-stone-50 p-2.5 text-xs text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-1">
                Deep-Link Action URL
              </label>
              <input
                type="text"
                placeholder="/dashboard/wallet"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="w-full rounded-[14px] border border-stone-200 bg-stone-50 p-2.5 text-xs text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none transition-colors"
              />
            </div>
          </div>

          {/* Message Body */}
          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-stone-500 block mb-1">
              Message Content <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              rows={3}
              placeholder="Enter the alert text to be delivered via push banner and transactional inbox..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-[16px] border border-stone-200 bg-stone-50 p-3 text-xs text-stone-900 focus:border-brand-700 focus:bg-white focus:outline-none transition-colors"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-1.5 text-[11px] text-stone-500">
              <SpeakerHigh className="h-4 w-4 text-emerald-600" weight="fill" />
              <span>Chime will play on receiving devices automatically</span>
            </div>

            <button
              type="submit"
              disabled={isSending || !title || !body || (!enablePush && !enableEmail)}
              className="flex items-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-40 active:scale-[0.98] transition-all shadow-sm"
            >
              <PaperPlaneTilt className="h-4 w-4" weight="bold" />
              <span>{isSending ? "Dispatching..." : "Send Broadcast Now"}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Broadcast History Table */}
      <div className="rounded-[22px] border border-stone-200 bg-white overflow-hidden space-y-4 p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-stone-100 pb-4">
          <div>
            <h3 className="text-base font-semibold text-stone-900 tracking-tight">
              Recent Dispatched Communications
            </h3>
            <p className="text-xs text-stone-500">
              Audit log of push notifications and emails triggered from the Command Center.
            </p>
          </div>
          <span className="text-xs font-semibold text-stone-400 font-mono">
            {history.length} dispatched
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-medium uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4">Headline</th>
                <th className="py-3 px-4">Audience</th>
                <th className="py-3 px-4">Channels</th>
                <th className="py-3 px-4">Delivered</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {history.map((item) => (
                <tr key={item.id} className="hover:bg-stone-50/70 transition-colors">
                  <td className="py-3.5 px-4 font-semibold text-stone-900 max-w-xs truncate">
                    <div>{item.title}</div>
                    <div className="text-[11px] font-normal text-stone-500 truncate">{item.body}</div>
                  </td>
                  <td className="py-3.5 px-4 text-stone-600 font-medium">
                    {item.target}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-1">
                      {item.channels.map((ch) => (
                        <span
                          key={ch}
                          className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-700"
                        >
                          {ch}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-stone-500 text-[11px]">
                    {item.sentAt}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
                      <Check className="h-3 w-3" weight="bold" />
                      <span>{item.status}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

