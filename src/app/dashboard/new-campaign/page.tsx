import { CampaignForm } from "@/components/campaign-form";

export default function NewCampaignPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">New Campaign</h1>
        <p className="mt-1 text-muted-foreground">
          Enter client details to generate ICP intelligence.
        </p>
      </div>
      <CampaignForm />
    </div>
  );
}
