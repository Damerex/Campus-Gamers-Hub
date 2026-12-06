
import { useEffect, useState } from "react";
import { Bell, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";
import EnablePushNotifications from "./EnablePushNotifications";

export default function PushNotificationPrompt() {
  const { user } = useAuth();
  const [visible, setVisible] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    async function checkSubscription() {
      setVisible(false);
      setChecking(true);

      if (!user || !("Notification" in window)) {
        setChecking(false);
        return;
      }

      if (Notification.permission === "denied") {
        setChecking(false);
        return;
      }

      const dismissed = localStorage.getItem(
        `push-prompt-dismissed-${user.id}`,
      );

      if (dismissed) {
        setChecking(false);
        return;
      }

      if (Notification.permission === "default") {
        if (active) {
          setVisible(true);
          setChecking(false);
        }
        return;
      }

      try {
        const { data, error } = await supabase
          .from("push_subscriptions")
          .select("endpoint")
          .eq("user_id", user.id)
          .limit(1)
          .maybeSingle();

        if (!active) return;

        if (error) throw error;

        setVisible(!data);
      } catch (error) {
        console.error("Push subscription check failed:", error);
      } finally {
        if (active) setChecking(false);
      }
    }

    checkSubscription();

    return () => {
      active = false;
    };
  }, [user?.id]);

  function dismissPrompt() {
    if (user) {
      localStorage.setItem(
        `push-prompt-dismissed-${user.id}`,
        "true",
      );
    }

    setVisible(false);
  }

  if (checking || !visible) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-slate-950 p-6 shadow-2xl">
        <button
          onClick={dismissPrompt}
          aria-label="Close notification prompt"
          className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <X size={18} />
        </button>

        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-400">
          <Bell size={28} />
        </div>

        <h2 className="text-xl font-bold text-white">
          Stay in the game
        </h2>

        <p className="mt-2 text-sm leading-6 text-slate-400">
          Enable notifications for new messages, challenges and
          match updates so you never miss an important update.
        </p>

        <div className="mt-6">
          <EnablePushNotifications
            onSuccess={() => setVisible(false)}
          />
        </div>

        <button
          onClick={dismissPrompt}
          className="mt-3 w-full rounded-lg px-4 py-2 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-white"
        >
          Not Now
        </button>

        <p className="mt-4 text-center text-xs text-slate-500">
          You can enable notifications later in Settings.
        </p>
      </div>
    </div>
  );
}
