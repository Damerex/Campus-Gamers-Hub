
import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import * as webpush from "jsr:@negrel/webpush@0.5.0";

function decodeBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
}

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function createVapidKeys(publicKey: string, privateKey: string) {
  const publicBytes = decodeBase64Url(publicKey);
  const privateBytes = decodeBase64Url(privateKey);

  if (publicBytes.length !== 65 || publicBytes[0] !== 4 || privateBytes.length !== 32) {
    throw new Error("Invalid VAPID key format.");
  }

  const x = encodeBase64Url(publicBytes.slice(1, 33));
  const y = encodeBase64Url(publicBytes.slice(33, 65));
  const d = encodeBase64Url(privateBytes);

  return webpush.importVapidKeys({
    publicKey: {
      kty: "EC",
      crv: "P-256",
      x,
      y,
      ext: true,
      key_ops: ["verify"],
    },
    privateKey: {
      kty: "EC",
      crv: "P-256",
      x,
      y,
      d,
      ext: true,
      key_ops: ["sign"],
    },
  });
}

export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    try {
      const userId = ctx.userClaims?.id;

      if (!userId) {
        return Response.json({ error: "Not authenticated." }, { status: 401 });
      }

      const { message_id } = await req.json();

      if (typeof message_id !== "string") {
        return Response.json({ error: "A valid message_id is required." }, { status: 400 });
      }

      // Load the message and verify that the caller actually sent it.
      const { data: message, error: messageError } = await ctx.supabaseAdmin
        .from("messages")
        .select("id, sender_id, conversation_id")
        .eq("id", message_id)
        .maybeSingle();

      if (messageError) throw messageError;

      if (!message || message.sender_id !== userId) {
        return Response.json({ error: "Message not found or not yours." }, { status: 403 });
      }

      // Determine the recipient from the conversation, never from client input.
      const { data: conversation, error: conversationError } = await ctx.supabaseAdmin
        .from("conversations")
        .select("id, participant_one_id, participant_two_id")
        .eq("id", message.conversation_id)
        .maybeSingle();

      if (conversationError) throw conversationError;
      if (!conversation) {
        return Response.json({ error: "Conversation not found." }, { status: 404 });
      }

      const recipientId =
        conversation.participant_one_id === userId
          ? conversation.participant_two_id
          : conversation.participant_one_id;

      if (
        conversation.participant_one_id !== userId &&
        conversation.participant_two_id !== userId
      ) {
        return Response.json({ error: "Not a conversation participant." }, { status: 403 });
      }

      const { data: subscriptions, error: subscriptionError } = await ctx.supabaseAdmin
        .from("push_subscriptions")
        .select("id, subscription")
        .eq("user_id", recipientId);

      if (subscriptionError) throw subscriptionError;

      if (!subscriptions?.length) {
        return Response.json({ success: true, sent: 0, reason: "No subscriptions." });
      }

      const publicKey = Deno.env.get("VAPID_PUBLIC_KEY");
      const privateKey = Deno.env.get("VAPID_PRIVATE_KEY");
      const subject = Deno.env.get("VAPID_SUBJECT");

      if (!publicKey || !privateKey || !subject) {
        throw new Error("VAPID secrets are not fully configured.");
      }

      const vapidKeys = await createVapidKeys(publicKey, privateKey);

      const appServer = await webpush.ApplicationServer.new({
        contactInformation: subject,
        vapidKeys,
      });

      // Keep message contents private in operating-system notification previews.
      const payload = JSON.stringify({
        title: "New message",
        body: "You have received a new message on Campus Gamers Hub.",
        url: `/messages?conversation=${conversation.id}`,
      });

      const results = await Promise.allSettled(
        subscriptions.map(({ subscription }) =>
          appServer
            .subscribe(subscription as webpush.PushSubscription)
            .pushTextMessage(payload, { ttl: 3600 }),
        ),
      );

      const sent = results.filter((result) => result.status === "fulfilled").length;

      results.forEach((result) => {
        if (result.status === "rejected") {
          console.error("A push delivery failed:", String(result.reason));
        }
      });

      return Response.json({
        success: true,
        sent,
        failed: results.length - sent,
      });
    } catch (error) {
      console.error("Push function error:", error);
      return Response.json(
        { error: "Unable to send push notification." },
        { status: 500 },
      );
    }
  }),
};
