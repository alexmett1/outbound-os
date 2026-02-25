import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ICPProfile } from "@/lib/types";

interface ICPResultsProps {
  icp: ICPProfile;
}

interface ICPSectionProps {
  title: string;
  items: string[];
  dotColor: string;
}

function ICPSection({ title, items, dotColor }: ICPSectionProps) {
  if (!items || items.length === 0) return null;

  return (
    <Card className="transition-all hover:border-primary/30 hover:shadow-md hover:shadow-primary/5">
      <CardHeader className="pb-3">
        <CardTitle className="border-l-2 border-primary pl-3 text-lg font-semibold">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {items.map((item, index) => (
            <li key={index} className="flex items-start gap-3">
              <span
                className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ring-2 ring-offset-1 ring-offset-card ${dotColor} ring-current/20`}
              />
              <span className="text-sm leading-relaxed text-muted-foreground">
                {item}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

export function ICPResults({ icp }: ICPResultsProps) {
  return (
    <div className="space-y-6">
      <Card className="transition-all hover:border-primary/30 hover:shadow-md hover:shadow-primary/5">
        <CardHeader className="pb-3">
          <CardTitle className="border-l-2 border-primary pl-3 text-lg font-semibold">
            ICP Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
            {icp.icp_summary}
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <ICPSection
          title="Urgent Pains"
          items={icp.urgent_pains}
          dotColor="bg-red-500/80"
        />
        <ICPSection
          title="Desired Outcomes"
          items={icp.desired_outcomes}
          dotColor="bg-emerald-500/80"
        />
        <ICPSection
          title="Current Solutions"
          items={icp.current_solutions}
          dotColor="bg-slate-400/80"
        />
        <ICPSection
          title="Common Objections"
          items={icp.objections}
          dotColor="bg-amber-500/80"
        />
        <ICPSection
          title="Buying Triggers"
          items={icp.buying_triggers}
          dotColor="bg-blue-500/80"
        />
      </div>
    </div>
  );
}
