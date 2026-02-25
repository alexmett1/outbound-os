import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { CampaignWithICP } from "@/lib/types";

interface CampaignCardProps {
  client: CampaignWithICP;
}

export function CampaignCard({ client }: CampaignCardProps) {
  const hasICP = client.icp_profiles && client.icp_profiles.length > 0;

  return (
    <Link href={`/dashboard/campaign/${client.id}`}>
      <Card className="transition-all duration-200 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10">
        <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
          <CardTitle className="text-base font-semibold">
            {client.name}
          </CardTitle>
          <Badge variant={hasICP ? "default" : "secondary"}>
            {hasICP ? "ICP Generated" : "Pending"}
          </Badge>
        </CardHeader>
        <CardContent>
          <div className="space-y-1 text-sm text-muted-foreground">
            {client.industry && <p>{client.industry}</p>}
            {client.geography && <p>{client.geography}</p>}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
