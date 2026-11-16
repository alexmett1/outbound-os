"use server";

import { openai } from "@/lib/openai";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { CampaignFormData, ICPGenerationResult } from "@/lib/types";
import { trackCampaignEvent } from "@/actions/analytics";

// Errors are returned rather than thrown: in production Next.js replaces thrown
// server-action errors with a generic message, which hid the real cause.
export async function createCampaignAndGenerateICP(
  formData: CampaignFormData
): Promise<{ error: string }> {
  let clientId: string;

  try {
    const supabase = createClient();

    // 1. Generate ICP first, so an AI failure doesn't leave a half-created campaign
    let icpResult: ICPGenerationResult;
    try {
      icpResult = await generateICP(formData);
    } catch (error: unknown) {
      return {
        error: `AI generation failed: ${error instanceof Error ? error.message : "unknown error"}`,
      };
    }

    // 2. Insert client
    const { data: client, error: clientError } = await supabase
      .from("clients")
      .insert({
        name: formData.name,
        industry: formData.industry,
        target_roles: formData.target_roles,
        company_size: formData.company_size,
        geography: formData.geography,
        offer_description: formData.offer_description,
        primary_pain: formData.primary_pain,
        website_url: formData.website_url || null,
      })
      .select()
      .single();

    if (clientError) return { error: describeDbError(clientError.message) };

    // 3. Insert ICP profile
    const { error: icpError } = await supabase.from("icp_profiles").insert({
      client_id: client.id,
      icp_summary: icpResult.icp_summary,
      urgent_pains: icpResult.urgent_pains,
      desired_outcomes: icpResult.desired_outcomes,
      current_solutions: icpResult.current_solutions,
      objections: icpResult.common_objections,
      buying_triggers: icpResult.buying_triggers,
    });

    if (icpError) return { error: describeDbError(icpError.message) };

    await trackCampaignEvent(client.id, "icp_generated");
    clientId = client.id;
  } catch (error: unknown) {
    return {
      error: error instanceof Error ? error.message : "Failed to generate ICP",
    };
  }

  revalidatePath("/dashboard");
  redirect(`/dashboard/campaign/${clientId}`);
}

function describeDbError(message: string): string {
  if (/fetch failed|ENOTFOUND|getaddrinfo/i.test(message)) {
    return "Could not reach the database. Check that the Supabase project is running and NEXT_PUBLIC_SUPABASE_URL is correct.";
  }
  if (/row-level security/i.test(message)) {
    return "The database refused the save. Run supabase/public-access-migration.sql in the Supabase SQL Editor.";
  }
  return `Database error: ${message}`;
}

async function generateICP(
  formData: CampaignFormData
): Promise<ICPGenerationResult> {
  const completion = await openai.chat.completions.create({
    model: "gpt-4o",
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: `You are a senior B2B outbound strategist with 15+ years of experience building outbound systems for agencies and SaaS companies. You think like a CRO, not a copywriter. Avoid generic language. Focus on measurable outcomes and psychological sequencing. Always return structured JSON.

Return a JSON object with exactly these keys:
- "icp_summary": A 2-3 paragraph strategic summary of the ideal customer profile
- "urgent_pains": An array of 4-6 specific, urgent pain points the target buyer experiences
- "desired_outcomes": An array of 4-6 outcomes the buyer actively wants to achieve
- "current_solutions": An array of 3-5 solutions the buyer is likely using today and their shortcomings
- "common_objections": An array of 4-6 common objections this buyer will raise during outreach
- "buying_triggers": An array of 4-6 events or signals that indicate the buyer is ready to purchase

Be specific, not generic. Reference the industry, company size, and roles provided. Write as if briefing a sales development team.`,
      },
      {
        role: "user",
        content: `Using the client information below, build a strategic Ideal Customer Profile.

Client Information:
- Client Name: ${formData.name}
- Industry: ${formData.industry}
- Target Roles: ${formData.target_roles}
- Company Size: ${formData.company_size}
- Geography: ${formData.geography}
- Offer Description: ${formData.offer_description}
- Primary Pain Point: ${formData.primary_pain}
- Website: ${formData.website_url || "Not provided"}`,
      },
    ],
  });

  const content = completion.choices[0].message.content;
  if (!content) throw new Error("No response from OpenAI");

  return JSON.parse(content) as ICPGenerationResult;
}
