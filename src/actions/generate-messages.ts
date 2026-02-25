"use server";

import { z } from "zod";
import { openai } from "@/lib/openai";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type {
  GenerateMessagesOptions,
  GeneratedMessage,
  MessageType,
} from "@/lib/types";
import { trackCampaignEvent } from "@/actions/analytics";

const messagesResponseSchema = z.object({
  messages: z.array(z.string()),
});

function buildPrompt(
  type: MessageType,
  clientContext: string,
  icpContext: string,
  tone: string,
  length: string,
  count: number
): { system: string; user: string } {
  const toneInstruction = `Tone: ${tone}. `;
  const lengthInstruction =
    length === "short" ? "Keep it concise. " : "Allow moderate detail. ";

  const typeInstructions: Record<MessageType, string> = {
    linkedin_opener: `Generate exactly ${count} LinkedIn connection request openers. Each should be 1-2 sentences. Casual-professional tone. No cringe, no "I came across your profile" cliches. Make them feel like a real human wrote them. Reference specific pain points or triggers from the ICP.`,
    cold_email_opener: `Generate exactly ${count} cold email opening lines. Each should be 1-2 lines max. These are the first thing the prospect reads — make them pattern-interrupt, relevant, and impossible to ignore. No "I hope this email finds you well."`,
    full_email: `Generate exactly ${count} complete cold emails. Each should be 90-140 words. Each MUST include a "Subject:" line on the first line, followed by a blank line, then the email body. End with a soft CTA. No generic templates. Reference specific pains and outcomes from the ICP.`,
    objection_rebuttal: `Generate exactly ${count} objection rebuttals. Each should handle a common objection this buyer would raise. Keep them short and conversational — like what a top SDR would say on a call. Don't be defensive. Reframe the objection into a reason to engage.`,
  };

  return {
    system: `You are a senior B2B outbound strategist with 15+ years of experience. You write messages that get replies, not messages that sound like marketing. ${toneInstruction}${lengthInstruction}

You must return valid JSON with exactly this structure:
{ "messages": ["message 1", "message 2", ...] }

Each message should be a complete, ready-to-use string. No numbering, no labels, just the message content.`,
    user: `${typeInstructions[type]}

Client Context:
${clientContext}

ICP Intelligence:
${icpContext}

Return JSON: { "messages": [...] }`,
  };
}

export async function generateMessagesForClient(
  clientId: string,
  options: GenerateMessagesOptions
): Promise<{ messages: GeneratedMessage[]; error?: string }> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { messages: [], error: "Unauthorized" };
  }

  // Fetch client
  const { data: client, error: clientError } = await supabase
    .from("clients")
    .select("*")
    .eq("id", clientId)
    .single();

  if (clientError || !client) {
    return { messages: [], error: "Campaign not found" };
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
    return { messages: [], error: "ICP profile not found. Generate ICP first." };
  }

  const tone = options.tone ?? "professional";
  const length = options.length ?? "short";
  const count = options.count ?? 5;

  const clientContext = `- Company: ${client.name}
- Industry: ${client.industry ?? "N/A"}
- Target Roles: ${client.target_roles ?? "N/A"}
- Company Size: ${client.company_size ?? "N/A"}
- Geography: ${client.geography ?? "N/A"}
- Offer: ${client.offer_description ?? "N/A"}
- Primary Pain: ${client.primary_pain ?? "N/A"}
- Website: ${client.website_url ?? "N/A"}`;

  const icpContext = `- Summary: ${icp.icp_summary ?? "N/A"}
- Urgent Pains: ${JSON.stringify(icp.urgent_pains ?? [])}
- Desired Outcomes: ${JSON.stringify(icp.desired_outcomes ?? [])}
- Current Solutions: ${JSON.stringify(icp.current_solutions ?? [])}
- Common Objections: ${JSON.stringify(icp.objections ?? [])}
- Buying Triggers: ${JSON.stringify(icp.buying_triggers ?? [])}`;

  const { system, user: userPrompt } = buildPrompt(
    options.type,
    clientContext,
    icpContext,
    tone,
    length,
    count
  );

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: userPrompt },
      ],
    });

    const content = completion.choices[0].message.content;
    if (!content) {
      return { messages: [], error: "No response from AI" };
    }

    const parsed = messagesResponseSchema.safeParse(JSON.parse(content));
    if (!parsed.success) {
      return { messages: [], error: "Invalid response format from AI" };
    }

    // Insert each message
    const rows = parsed.data.messages.map((msg) => ({
      client_id: clientId,
      type: options.type,
      content: msg,
      meta: { tone, length, model: "gpt-4o" },
    }));

    const { data: inserted, error: insertError } = await supabase
      .from("generated_messages")
      .insert(rows)
      .select();

    if (insertError) {
      return { messages: [], error: insertError.message };
    }

    await trackCampaignEvent(clientId, "messages_generated", {
      type: options.type,
      count: parsed.data.messages.length,
      tone,
    });

    revalidatePath(`/dashboard/campaign/${clientId}`);
    return { messages: (inserted ?? []) as GeneratedMessage[] };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to generate messages";
    return { messages: [], error: message };
  }
}
