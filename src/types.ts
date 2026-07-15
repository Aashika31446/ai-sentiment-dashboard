export interface User {
  id: string;
  email: string;
  name: string;
  role: 'Customer' | 'Manager' | 'Admin';
}

export interface Feedback {
  id: string;
  userId: string;
  userName: string;
  text: string;
  source: 'web_form' | 'voice_recording' | 'csv_upload' | 'pdf_upload' | 'social_media';
  timestamp: string;
  language: string;
  category: 'Product Quality' | 'Customer Service' | 'Shipping' | 'UI/UX' | 'Pricing' | 'General';
  rating: number; // 1-5
  status: 'Pending' | 'Resolved' | 'Escalated';
}

export interface SentimentData {
  feedbackId: string;
  label: 'Positive' | 'Neutral' | 'Negative';
  confidence: number; // 0 to 1
  score: number; // -1 (negative) to +1 (positive)
}

export interface EmotionData {
  feedbackId: string;
  primary: 'Happy' | 'Sad' | 'Angry' | 'Excited' | 'Frustrated' | 'Confused';
  confidence: number;
}

export interface NlpOutput {
  feedbackId: string;
  cleanedText: string;
  tokens: string[];
  stopwordsRemoved: string[];
  namedEntities: { entity: string; type: string }[];
  keywords: string[];
}

export interface AiInsights {
  feedbackId: string;
  summary: string;
  explanation: string;
  rootCause: string;
  suggestedAction: string;
  complaints: string[];
  compliments: string[];
  similarHistoricalFeedbackIds: string[];
}

export interface KnowledgeBaseArticle {
  id: string;
  title: string;
  category: string;
  content: string;
}

export interface SystemLog {
  id: string;
  timestamp: string;
  level: 'INFO' | 'WARNING' | 'ERROR' | 'AI' | 'DB';
  message: string;
}

export interface AppNotification {
  id: string;
  timestamp: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'alert';
  read: boolean;
}

export interface DashboardStats {
  totalReviews: number;
  positivePct: number;
  negativePct: number;
  neutralPct: number;
  averageRating: number;
  csatScore: number; // 0 to 100
}

export interface ModelConfig {
  modelName: string;
  temperature: number;
  thinkingLevel: 'HIGH' | 'LOW' | 'MINIMAL';
}
