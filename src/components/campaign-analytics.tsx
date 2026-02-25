"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Eye, MessageSquare, Copy, Upload, Send, Reply, CalendarCheck } from "lucide-react";
import type { CampaignAnalytics as CampaignAnalyticsType } from "@/lib/types";

interface CampaignAnalyticsProps {
  analytics: CampaignAnalyticsType;
}

interface KPICardProps {
  title: string;
  icon: React.ReactNode;
  value7d: number;
  value30d: number;
  subtitle?: string;
}

function KPICard({ title, icon, value7d, value30d, subtitle }: KPICardProps) {
  return (
    <Card className="transition-all hover:border-primary/30">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">{icon}</span>
        </div>
        <div className="mt-3">
          <p className="text-2xl font-bold text-primary">{value7d}</p>
          <p className="text-xs text-muted-foreground">last 7 days</p>
        </div>
        <div className="mt-1">
          <p className="text-xs text-muted-foreground">
            {value30d} last 30 days
          </p>
        </div>
        <p className="mt-2 text-sm font-medium">{title}</p>
        {subtitle && (
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        )}
      </CardContent>
    </Card>
  );
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function eventLabel(eventType: string): string {
  const map: Record<string, string> = {
    campaign_viewed: "Viewed",
    messages_generated: "Generated",
    messages_copied: "Copied",
    message_copied: "Copied",
    message_sent: "Sent",
    message_replied: "Replied",
    meeting_booked: "Booked",
    message_lost: "Lost",
    simulation_run: "Simulated",
    message_optimized: "Optimized",
    sequence_exported: "Exported",
  };
  return map[eventType] ?? eventType;
}

function eventColor(eventType: string): string {
  const map: Record<string, string> = {
    campaign_viewed: "bg-secondary text-muted-foreground",
    messages_generated: "bg-primary/10 text-primary",
    messages_copied: "bg-blue-500/10 text-blue-500",
    message_copied: "bg-blue-500/10 text-blue-500",
    message_sent: "bg-amber-500/10 text-amber-500",
    message_replied: "bg-emerald-500/10 text-emerald-500",
    meeting_booked: "bg-primary/10 text-primary",
    message_lost: "bg-red-500/10 text-red-500",
    simulation_run: "bg-violet-500/10 text-violet-500",
    message_optimized: "bg-violet-500/10 text-violet-500",
  };
  return map[eventType] ?? "bg-secondary text-muted-foreground";
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function CampaignAnalytics({ analytics }: CampaignAnalyticsProps) {
  const chartData = analytics.timeSeries.map((d) => ({
    ...d,
    date: formatDate(d.date),
  }));

  const hasChartData = analytics.timeSeries.some(
    (d) =>
      d.messages_generated > 0 || d.messages_copied > 0 || d.campaign_views > 0
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Campaign Views"
          icon={<Eye className="h-4 w-4" />}
          value7d={analytics.views7d}
          value30d={analytics.views30d}
        />
        <KPICard
          title="Messages Generated"
          icon={<MessageSquare className="h-4 w-4" />}
          value7d={analytics.messagesGenerated7d}
          value30d={analytics.messagesGenerated30d}
        />
        <KPICard
          title="Messages Copied"
          icon={<Copy className="h-4 w-4" />}
          value7d={analytics.messagesCopied7d}
          value30d={analytics.messagesCopied30d}
        />
        <KPICard
          title="Exports"
          icon={<Upload className="h-4 w-4" />}
          value7d={analytics.exports7d}
          value30d={analytics.exports30d}
        />
        <KPICard
          title="Messages Sent"
          icon={<Send className="h-4 w-4" />}
          value7d={analytics.messagesSent7d}
          value30d={analytics.messagesSent30d}
        />
        <KPICard
          title="Replies"
          icon={<Reply className="h-4 w-4" />}
          value7d={analytics.replies7d}
          value30d={analytics.replies30d}
          subtitle={analytics.replyRate > 0 ? `${analytics.replyRate}% reply rate` : undefined}
        />
        <KPICard
          title="Meetings Booked"
          icon={<CalendarCheck className="h-4 w-4" />}
          value7d={analytics.booked7d}
          value30d={analytics.booked30d}
          subtitle={analytics.bookedRate > 0 ? `${analytics.bookedRate}% booked rate` : undefined}
        />
      </div>

      {/* Conversion Funnel */}
      {analytics.funnel.generated > 0 && (
        <Card className="transition-all hover:border-primary/30">
          <CardHeader className="pb-2">
            <CardTitle className="border-l-2 border-primary pl-3 text-lg font-semibold">
              Conversion Funnel
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { label: "Generated", count: analytics.funnel.generated, color: "bg-primary", pct: 100 },
                { label: "Sent", count: analytics.funnel.sent, color: "bg-amber-500", pct: analytics.funnel.generated > 0 ? Math.round((analytics.funnel.sent / analytics.funnel.generated) * 100) : 0 },
                { label: "Replied", count: analytics.funnel.replied, color: "bg-emerald-500", pct: analytics.funnel.sent > 0 ? Math.round((analytics.funnel.replied / analytics.funnel.sent) * 100) : 0 },
                { label: "Booked", count: analytics.funnel.booked, color: "bg-blue-500", pct: analytics.funnel.sent > 0 ? Math.round((analytics.funnel.booked / analytics.funnel.sent) * 100) : 0 },
              ].map((stage) => (
                <div key={stage.label} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{stage.label}</span>
                    <span className="text-muted-foreground">
                      {stage.count}
                      {stage.label !== "Generated" && (
                        <span className="ml-1 text-xs">({stage.pct}%)</span>
                      )}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className={`h-full rounded-full transition-all ${stage.color}`}
                      style={{
                        width: `${analytics.funnel.generated > 0 ? Math.max((stage.count / analytics.funnel.generated) * 100, stage.count > 0 ? 4 : 0) : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
              {analytics.funnel.lost > 0 && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-red-500">Lost</span>
                    <span className="text-muted-foreground">
                      {analytics.funnel.lost}
                      <span className="ml-1 text-xs">({analytics.funnel.lossRate}%)</span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full bg-red-500 transition-all"
                      style={{
                        width: `${analytics.funnel.generated > 0 ? Math.max((analytics.funnel.lost / analytics.funnel.generated) * 100, 4) : 0}%`,
                      }}
                    />
                  </div>
                </div>
              )}
              <div className="flex gap-4 pt-2 text-xs text-muted-foreground">
                {analytics.funnel.replyRate > 0 && (
                  <span>Reply rate: <span className="font-medium text-emerald-500">{analytics.funnel.replyRate}%</span></span>
                )}
                {analytics.funnel.bookedRate > 0 && (
                  <span>Booked rate: <span className="font-medium text-blue-500">{analytics.funnel.bookedRate}%</span></span>
                )}
                {analytics.funnel.lossRate > 0 && (
                  <span>Loss rate: <span className="font-medium text-red-500">{analytics.funnel.lossRate}%</span></span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Activity */}
      {analytics.recentActivity.length > 0 && (
        <Card className="transition-all hover:border-primary/30">
          <CardHeader className="pb-2">
            <CardTitle className="border-l-2 border-primary pl-3 text-lg font-semibold">
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {analytics.recentActivity.map((event, i) => {
                const label = eventLabel(event.event_type);
                const color = eventColor(event.event_type);
                const ago = timeAgo(event.created_at);
                return (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors hover:bg-secondary/50"
                  >
                    <div className="flex items-center gap-2">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${color}`}>
                        {label}
                      </span>
                      {typeof event.meta?.message_type === "string" && (
                        <span className="text-xs text-muted-foreground">
                          {event.meta.message_type.replace(/_/g, " ")}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">{ago}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {hasChartData && (
        <Card className="transition-all hover:border-primary/30">
          <CardHeader className="pb-2">
            <CardTitle className="border-l-2 border-primary pl-3 text-lg font-semibold">
              Activity — Last 14 Days
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="gradPurple"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="hsl(270, 80%, 65%)"
                        stopOpacity={0.3}
                      />
                      <stop
                        offset="95%"
                        stopColor="hsl(270, 80%, 65%)"
                        stopOpacity={0}
                      />
                    </linearGradient>
                    <linearGradient
                      id="gradEmerald"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="hsl(160, 60%, 50%)"
                        stopOpacity={0.3}
                      />
                      <stop
                        offset="95%"
                        stopColor="hsl(160, 60%, 50%)"
                        stopOpacity={0}
                      />
                    </linearGradient>
                    <linearGradient
                      id="gradBlue"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="hsl(217, 91%, 60%)"
                        stopOpacity={0.3}
                      />
                      <stop
                        offset="95%"
                        stopColor="hsl(217, 91%, 60%)"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(220, 10%, 20%)"
                    strokeOpacity={0.3}
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11 }}
                    stroke="hsl(215, 15%, 55%)"
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    stroke="hsl(215, 15%, 55%)"
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(220, 10%, 8%)",
                      border: "1px solid hsl(220, 10%, 16%)",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                    labelStyle={{ color: "hsl(210, 20%, 95%)" }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="messages_generated"
                    name="Generated"
                    stroke="hsl(270, 80%, 65%)"
                    fill="url(#gradPurple)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="messages_copied"
                    name="Copied"
                    stroke="hsl(160, 60%, 50%)"
                    fill="url(#gradEmerald)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="campaign_views"
                    name="Views"
                    stroke="hsl(217, 91%, 60%)"
                    fill="url(#gradBlue)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
