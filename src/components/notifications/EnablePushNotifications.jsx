import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");

  const rawData = window.atob(base64);
  return Uint8Array.from(rawData, (char) => char.charCodeAt(0));
}

export default function EnablePushNotifications({ onSuccess }) {
  const { user } = useAuth();

  const [permission, setPermission] = useState(
    typeof Notification === "undefined"
      ? "unsupported"
      : Notification.permission,
  );
  const [subscribing, setSubscribing] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if ("Notification" in window) {
      setPermission(Notification.permission);
    }
  }, []);

  async function enableNotifications() {
    if (!user) {
      setMessage("Please sign in first.");
      return;
    }

    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setMessage("Your browser does not support push notifications.");
      return;
    }

    const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;

    if (!vapidPublicKey) {
      setMessage("Push notification configuration is missing.");
      return;
    }

    setSubscribing(true);
    setMessage("");

    try {
      let currentPermission = Notification.permission;

      if (currentPermission !== "granted") {
        currentPermission = await Notification.requestPermission();
      }

      setPermission(currentPermission);

      if (currentPermission !== "granted") {
        setMessage("Notification permission was not granted.");
        return;
      }

      const registration = await navigator.serviceWorker.ready;

      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
        });
      }

      const subscriptionJSON = subscription.toJSON();

      const { error } = await supabase.rpc("register_push_subscription", {
        p_endpoint: subscription.endpoint,
        p_subscription: subscriptionJSON,
      });

      if (error) throw error;

      setMessage("Push notifications enabled successfully.");
      onSuccess?.();
    } catch (error) {
      console.error("Push subscription error:", error);
      setMessage("Unable to enable push notifications. Please try again.");
    } finally {
      setSubscribing(false);
    }
  }

  return (
    <div className="space-y-2">
      {permission === "granted" ? (
        <button
          onClick={enableNotifications}
          disabled={subscribing}
          className="flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-white hover:bg-violet-700 disabled:opacity-50"
        >
          <Bell size={18} />
          {subscribing ? "Enabling..." : "Enable Push Notifications"}
        </button>
      ) : permission === "denied" ? (
        <p className="text-sm text-slate-400">
          Notifications are blocked in your browser settings.
        </p>
      ) : permission === "unsupported" ? (
        <p className="text-sm text-slate-400">
          Your browser does not support notifications.
        </p>
      ) : (
        <button
          onClick={enableNotifications}
          disabled={subscribing}
          className="flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-white hover:bg-violet-700 disabled:opacity-50"
        >
          <Bell size={18} />
          {subscribing ? "Enabling..." : "Enable Notifications"}
        </button>
      )}

      {message && (
        <p
          className={`text-xs ${
            message.includes("successfully")
              ? "text-emerald-400"
              : "text-red-400"
          }`}
          role="status"
        >
          {message}
        </p>
      )}
    </div>
  );
}
