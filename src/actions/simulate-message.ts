"use server";

import { z } from "zod";
import { openai } from "@/lib/openai";
import { createClient } from "@/lib/supabase/server";
import type { SimulationResult } from "@/lib/types";
import { trackCampaignEvent } from "@/actions/analytics";

const simulationSchema = z.object({
  reply_rate: z.object({
    low: z.number(),
    likely: z.number(),
    high: z.number(),
  }),
  spam_risk: z.number(),
  icp_fit: z.number(),
  personalization: z.number(),
  overall: z.number(),
  reasons: z.array(z.string()),
  improvements: z.array(z.string()),
  improved_variants: z.array(z.string()),
});

export async function simulateMessageConversion(
  clientId: string,
  messageId: string
): Promise<{ simulation: SimulationResult | null; error?: string }> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { simulation: null, error: "Unauthorized" };
  }

  // Fetch client
  const { data: client, error: clientError } = await supabase
    .from("clients")
    .select("*")
    .eq("id", clientId)
    .single();

  if (clientError || !client) {
    return { simulation: null, error: "Campaign not found" };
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
      simulation: null,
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
    return { simulation: null, error: "Message not found" };
  }

  const clientContext = `Company: ${client.name} | Industry: ${client.industry ?? "N/A"} | Roles: ${client.target_roles ?? "N/A"} | Size: ${client.company_size ?? "N/A"} | Geo: ${client.geography ?? "N/A"} | Offer: ${client.offer_description ?? "N/A"} | Pain: ${client.primary_pain ?? "N/A"}`;

  const icpContext = `Pains: ${JSON.stringify(icp.urgent_pains ?? [])} | Outcomes: ${JSON.stringify(icp.desired_outcomes ?? [])} | Objections: ${JSON.stringify(icp.objections ?? [])} | Triggers: ${JSON.stringify(icp.buying_triggers ?? [])}`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `You are a B2B outbound conversion analyst. Evaluate the outbound message below against the target ICP and campaign context. Be critical and precise.

Return JSON:
{
  "reply_rate": { "low": <number 0-100>, "likely": <number 0-100>, "high": <number 0-100> },
  "spam_risk": <number 0-100>,
  "icp_fit": <number 0-100>,
  "personalization": <number 0-100>,
  "overall": <number 0-100>,
  "reasons": ["reason1", "reason2", "reason3"],
  "improvements": ["suggestion1", "suggestion2", "suggestion3"],
  "improved_variants": ["full rewritten message 1", "full rewritten message 2"]
}

Scoring guide:
- reply_rate: estimated % chance the prospect replies (low=pessimistic, likely=realistic, high=optimistic)
- spam_risk: 0=no risk, 100=will be flagged as spam
- icp_fit: how well the message addresses the specific ICP's pains, triggers, and role
- personalization: how tailored vs generic the message feels
- overall: weighted composite score
- reasons: 3 specific reasons explaining the scores
- improvements: 3 actionable suggestions to improve the message
- improved_variants: 2 complete rewritten versions incorporating the improvements`,
        },
        {
          role: "user",
          content: `Message type: ${message.type}
Message: ${message.content}

Campaign: ${clientContext}
ICP: ${icpContext}

Return JSON.`,
        },
      ],
    });

    const content = completion.choices[0].message.content;
    if (!content) {
      return { simulation: null, error: "No response from AI" };
    }

    const parsed = simulationSchema.safeParse(JSON.parse(content));
    if (!parsed.success) {
      return { simulation: null, error: "Invalid response format from AI" };
    }

    const result = parsed.data;

    // Insert simulation
    const { data: inserted, error: insertError } = await supabase
      .from("message_simulations")
      .insert({
        client_id: clientId,
        message_id: messageId,
        message_type: message.type,
        scores: {
          reply_rate: result.reply_rate,
          spam_risk: result.spam_risk,
          icp_fit: result.icp_fit,
          personalization: result.personalization,
          overall: result.overall,
        },
        reasons: result.reasons,
        suggestions: {
          improvements: result.improvements,
          improved_variants: result.improved_variants,
        },
      })
      .select()
      .single();

    if (insertError) {
      return { simulation: null, error: insertError.message };
    }

    await trackCampaignEvent(clientId, "simulation_run", {
      message_type: message.type,
    });

    // Map DB row to SimulationResult
    const simulation: SimulationResult = {
      id: inserted.id,
      client_id: inserted.client_id,
      message_id: inserted.message_id,
      message_type: inserted.message_type,
      scores: inserted.scores,
      reasons: result.reasons,
      suggestions: result.improvements,
      improved_variants: result.improved_variants,
      created_at: inserted.created_at,
    };

    return { simulation };
  } catch (error: unknown) {
    const msg =
      error instanceof Error ? error.message : "Failed to run simulation";
    return { simulation: null, error: msg };
  }
}
