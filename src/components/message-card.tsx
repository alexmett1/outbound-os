"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SimulationResults } from "@/components/simulation-results";
import { simulateMessageConversion } from "@/actions/simulate-message";
import { updateMessageStatus } from "@/actions/update-message-status";
import { useToast } from "@/hooks/use-toast";
import type { GeneratedMessage, MessageStatus, SimulationResult } from "@/lib/types";
import { trackCampaignEvent } from "@/actions/analytics";

interface MessageCardProps {
  message: GeneratedMessage;
}

const statusOptions: { value: MessageStatus; label: string; color: string }[] = [
  { value: "draft", label: "Draft", color: "text-muted-foreground" },
  { value: "copied", label: "Copied", color: "text-blue-500" },
  { value: "exported", label: "Exported", color: "text-violet-500" },
  { value: "sent", label: "Sent", color: "text-amber-500" },
  { value: "replied", label: "Replied", color: "text-emerald-500" },
  { value: "booked", label: "Booked", color: "text-primary" },
  { value: "lost", label: "Lost", color: "text-red-500" },
];

function CopyIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function SimulateIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function getLastUpdated(message: GeneratedMessage): string | null {
  const timestamps = [
    { label: "Booked", ts: message.booked_at },
    { label: "Replied", ts: message.reply_at },
    { label: "Sent", ts: message.sent_at },
  ];
  for (const { label, ts } of timestamps) {
    if (ts) {
      const diff = Date.now() - new Date(ts).getTime();
      const mins = Math.floor(diff / 60000);
      if (mins < 1) return `${label} just now`;
      if (mins < 60) return `${label} ${mins}m ago`;
      const hrs = Math.floor(mins / 60);
      if (hrs < 24) return `${label} ${hrs}h ago`;
      const days = Math.floor(hrs / 24);
      return `${label} ${days}d ago`;
    }
  }
  return null;
}

export function MessageCard({ message }: MessageCardProps) {
  const [copied, setCopied] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [simulation, setSimulation] = useState<SimulationResult | null>(null);
  const [showSimulation, setShowSimulation] = useState(true);
  const [status, setStatus] = useState<MessageStatus>(message.status ?? "draft");
  const { toast } = useToast();

  async function handleCopy() {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    trackCampaignEvent(message.client_id, "messages_copied", {
      type: message.type,
    });
  }

  async function handleSimulate() {
    if (simulation) {
      setShowSimulation(!showSimulation);
      return;
    }

    setSimulating(true);
    try {
      const result = await simulateMessageConversion(
        message.client_id,
        message.id
      );

      if (result.error) {
        toast({
          title: "Simulation failed",
          description: result.error,
          variant: "destructive",
        });
      } else if (result.simulation) {
        setSimulation(result.simulation);
        setShowSimulation(true);
      }
    } catch {
      toast({
        title: "Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSimulating(false);
    }
  }

  async function handleStatusChange(newStatus: MessageStatus) {
    const prev = status;
    setStatus(newStatus);

    const result = await updateMessageStatus(message.id, newStatus, prev);
    if (!result.success) {
      setStatus(prev);
      toast({
        title: "Update failed",
        description: result.error ?? "Could not update status",
        variant: "destructive",
      });
    }
  }

  const currentStatusOption = statusOptions.find((s) => s.value === status);

  return (
    <Card className="group transition-all hover:border-primary/30 hover:shadow-md hover:shadow-primary/5">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <p className="whitespace-pre-wrap text-sm leading-relaxed">
            {message.content}
          </p>
          <div className="flex flex-shrink-0 gap-1">
            <Button
              variant="ghost"
              size="sm"
              className={`h-7 w-7 px-0 transition-opacity ${
                simulation
                  ? "opacity-100"
                  : "opacity-0 group-hover:opacity-100"
              } ${simulation && showSimulation ? "text-primary" : ""}`}
              onClick={handleSimulate}
              disabled={simulating}
              title={simulation ? "Toggle simulation" : "Simulate conversion"}
            >
              {simulating ? (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              ) : (
                <SimulateIcon />
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 px-0 opacity-0 transition-opacity group-hover:opacity-100"
              onClick={handleCopy}
            >
              {copied ? (
                <CheckIcon className="text-emerald-500" />
              ) : (
                <CopyIcon />
              )}
            </Button>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          {message.meta?.tone && (
            <span className="rounded-full bg-secondary px-2 py-0.5">
              {message.meta.tone}
            </span>
          )}
          <span>
            {new Date(message.created_at).toLocaleDateString()}
          </span>
          <Select
            value={status}
            onValueChange={(v) => handleStatusChange(v as MessageStatus)}
          >
            <SelectTrigger className={`h-6 w-[100px] border-none bg-secondary/50 px-2 text-xs ${currentStatusOption?.color ?? ""}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statusOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  <span className={opt.color}>{opt.label}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {getLastUpdated(message) && (
            <span className="text-muted-foreground/70">
              {getLastUpdated(message)}
            </span>
          )}
        </div>

        {/* Simulation Loading */}
        {simulating && (
          <div className="mt-4 space-y-3 border-t border-border/50 pt-4">
            <div className="flex items-center gap-3">
              <Skeleton className="h-12 w-12 rounded-xl" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-40" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Skeleton className="h-16 rounded-lg" />
              <Skeleton className="h-16 rounded-lg" />
              <Skeleton className="h-16 rounded-lg" />
            </div>
            <Skeleton className="h-20 w-full" />
          </div>
        )}

        {/* Simulation Results */}
        {simulation && showSimulation && !simulating && (
          <SimulationResults simulation={simulation} />
        )}
      </CardContent>
    </Card>
  );
}
