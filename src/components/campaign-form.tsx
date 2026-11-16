"use client";

import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { createCampaignAndGenerateICP } from "@/actions/generate-icp";

const campaignSchema = z.object({
  name: z.string().min(1, "Client name is required"),
  industry: z.string().min(1, "Industry is required"),
  target_roles: z.string().min(1, "Target roles are required"),
  company_size: z.string().min(1, "Company size is required"),
  geography: z.string().min(1, "Geography is required"),
  offer_description: z.string().min(1, "Offer description is required"),
  primary_pain: z.string().min(1, "Primary pain point is required"),
  website_url: z.string().url("Must be a valid URL").or(z.literal("")),
});

type CampaignFormValues = z.infer<typeof campaignSchema>;

const companySizes = [
  "1-10",
  "11-50",
  "51-200",
  "201-1000",
  "1000+",
];

export function CampaignForm() {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const form = useForm<CampaignFormValues>({
    resolver: zodResolver(campaignSchema),
    defaultValues: {
      name: "",
      industry: "",
      target_roles: "",
      company_size: "",
      geography: "",
      offer_description: "",
      primary_pain: "",
      website_url: "",
    },
  });

  async function onSubmit(data: CampaignFormValues) {
    setLoading(true);
    let message: string;
    try {
      const result = await createCampaignAndGenerateICP(data);
      message = result.error;
    } catch (error: unknown) {
      message = error instanceof Error ? error.message : "Failed to generate ICP";
      // Next.js redirect throws a NEXT_REDIRECT error — don't show that as an error
      if (message === "NEXT_REDIRECT") return;
    }
    toast({
      title: "Error",
      description: message,
      variant: "destructive",
    });
    setLoading(false);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Client Information</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Acme Corp" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="industry"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Industry</FormLabel>
                    <FormControl>
                      <Input placeholder="B2B SaaS, FinTech, etc." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="target_roles"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Target Roles</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="VP Sales, CRO, Head of Growth..."
                        rows={2}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="company_size"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company Size</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select company size" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {companySizes.map((size) => (
                          <SelectItem key={size} value={size}>
                            {size} employees
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="geography"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Geography</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="North America, EMEA, etc."
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="offer_description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Offer Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Describe the product/service and its value proposition..."
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="primary_pain"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Primary Pain Point</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="The #1 problem your target buyer faces..."
                        rows={2}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="website_url"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Website URL (optional)</FormLabel>
                    <FormControl>
                      <Input
                        type="url"
                        placeholder="https://acmecorp.com"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button type="submit" className="w-full" disabled={loading}>
                {loading
                  ? "Analyzing Buyer Psychology..."
                  : "Generate ICP Intelligence"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      <Card className="flex items-center justify-center">
        <CardContent className="py-16 text-center">
          {loading ? (
            <div className="space-y-4">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              <p className="text-lg font-medium">
                Analyzing Buyer Psychology...
              </p>
              <p className="text-sm text-muted-foreground">
                Building your strategic ICP profile
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-lg font-medium text-muted-foreground">
                Strategic Preview
              </p>
              <p className="text-sm text-muted-foreground">
                Fill in the client details and generate your ICP intelligence.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
