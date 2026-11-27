"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

async function call(action: object) {
  const response = await fetch("/api/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(action) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Chưa cập nhật được nhắc học.");
  return data;
}

export function StudyReminders() {
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [supported, setSupported] = useState<boolean>();
  const [time, setTime] = useState("19:00");
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let current = true;
    void (async () => {
      const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      if (current) setSupported(supported);
      if (!supported) return;
      try {
        const response = await fetch("/api/push", { cache: "no-store" });
        const { publicKey } = await response.json();
        if (current) setPublicKey(publicKey);
        const registration = await navigator.serviceWorker.getRegistration();
        const subscription = await registration?.pushManager.getSubscription();
        if (!subscription) return;
        const found = await call({ action: "status", endpoint: subscription.endpoint });
        if (current && found.time) { setActive(true); setTime(found.time); }
      } catch {
        if (current) setMessage("Chưa kiểm tra được lịch nhắc trên thiết bị này.");
      }
    })();
    return () => { current = false; };
  }, []);

  async function update(enable: boolean) {
    setBusy(true);
    setMessage("");
    let created: PushSubscription | undefined;
    try {
      if (enable) {
        if (!publicKey) throw new Error("Máy chủ chưa cấu hình Web Push.");
        if (await Notification.requestPermission() !== "granted") throw new Error("Trình duyệt chưa cấp quyền thông báo.");
        await navigator.serviceWorker.register("/sw.js");
        const registration = await navigator.serviceWorker.ready;
        let subscription = await registration.pushManager.getSubscription();
        if (!subscription) {
          subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
          created = subscription;
        }
        await call({ action: "subscribe", ...subscription.toJSON(), time });
        setActive(true);
        setMessage("Đã lưu giờ nhắc cho thiết bị này.");
      } else {
        const registration = await navigator.serviceWorker.getRegistration();
        const subscription = await registration?.pushManager.getSubscription();
        if (subscription) {
          await call({ action: "remove", endpoint: subscription.endpoint });
          // The browser may already have expired this registration.
          await subscription.unsubscribe().catch(() => false);
        }
        setActive(false);
        setMessage("Đã tắt nhắc học cho thiết bị này.");
      }
    } catch (error) {
      await created?.unsubscribe().catch(() => false);
      setMessage(error instanceof Error ? error.message : "Chưa cập nhật được lịch nhắc.");
    } finally { setBusy(false); }
  }

  return <section className="space-y-3 rounded-xl border bg-card p-4">
    <h2 className="font-semibold">Thông báo nhắc học</h2>
    <p className="text-sm text-muted-foreground">
      {supported === false ? "Trình duyệt này chưa hỗ trợ Web Push." : active ? "Đang bật trên thiết bị này." : "Nhắc học đang tắt trên thiết bị này."}
    </p>
    <div className="flex flex-wrap items-center gap-3">
      <label className="text-sm">Giờ Việt Nam{" "}
        <input aria-label="Giờ nhắc theo giờ Việt Nam" className="rounded border bg-background p-1" type="time"
          value={time} onChange={event => setTime(event.target.value)} />
      </label>
      <Button size="sm" disabled={busy || !publicKey || !time} onClick={() => void update(true)}>{active ? "Lưu giờ mới" : "Bật nhắc học"}</Button>
      {active && <Button size="sm" variant="outline" disabled={busy} onClick={() => void update(false)}>Tắt nhắc học</Button>}
    </div>
    {supported && !publicKey && <p className="text-sm text-muted-foreground">Dịch vụ push chưa được cấu hình.</p>}
    {message && <p className="text-sm" role="status">{message}</p>}
  </section>;
}
