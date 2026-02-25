"use server";

import { createClient } from "@/lib/supabase/server";
import type { CampaignAnalytics, DashboardAnalyticsSummary } from "@/lib/types";

export async function trackCampaignEvent(
  clientId: string,
  eventType: string,
  meta?: Record<string, unknown>
): Promise<void> {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    await supabase.from("campaign_events").insert({
      client_id: clientId,
      user_id: user.id,
      event_type: eventType,
      meta: meta ?? null,
    });
  } catch {
    // Tracking should never break the app
  }
}

export async function getCampaignAnalytics(
  clientId: string
): Promise<CampaignAnalytics> {
  const supabase = createClient();

  const now = new Date();
  const days7 = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const days30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const days14 = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString();

  // Fetch all events for this campaign in last 30 days
  const { data: events } = await supabase
    .from("campaign_events")
    .select("event_type, created_at")
    .eq("client_id", clientId)
    .gte("created_at", days30)
    .order("created_at", { ascending: false });

  const allEvents = events ?? [];

  function countEvents(type: string, since: string): number {
    return allEvents.filter(
      (e) => e.event_type === type && e.created_at >= since
    ).length;
  }

  // Build time series for last 14 days
  const timeSeriesMap = new Map<
    string,
    { messages_generated: number; messages_copied: number; campaign_views: number }
  >();

  // Initialize all 14 days
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().split("T")[0];
    timeSeriesMap.set(key, {
      messages_generated: 0,
      messages_copied: 0,
      campaign_views: 0,
    });
  }

  // Populate from events
  for (const event of allEvents) {
    if (event.created_at < days14) continue;
    const day = event.created_at.split("T")[0];
    const bucket = timeSeriesMap.get(day);
    if (!bucket) continue;

    if (event.event_type === "messages_generated") bucket.messages_generated++;
    else if (event.event_type === "messages_copied") bucket.messages_copied++;
    else if (event.event_type === "campaign_viewed") bucket.campaign_views++;
  }

  const timeSeries = Array.from(timeSeriesMap.entries()).map(([date, data]) => ({
    date,
    ...data,
  }));

  // Fetch outcome counts from generated_messages
  const { data: outcomeMessages } = await supabase
    .from("generated_messages")
    .select("status, sent_at, reply_at, booked_at")
    .eq("client_id", clientId);

  const allMessages = outcomeMessages ?? [];

  function countByTimestamp(field: "sent_at" | "reply_at" | "booked_at", since: string): number {
    return allMessages.filter((m) => m[field] && m[field]! >= since).length;
  }

  const messagesSent7d = countByTimestamp("sent_at", days7);
  const messagesSent30d = countByTimestamp("sent_at", days30);
  const replies7d = countByTimestamp("reply_at", days7);
  const replies30d = countByTimestamp("reply_at", days30);
  const booked7d = countByTimestamp("booked_at", days7);
  const booked30d = countByTimestamp("booked_at", days30);

  const totalSent = allMessages.filter((m) => m.sent_at).length;
  const totalReplies = allMessages.filter((m) => m.reply_at).length;
  const totalBooked = allMessages.filter((m) => m.booked_at).length;

  // Status-based funnel counts
  const funnelGenerated = allMessages.length;
  const funnelSent = allMessages.filter((m) =>
    ["sent", "replied", "booked", "lost"].includes(m.status)
  ).length;
  const funnelReplied = allMessages.filter((m) =>
    ["replied", "booked"].includes(m.status)
  ).length;
  const funnelBooked = allMessages.filter((m) => m.status === "booked").length;
  const funnelLost = allMessages.filter((m) => m.status === "lost").length;

  // Fetch recent activity (last 10 events)
  const { data: recentEvents } = await supabase
    .from("campaign_events")
    .select("event_type, meta, created_at")
    .eq("client_id", clientId)
    .order("created_at", { ascending: false })
    .limit(10);

  return {
    views7d: countEvents("campaign_viewed", days7),
    views30d: countEvents("campaign_viewed", days30),
    messagesGenerated7d: countEvents("messages_generated", days7),
    messagesGenerated30d: countEvents("messages_generated", days30),
    messagesCopied7d: countEvents("messages_copied", days7),
    messagesCopied30d: countEvents("messages_copied", days30),
    exports7d: countEvents("sequence_exported", days7),
    exports30d: countEvents("sequence_exported", days30),
    messagesSent7d,
    messagesSent30d,
    replies7d,
    replies30d,
    booked7d,
    booked30d,
    replyRate: totalSent > 0 ? Math.round((totalReplies / totalSent) * 100) : 0,
    bookedRate: totalSent > 0 ? Math.round((totalBooked / totalSent) * 100) : 0,
    funnel: {
      generated: funnelGenerated,
      sent: funnelSent,
      replied: funnelReplied,
      booked: funnelBooked,
      lost: funnelLost,
      replyRate: funnelSent > 0 ? Math.round((funnelReplied / funnelSent) * 100) : 0,
      bookedRate: funnelSent > 0 ? Math.round((funnelBooked / funnelSent) * 100) : 0,
      lossRate: funnelSent > 0 ? Math.round((funnelLost / funnelSent) * 100) : 0,
    },
    recentActivity: (recentEvents ?? []).map((e) => ({
      event_type: e.event_type,
      meta: e.meta as Record<string, unknown> | null,
      created_at: e.created_at,
    })),
    timeSeries,
  };
}

export async function getUserAnalyticsSummary(): Promise<DashboardAnalyticsSummary> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      totalViews: 0,
      totalMessagesGenerated: 0,
      totalMessagesCopied: 0,
      topCampaigns: [],
    };
  }

  const days7 = new Date(
    Date.now() - 7 * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data: events } = await supabase
    .from("campaign_events")
    .select("event_type, client_id")
    .eq("user_id", user.id)
    .gte("created_at", days7);

  const allEvents = events ?? [];

  const totalViews = allEvents.filter(
    (e) => e.event_type === "campaign_viewed"
  ).length;
  const totalMessagesGenerated = allEvents.filter(
    (e) => e.event_type === "messages_generated"
  ).length;
  const totalMessagesCopied = allEvents.filter(
    (e) => e.event_type === "messages_copied"
  ).length;

  // Count events per campaign
  const campaignCounts = new Map<string, number>();
  for (const event of allEvents) {
    campaignCounts.set(
      event.client_id,
      (campaignCounts.get(event.client_id) ?? 0) + 1
    );
  }

  // Get top 3 campaign IDs
  const topIds = Array.from(campaignCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  // Fetch campaign names
  const topCampaigns: DashboardAnalyticsSummary["topCampaigns"] = [];
  if (topIds.length > 0) {
    const { data: clients } = await supabase
      .from("clients")
      .select("id, name")
      .in(
        "id",
        topIds.map(([id]) => id)
      );

    for (const [id, count] of topIds) {
      const client = clients?.find((c) => c.id === id);
      if (client) {
        topCampaigns.push({ id, name: client.name, count });
      }
    }
  }

  return {
    totalViews,
    totalMessagesGenerated,
    totalMessagesCopied,
    topCampaigns,
  };
}
