"use server";

import { z } from "zod";
import { openai } from "@/lib/openai";
import { createClient } from "@/lib/supabase/server";
import type { OptimizedMessage } from "@/lib/types";
import { trackCampaignEvent } from "@/actions/analytics";

const optimizeSchema = z.object({
  content: z.string(),
  changes: z.array(z.string()),
  why_it_scores_higher: z.array(z.string()),
  predicted_scores: z.object({
    reply_rate: z.object({
      low: z.number(),
      likely: z.number(),
      high: z.number(),
    }),
    spam_risk: z.number(),
    icp_fit: z.number(),
    personalization: z.number(),
    overall: z.number(),
  }),
});

export async function optimizeMessageToScore(
  clientId: string,
  messageId: string,
  targetScore = 85
): Promise<{ optimized: OptimizedMessage | null; error?: string }> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { optimized: null, error: "Unauthorized" };
  }

  // Fetch client
  const { data: client, error: clientError } = await supabase
    .from("clients")
    .select("*")
    .eq("id", clientId)
    .single();

  if (clientError || !client) {
    return { optimized: null, error: "Campaign not found" };
  }

  // Fetch latest ICP
  const { data: icpRows } = await supabase
    .from("icp_profiles")
    .select("*")
    .eq("client_id", clientId)
    .order("created_at", { ascending: false })
    .limit(1);

  const icp = icpRows?.[0] ?? null;

  if (!icp) {
    return {
      optimized: null,
      error: "ICP profile not found. Generate ICP first.",
    };
  }

  // Fetch message
  const { data: message, error: messageError } = await supabase
    .from("generated_messages")
    .select("*")
    .eq("id", messageId)
    .single();

  if (messageError || !message) {
    return { optimized: null, error: "Message not found" };
  }

  // Fetch latest simulation for this message (optional)
  const { data: simRows } = await supabase
    .from("message_simulations")
    .select("*")
    .eq("message_id", messageId)
    .order("created_at", { ascending: false })
    .limit(1);

  const simulation = simRows?.[0] ?? null;

  const clientContext = `Company: ${client.name} | Industry: ${client.industry ?? "N/A"} | Roles: ${client.target_roles ?? "N/A"} | Size: ${client.company_size ?? "N/A"} | Geo: ${client.geography ?? "N/A"} | Offer: ${client.offer_description ?? "N/A"} | Pain: ${client.primary_pain ?? "N/A"}`;

  const icpContext = `Pains: ${JSON.stringify(icp.urgent_pains ?? [])} | Outcomes: ${JSON.stringify(icp.desired_outcomes ?? [])} | Objections: ${JSON.stringify(icp.objections ?? [])} | Triggers: ${JSON.stringify(icp.buying_triggers ?? [])}`;

  const simulationFeedback = simulation
    ? `\nPrevious simulation scores: overall=${simulation.scores?.overall}, spam_risk=${simulation.scores?.spam_risk}, icp_fit=${simulation.scores?.icp_fit}, personalization=${simulation.scores?.personalization}\nFeedback: ${JSON.stringify(simulation.reasons ?? [])}\nSuggested improvements: ${JSON.stringify(simulation.suggestions?.improvements ?? [])}`
    : "";

  async function callLLM(retryPrompt?: string) {
    const messages = [
      {
        role: "system" as const,
        content: `You are a senior B2B outbound optimization engine. Rewrite the given outbound message to achieve an overall conversion score of ${targetScore}+ out of 100.

Rules:
- Keep the same message type (${message.type}).
- Keep it concise and executive-friendly.
- Inject deep personalization using the campaign context and ICP intelligence (role, industry, pain points, buying triggers).
- Remove any spammy or generic language.
- Add a clear, low-friction CTA.
- Do NOT include subject lines unless the message type is "full_email".

Return STRICT JSON:
{
  "content": "the full rewritten message",
  "changes": ["bullet 1", "bullet 2", ...],
  "why_it_scores_higher": ["bullet 1", "bullet 2", ...],
  "predicted_scores": {
    "reply_rate": { "low": <0-100>, "likely": <0-100>, "high": <0-100> },
    "spam_risk": <0-100>,
    "icp_fit": <0-100>,
    "personalization": <0-100>,
    "overall": <0-100>
  }
}`,
      },
      {
        role: "user" as const,
        content: retryPrompt
          ? retryPrompt
          : `Original message (${message.type}):
${message.content}

Campaign: ${clientContext}
ICP: ${icpContext}${simulationFeedback}

Target score: ${targetScore}+. Return JSON only.`,
      },
    ];

    return openai.chat.completions.create({
      model: "gpt-4o",
      response_format: { type: "json_object" },
      messages,
    });
  }

  try {
    let completion = await callLLM();
    let content = completion.choices[0].message.content;

    if (!content) {
      return { optimized: null, error: "No response from AI" };
    }

    let parsed = optimizeSchema.safeParse(JSON.parse(content));

    // Retry once if validation fails
    if (!parsed.success) {
      completion = await callLLM(
        "Your previous response was not valid JSON matching the required schema. Return JSON only with keys: content, changes, why_it_scores_higher, predicted_scores."
      );
      content = completion.choices[0].message.content;
      if (!content) {
        return { optimized: null, error: "No response from AI on retry" };
      }
      parsed = optimizeSchema.safeParse(JSON.parse(content));
      if (!parsed.success) {
        return { optimized: null, error: "Invalid response format from AI" };
      }
    }

    const result = parsed.data;

    // Insert into optimized_messages
    const { data: inserted, error: insertError } = await supabase
      .from("optimized_messages")
      .insert({
        client_id: clientId,
        original_message_id: messageId,
        simulation_id: simulation?.id ?? null,
        target_score: targetScore,
        tone: message.meta?.tone ?? null,
        content: result.content,
        meta: {
          changes: result.changes,
          why_it_scores_higher: result.why_it_scores_higher,
          predicted_scores: result.predicted_scores,
        },
      })
      .select()
      .single();

    if (insertError) {
      return { optimized: null, error: insertError.message };
    }

    await trackCampaignEvent(clientId, "message_optimized", {
      message_id: messageId,
      targetScore,
      predicted_overall: result.predicted_scores.overall,
    });

    const optimized: OptimizedMessage = {
      id: inserted.id,
      client_id: inserted.client_id,
      original_message_id: inserted.original_message_id,
      simulation_id: inserted.simulation_id,
      target_score: inserted.target_score,
      tone: inserted.tone,
      content: inserted.content,
      meta: inserted.meta,
      created_at: inserted.created_at,
    };

    return { optimized };
  } catch (error: unknown) {
    const msg =
      error instanceof Error ? error.message : "Failed to optimize message";
    return { optimized: null, error: msg };
  }
}
