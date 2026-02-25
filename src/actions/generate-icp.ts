"use server";

import { openai } from "@/lib/openai";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { CampaignFormData, ICPGenerationResult } from "@/lib/types";
import { trackCampaignEvent } from "@/actions/analytics";

export async function createCampaignAndGenerateICP(formData: CampaignFormData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  // 1. Insert client
  const { data: client, error: clientError } = await supabase
    .from("clients")
    .insert({
      user_id: user.id,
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

  if (clientError) throw new Error(clientError.message);

  // 2. Generate ICP via OpenAI
  const icpResult = await generateICP(formData);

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

  if (icpError) throw new Error(icpError.message);

  await trackCampaignEvent(client.id, "icp_generated");

  revalidatePath("/dashboard");
  redirect(`/dashboard/campaign/${client.id}`);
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
