"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { MessageCard } from "@/components/message-card";
import { useToast } from "@/hooks/use-toast";
import { generateMessagesForClient } from "@/actions/generate-messages";
import type { GeneratedMessage, MessageType } from "@/lib/types";

interface MessagingGeneratorProps {
  clientId: string;
  existingMessages: GeneratedMessage[];
}

const tabConfig: { value: MessageType; label: string }[] = [
  { value: "linkedin_opener", label: "LinkedIn" },
  { value: "cold_email_opener", label: "Email Openers" },
  { value: "full_email", label: "Full Emails" },
  { value: "objection_rebuttal", label: "Objection Rebuttals" },
];

const tones = ["Professional", "Direct", "Friendly", "Edgy"];
const counts = ["3", "5"];

export function MessagingGenerator({
  clientId,
  existingMessages,
}: MessagingGeneratorProps) {
  const [activeTab, setActiveTab] = useState<MessageType>("linkedin_opener");
  const [tone, setTone] = useState("Professional");
  const [count, setCount] = useState("5");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] =
    useState<GeneratedMessage[]>(existingMessages);
  const { toast } = useToast();

  async function handleGenerate() {
    setLoading(true);
    try {
      const result = await generateMessagesForClient(clientId, {
        type: activeTab,
        tone: tone.toLowerCase(),
        count: parseInt(count),
      });

      if (result.error) {
        toast({
          title: "Generation failed",
          description: result.error,
          variant: "destructive",
        });
      } else {
        setMessages((prev) => [...result.messages, ...prev]);
        toast({ title: "Messages generated" });
      }
    } catch {
      toast({
        title: "Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }

  const filteredMessages = messages.filter((m) => m.type === activeTab);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">
          Messaging Generator
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Tone
            </label>
            <Select value={tone} onValueChange={setTone}>
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {tones.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Count
            </label>
            <Select value={count} onValueChange={setCount}>
              <SelectTrigger className="w-[80px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {counts.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as MessageType)}
        >
          <TabsList className="w-full justify-start">
            {tabConfig.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {tabConfig.map((tab) => (
            <TabsContent key={tab.value} value={tab.value} className="mt-4">
              <div className="space-y-4">
                <Button onClick={handleGenerate} disabled={loading}>
                  {loading ? "Generating..." : `Generate ${tab.label}`}
                </Button>

                {loading && (
                  <div className="space-y-3">
                    {Array.from({ length: parseInt(count) }).map((_, i) => (
                      <Skeleton key={i} className="h-20 w-full rounded-lg" />
                    ))}
                  </div>
                )}

                {!loading && filteredMessages.length > 0 && (
                  <div className="space-y-3">
                    {filteredMessages.map((msg) => (
                      <MessageCard key={msg.id} message={msg} />
                    ))}
                  </div>
                )}

                {!loading && filteredMessages.length === 0 && (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No {tab.label.toLowerCase()} generated yet. Click the button
                    above to get started.
                  </p>
                )}
              </div>
            </TabsContent>
          ))}
        </Tabs>

        {messages.length > 0 && (
          <>
            <Separator />
            <p className="text-xs text-muted-foreground">
              {messages.length} message{messages.length !== 1 ? "s" : ""}{" "}
              generated total
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
