"use server";

import { createClient } from "@/lib/supabase/server";
import { trackCampaignEvent } from "@/actions/analytics";
import type { MessageStatus } from "@/lib/types";

const eventTypeMap: Partial<Record<MessageStatus, string>> = {
  copied: "message_copied",
  sent: "message_sent",
  replied: "message_replied",
  booked: "meeting_booked",
  lost: "message_lost",
};

export async function updateMessageStatus(
  messageId: string,
  status: MessageStatus,
  fromStatus?: MessageStatus
): Promise<{ success: boolean; error?: string }> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Unauthorized" };
  }

  // Fetch current message to check existing timestamps
  const { data: current, error: fetchError } = await supabase
    .from("generated_messages")
    .select("client_id, type, status, sent_at, reply_at, booked_at")
    .eq("id", messageId)
    .single();

  if (fetchError || !current) {
    return { success: false, error: fetchError?.message ?? "Message not found" };
  }

  // Build update payload — only set timestamps if not already set
  const update: Record<string, unknown> = { status };

  if (status === "sent" && !current.sent_at) {
    update.sent_at = new Date().toISOString();
  } else if (status === "replied" && !current.reply_at) {
    update.reply_at = new Date().toISOString();
  } else if (status === "booked" && !current.booked_at) {
    update.booked_at = new Date().toISOString();
  }

  // Update the message
  const { error: updateError } = await supabase
    .from("generated_messages")
    .update(update)
    .eq("id", messageId);

  if (updateError) {
    return { success: false, error: updateError.message };
  }

  // Track event with from/to status
  const eventType = eventTypeMap[status];
  if (eventType) {
    await trackCampaignEvent(current.client_id, eventType, {
      message_id: messageId,
      message_type: current.type,
      from_status: fromStatus ?? current.status,
      to_status: status,
    });
  }

  return { success: true };
}
