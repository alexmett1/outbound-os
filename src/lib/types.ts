export interface Client {
  id: string;
  user_id: string | null;
  name: string;
  industry: string | null;
  target_roles: string | null;
  company_size: string | null;
  geography: string | null;
  offer_description: string | null;
  primary_pain: string | null;
  website_url: string | null;
  created_at: string;
}

export interface ICPProfile {
  id: string;
  client_id: string;
  icp_summary: string | null;
  urgent_pains: string[];
  desired_outcomes: string[];
  current_solutions: string[];
  objections: string[];
  buying_triggers: string[];
  created_at: string;
}

export interface CampaignWithICP extends Client {
  icp_profiles: ICPProfile[];
}

export interface CampaignFormData {
  name: string;
  industry: string;
  target_roles: string;
  company_size: string;
  geography: string;
  offer_description: string;
  primary_pain: string;
  website_url: string;
}

export interface ICPGenerationResult {
  icp_summary: string;
  urgent_pains: string[];
  desired_outcomes: string[];
  current_solutions: string[];
  common_objections: string[];
  buying_triggers: string[];
}

export type MessageType =
  | "linkedin_opener"
  | "cold_email_opener"
  | "full_email"
  | "objection_rebuttal";

export type MessageStatus =
  | "draft"
  | "copied"
  | "exported"
  | "sent"
  | "replied"
  | "booked"
  | "lost";

export interface GeneratedMessage {
  id: string;
  client_id: string;
  type: MessageType;
  content: string;
  meta: { tone?: string; length?: string; model?: string } | null;
  status: MessageStatus;
  sent_at: string | null;
  reply_at: string | null;
  booked_at: string | null;
  outcome_meta: Record<string, unknown> | null;
  created_at: string;
}

export interface GenerateMessagesOptions {
  type: MessageType;
  tone?: string;
  length?: string;
  count?: number;
}

export interface CampaignAnalytics {
  views7d: number;
  views30d: number;
  messagesGenerated7d: number;
  messagesGenerated30d: number;
  messagesCopied7d: number;
  messagesCopied30d: number;
  exports7d: number;
  exports30d: number;
  messagesSent7d: number;
  messagesSent30d: number;
  replies7d: number;
  replies30d: number;
  booked7d: number;
  booked30d: number;
  replyRate: number;
  bookedRate: number;
  funnel: {
    generated: number;
    sent: number;
    replied: number;
    booked: number;
    lost: number;
    replyRate: number;
    bookedRate: number;
    lossRate: number;
  };
  recentActivity: {
    event_type: string;
    meta: Record<string, unknown> | null;
    created_at: string;
  }[];
  timeSeries: {
    date: string;
    messages_generated: number;
    messages_copied: number;
    campaign_views: number;
  }[];
}

export interface DashboardAnalyticsSummary {
  totalViews: number;
  totalMessagesGenerated: number;
  totalMessagesCopied: number;
  topCampaigns: { id: string; name: string; count: number }[];
}

export interface SimulationScores {
  reply_rate: { low: number; likely: number; high: number };
  spam_risk: number;
  icp_fit: number;
  personalization: number;
  overall: number;
}

export interface SimulationResult {
  id: string;
  client_id: string;
  message_id: string;
  message_type: string;
  scores: SimulationScores;
  reasons: string[];
  suggestions: string[];
  improved_variants: string[];
  created_at: string;
}

export interface OptimizedMessage {
  id: string;
  client_id: string;
  original_message_id: string;
  simulation_id: string | null;
  target_score: number;
  tone: string | null;
  content: string;
  meta: {
    changes: string[];
    why_it_scores_higher: string[];
    predicted_scores: SimulationScores;
  } | null;
  created_at: string;
}
