import { createClient } from "@/lib/supabase/server";
import { CampaignCard } from "@/components/campaign-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Eye, MessageSquare, Copy } from "lucide-react";
import Link from "next/link";
import type { CampaignWithICP } from "@/lib/types";
import { getUserAnalyticsSummary } from "@/actions/analytics";

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: clients }, summary] = await Promise.all([
    supabase
      .from("clients")
      .select("*, icp_profiles(*)")
      .eq("user_id", user!.id)
      .order("created_at", { ascending: false }),
    getUserAnalyticsSummary(),
  ]);

  const campaigns = (clients ?? []) as CampaignWithICP[];

  const hasActivity =
    summary.totalViews > 0 ||
    summary.totalMessagesGenerated > 0 ||
    summary.totalMessagesCopied > 0;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Campaigns</h1>
          <p className="mt-1 text-muted-foreground">
            Manage your outbound campaigns and ICP intelligence.
          </p>
        </div>
        <Link href="/dashboard/new-campaign">
          <Button>New Campaign</Button>
        </Link>
      </div>

      {hasActivity && (
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground">
            Last 7 days
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="transition-all hover:border-primary/30">
              <CardContent className="flex items-center gap-3 p-4">
                <Eye className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xl font-bold text-primary">
                    {summary.totalViews}
                  </p>
                  <p className="text-xs text-muted-foreground">Views</p>
                </div>
              </CardContent>
            </Card>
            <Card className="transition-all hover:border-primary/30">
              <CardContent className="flex items-center gap-3 p-4">
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xl font-bold text-primary">
                    {summary.totalMessagesGenerated}
                  </p>
                  <p className="text-xs text-muted-foreground">Generated</p>
                </div>
              </CardContent>
            </Card>
            <Card className="transition-all hover:border-primary/30">
              <CardContent className="flex items-center gap-3 p-4">
                <Copy className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xl font-bold text-primary">
                    {summary.totalMessagesCopied}
                  </p>
                  <p className="text-xs text-muted-foreground">Copied</p>
                </div>
              </CardContent>
            </Card>
          </div>
          {summary.topCampaigns.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Top:</span>
              {summary.topCampaigns.map((c, i) => (
                <Link
                  key={c.id}
                  href={`/dashboard/campaign/${c.id}`}
                  className="text-primary hover:underline"
                >
                  {c.name}
                  {i < summary.topCampaigns.length - 1 ? "," : ""}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {campaigns.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {campaigns.map((client) => (
            <CampaignCard key={client.id} client={client} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-16">
          <p className="text-lg font-medium text-muted-foreground">
            No campaigns yet
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Create your first campaign to get started.
          </p>
          <Link href="/dashboard/new-campaign" className="mt-4">
            <Button variant="secondary">Create Campaign</Button>
          </Link>
        </div>
      )}
    </div>
  );
}
