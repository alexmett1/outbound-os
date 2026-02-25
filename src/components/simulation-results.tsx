"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { optimizeMessageToScore } from "@/actions/optimize-message";
import { useToast } from "@/hooks/use-toast";
import type { SimulationResult, OptimizedMessage } from "@/lib/types";

function scoreColor(score: number): string {
  if (score >= 70) return "text-emerald-500";
  if (score >= 40) return "text-amber-500";
  return "text-red-500";
}

function scoreBg(score: number): string {
  if (score >= 70) return "bg-emerald-500/10 border-emerald-500/20";
  if (score >= 40) return "bg-amber-500/10 border-amber-500/20";
  return "bg-red-500/10 border-red-500/20";
}

function spamColor(score: number): string {
  if (score <= 30) return "text-emerald-500";
  if (score <= 60) return "text-amber-500";
  return "text-red-500";
}

function spamBg(score: number): string {
  if (score <= 30) return "bg-emerald-500/10 border-emerald-500/20";
  if (score <= 60) return "bg-amber-500/10 border-amber-500/20";
  return "bg-red-500/10 border-red-500/20";
}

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

function VariantCard({ content, label }: { content: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Card className="group transition-all hover:border-primary/30">
      <CardContent className="p-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </span>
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
        <p className="whitespace-pre-wrap text-sm leading-relaxed">{content}</p>
      </CardContent>
    </Card>
  );
}

function ScoreGrid({
  scores,
}: {
  scores: { spam_risk: number; icp_fit: number; personalization: number };
}) {
  return (
    <div className="grid grid-cols-3 gap-2">
      <div
        className={`rounded-lg border p-3 text-center ${spamBg(scores.spam_risk)}`}
      >
        <p className={`text-lg font-bold ${spamColor(scores.spam_risk)}`}>
          {scores.spam_risk}
        </p>
        <p className="text-xs text-muted-foreground">Spam Risk</p>
      </div>
      <div
        className={`rounded-lg border p-3 text-center ${scoreBg(scores.icp_fit)}`}
      >
        <p className={`text-lg font-bold ${scoreColor(scores.icp_fit)}`}>
          {scores.icp_fit}
        </p>
        <p className="text-xs text-muted-foreground">ICP Fit</p>
      </div>
      <div
        className={`rounded-lg border p-3 text-center ${scoreBg(scores.personalization)}`}
      >
        <p
          className={`text-lg font-bold ${scoreColor(scores.personalization)}`}
        >
          {scores.personalization}
        </p>
        <p className="text-xs text-muted-foreground">Personalization</p>
      </div>
    </div>
  );
}

function OptimizedResults({ optimized }: { optimized: OptimizedMessage }) {
  const meta = optimized.meta;
  if (!meta) return null;

  const { predicted_scores } = meta;

  return (
    <div className="space-y-4">
      <Separator />

      {/* Predicted Overall Score */}
      <div className="flex items-center gap-3">
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl border ${scoreBg(predicted_scores.overall)}`}
        >
          <span
            className={`text-lg font-bold ${scoreColor(predicted_scores.overall)}`}
          >
            {predicted_scores.overall}
          </span>
        </div>
        <div>
          <p className="text-sm font-semibold">Predicted Score</p>
          <p className="text-xs text-muted-foreground">
            Reply rate: {predicted_scores.reply_rate.low}% –{" "}
            {predicted_scores.reply_rate.likely}% –{" "}
            {predicted_scores.reply_rate.high}%
          </p>
        </div>
      </div>

      <ScoreGrid scores={predicted_scores} />

      {/* Optimized Version */}
      <VariantCard content={optimized.content} label="Optimized Version" />

      {/* What Changed */}
      {meta.changes.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            What Changed
          </p>
          <ul className="space-y-1">
            {meta.changes.map((change, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-500" />
                {change}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Why It Scores Higher */}
      {meta.why_it_scores_higher.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Why It Scores Higher
          </p>
          <ul className="space-y-1">
            {meta.why_it_scores_higher.map((reason, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-emerald-500" />
                {reason}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

interface SimulationResultsProps {
  simulation: SimulationResult;
}

export function SimulationResults({ simulation }: SimulationResultsProps) {
  const { scores, reasons, suggestions, improved_variants } = simulation;
  const [optimizing, setOptimizing] = useState(false);
  const [optimized, setOptimized] = useState<OptimizedMessage | null>(null);
  const { toast } = useToast();

  async function handleOptimize() {
    setOptimizing(true);
    try {
      const result = await optimizeMessageToScore(
        simulation.client_id,
        simulation.message_id
      );

      if (result.error) {
        toast({
          title: "Optimization failed",
          description: result.error,
          variant: "destructive",
        });
      } else if (result.optimized) {
        setOptimized(result.optimized);
      }
    } catch {
      toast({
        title: "Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setOptimizing(false);
    }
  }

  return (
    <div className="space-y-4 border-t border-border/50 pt-4">
      {/* Overall Score */}
      <div className="flex items-center gap-3">
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl border ${scoreBg(scores.overall)}`}
        >
          <span className={`text-lg font-bold ${scoreColor(scores.overall)}`}>
            {scores.overall}
          </span>
        </div>
        <div>
          <p className="text-sm font-semibold">Overall Score</p>
          <p className="text-xs text-muted-foreground">
            Reply rate: {scores.reply_rate.low}% – {scores.reply_rate.likely}% –{" "}
            {scores.reply_rate.high}%
          </p>
        </div>
      </div>

      {/* Score Cards */}
      <ScoreGrid scores={scores} />

      {/* Reasons */}
      {reasons.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Analysis
          </p>
          <ul className="space-y-1">
            {reasons.map((reason, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-primary" />
                {reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Improvements */}
      {suggestions.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Improvements
          </p>
          <ul className="space-y-1">
            {suggestions.map((suggestion, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-emerald-500" />
                {suggestion}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Improved Variants */}
      {improved_variants.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Improved Variants
          </p>
          {improved_variants.map((variant, i) => (
            <VariantCard
              key={i}
              content={variant}
              label={`Variant ${i + 1}`}
            />
          ))}
        </div>
      )}

      {/* Auto-Optimize Button */}
      {!optimized && (
        <Button
          onClick={handleOptimize}
          disabled={optimizing}
          className="w-full"
          variant="default"
        >
          {optimizing ? (
            <span className="flex items-center gap-2">
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Optimizing...
            </span>
          ) : (
            "Auto-Optimize (85+)"
          )}
        </Button>
      )}

      {/* Optimize Loading */}
      {optimizing && (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full rounded-lg" />
          <div className="grid grid-cols-3 gap-2">
            <Skeleton className="h-16 rounded-lg" />
            <Skeleton className="h-16 rounded-lg" />
            <Skeleton className="h-16 rounded-lg" />
          </div>
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
      )}

      {/* Optimized Results */}
      {optimized && <OptimizedResults optimized={optimized} />}
    </div>
  );
}
