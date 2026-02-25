import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { ICPResults } from "@/components/icp-results";
import { MessagingGenerator } from "@/components/messaging-generator";
import { CampaignAnalytics } from "@/components/campaign-analytics";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { CampaignWithICP, GeneratedMessage } from "@/lib/types";
import {
  trackCampaignEvent,
  getCampaignAnalytics,
} from "@/actions/analytics";

export default async function CampaignDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();

  const { data: client } = await supabase
    .from("clients")
    .select("*, icp_profiles(*)")
    .eq("id", params.id)
    .single();

  if (!client) notFound();

  const campaign = client as CampaignWithICP;
  const icp = campaign.icp_profiles?.[0] ?? null;

  // Fire-and-forget view tracking
  trackCampaignEvent(params.id, "campaign_viewed");

  const [{ data: messages }, analytics] = await Promise.all([
    supabase
      .from("generated_messages")
      .select("*")
      .eq("client_id", params.id)
      .order("created_at", { ascending: false }),
    getCampaignAnalytics(params.id),
  ]);

  return (
    <div className="max-w-5xl space-y-8">
      <div className="relative">
        <div className="absolute -inset-x-4 -inset-y-2 rounded-2xl bg-gradient-to-r from-primary/5 via-transparent to-primary/5 dark:from-primary/10 dark:via-transparent dark:to-primary/5" />
        <div className="relative">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight">
              {campaign.name}
            </h1>
            <Badge variant={icp ? "default" : "secondary"}>
              {icp ? "ICP Generated" : "Pending"}
            </Badge>
          </div>
          <p className="mt-1 text-muted-foreground">
            {campaign.industry}
            {campaign.geography && ` \u00B7 ${campaign.geography}`}
          </p>
        </div>
      </div>

      <Card className="transition-all hover:border-primary/30">
        <CardHeader className="pb-3">
          <CardTitle className="border-l-2 border-primary pl-3 text-lg font-semibold">
            Campaign Details
          </CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-1">
              <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Target Roles
              </dt>
              <dd className="text-sm">{campaign.target_roles}</dd>
            </div>
            <div className="space-y-1">
              <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Company Size
              </dt>
              <dd className="text-sm">{campaign.company_size}</dd>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Offer Description
              </dt>
              <dd className="text-sm">{campaign.offer_description}</dd>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Primary Pain Point
              </dt>
              <dd className="text-sm">{campaign.primary_pain}</dd>
            </div>
            {campaign.website_url && (
              <div className="space-y-1">
                <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Website
                </dt>
                <dd className="text-sm text-primary">
                  {campaign.website_url}
                </dd>
              </div>
            )}
          </dl>
        </CardContent>
      </Card>

      <CampaignAnalytics analytics={analytics} />

      {icp ? (
        <>
          <ICPResults icp={icp} />
          <MessagingGenerator
            clientId={campaign.id}
            existingMessages={(messages ?? []) as GeneratedMessage[]}
          />
        </>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">
              ICP intelligence has not been generated yet.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
