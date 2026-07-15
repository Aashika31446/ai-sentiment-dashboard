import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import {
  User,
  Feedback,
  SentimentData,
  EmotionData,
  NlpOutput,
  AiInsights,
  KnowledgeBaseArticle,
  SystemLog,
  AppNotification,
  ModelConfig
} from "./src/types";

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// Lazy Gemini API Client Initialization
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key === "MY_GEMINI_API_KEY" || key.trim() === "") {
      return null;
    }
    try {
      aiClient = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    } catch (err) {
      console.error("Failed to initialize GoogleGenAI client:", err);
      return null;
    }
  }
  return aiClient;
}

// In-Memory Database State
let currentUser: User | null = null;

interface PendingOtp {
  email: string;
  code: string;
  role: 'Customer' | 'Manager' | 'Admin';
  expiresAt: number;
}
let pendingOtps: PendingOtp[] = [];

let modelConfig: ModelConfig = {
  modelName: "gemini-3.5-flash",
  temperature: 0.2,
  thinkingLevel: "LOW",
};

let logs: SystemLog[] = [
  { id: "l-1", timestamp: new Date(Date.now() - 3600000 * 3).toISOString(), level: "INFO", message: "Sentiment Analysis Engine initialized successfully." },
  { id: "l-2", timestamp: new Date(Date.now() - 3600000 * 3).toISOString(), level: "DB", message: "In-memory mock Vector database and SQLite emulator synchronized." },
  { id: "l-3", timestamp: new Date(Date.now() - 3600000 * 2.5).toISOString(), level: "INFO", message: "Default Knowledge Base articles loaded (4 resources ready for RAG query)." }
];

function addLog(level: 'INFO' | 'WARNING' | 'ERROR' | 'AI' | 'DB', message: string) {
  const log: SystemLog = {
    id: `l-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    timestamp: new Date().toISOString(),
    level,
    message,
  };
  logs.push(log);
  if (logs.length > 200) logs.shift(); // Keep logs buffer bounded
  console.log(`[${level}] ${message}`);
}

let knowledgeBase: KnowledgeBaseArticle[] = [
  {
    id: "kb-1",
    title: "Handling Late Shipping & Delay Compensation",
    category: "Shipping",
    content: "When a customer complains about shipping or transit delays: \n1. Offer sincere apologies and trace the tracking number immediately.\n2. If delay is > 3 days, offer a $15 discount coupon or full shipping fee refund.\n3. Escalate package tracer to logistics manager if delivery status is stuck for > 5 days.\n4. Draft a polite, reassuring reply: 'We deeply regret the delay in your shipment. We have refunded your shipping fee and are tracking the package closely...'"
  },
  {
    id: "kb-2",
    title: "App Crash, Technical Glitch, or Sign-In Errors",
    category: "UI/UX",
    content: "For users reporting software failures, UI glitches, or crashes:\n1. Instruct the user to clear browser cache/cookies or try incognito mode.\n2. Advise checking their browser version (recommend Chrome/Safari) and disabling aggressive adblockers.\n3. If it is a persistent backend error, create a priority support ticket for the Engineering team with client device details.\n4. Compensate with 1 month free Premium tier subscription for prolonged downtime."
  },
  {
    id: "kb-3",
    title: "Customer Support Escalation & Angry Tone Management",
    category: "Customer Service",
    content: "When handling critical complaints or highly frustrated/angry customers:\n1. Never argue or use dry, robotic automated responses.\n2. Validate their emotions immediately: 'I understand how frustrating it must be to experience this...'\n3. Provide a direct human email contact (support-escalations@enterprise.com) or transfer to a live representative.\n4. Follow up with them personally within 24 hours to ensure resolution."
  },
  {
    id: "kb-4",
    title: "Pricing Complaints & Subscription Plan Questions",
    category: "Pricing",
    content: "For concerns regarding subscription pricing, billing errors, or premium value:\n1. Clearly outline the features included in their plan (compare Basic vs. Pro tier).\n2. If a billing issue occurs, assure them refunds are processed within 3-5 business days.\n3. Suggest the annual billing option (saves 20%) to address budget sensitivity.\n4. Provide feedback details to the Product Pricing committee."
  }
];

let notifications: AppNotification[] = [
  {
    id: "n-1",
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    title: "Critical Negative Feedback Alert",
    message: "High priority warning: Negative review received about Pricing ('Subscription costs are way too high'). Confidence 98%.",
    type: "alert",
    read: false,
  },
  {
    id: "n-2",
    timestamp: new Date(Date.now() - 1800000).toISOString(),
    title: "Weekly Summary Generated",
    message: "The AI Weekly sentiment report for July 2026 is ready for review.",
    type: "info",
    read: true,
  }
];

// In-Memory collections for feedback, sentiments, emotions, NLP outputs, and AI insights.
let feedbacks: Feedback[] = [
  {
    id: "f-1",
    userId: "cust-1",
    userName: "Alex Rivera",
    text: "The checkout process was super smooth and easy to use. Delivery arrived a day earlier than expected! Awesome service.",
    source: "web_form",
    timestamp: new Date(Date.now() - 3600000 * 24).toISOString(),
    language: "en",
    category: "Shipping",
    rating: 5,
    status: "Resolved"
  },
  {
    id: "f-2",
    userId: "cust-2",
    userName: "Michael Chen",
    text: "I am extremely angry. The new subscription pricing is ridiculous and way too expensive! I will be cancelling my plan immediately unless I get a discount.",
    source: "web_form",
    timestamp: new Date(Date.now() - 3600000 * 18).toISOString(),
    language: "en",
    category: "Pricing",
    rating: 1,
    status: "Pending"
  },
  {
    id: "f-3",
    userId: "cust-3",
    userName: "Elena Petrova",
    text: "The application crashed twice while I was trying to save my template. It is very annoying to lose my progress like this. Fix this bug!",
    source: "voice_recording",
    timestamp: new Date(Date.now() - 3600000 * 12).toISOString(),
    language: "en",
    category: "UI/UX",
    rating: 2,
    status: "Escalated"
  },
  {
    id: "f-4",
    userId: "cust-4",
    userName: "Emma Watson",
    text: "The product quality is good, but the customer support representative took almost 45 minutes to answer my simple billing question. Pretty neutral experience.",
    source: "csv_upload",
    timestamp: new Date(Date.now() - 3600000 * 6).toISOString(),
    language: "en",
    category: "Customer Service",
    rating: 3,
    status: "Pending"
  },
  {
    id: "f-5",
    userId: "cust-5",
    userName: "Kenji Sato",
    text: "とっても素晴らしいアプリですね！直感的で使いやすいです。仕事の効率が格段に上がりました。",
    source: "web_form",
    timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
    language: "ja",
    category: "Product Quality",
    rating: 5,
    status: "Resolved"
  }
];

let sentiments: Record<string, SentimentData> = {
  "f-1": { feedbackId: "f-1", label: "Positive", confidence: 0.99, score: 0.95 },
  "f-2": { feedbackId: "f-2", label: "Negative", confidence: 0.98, score: -0.98 },
  "f-3": { feedbackId: "f-3", label: "Negative", confidence: 0.94, score: -0.85 },
  "f-4": { feedbackId: "f-4", label: "Neutral", confidence: 0.88, score: 0.05 },
  "f-5": { feedbackId: "f-5", label: "Positive", confidence: 0.99, score: 0.98 },
};

let emotions: Record<string, EmotionData> = {
  "f-1": { feedbackId: "f-1", primary: "Happy", confidence: 0.95 },
  "f-2": { feedbackId: "f-2", primary: "Angry", confidence: 0.99 },
  "f-3": { feedbackId: "f-3", primary: "Frustrated", confidence: 0.96 },
  "f-4": { feedbackId: "f-4", primary: "Confused", confidence: 0.75 },
  "f-5": { feedbackId: "f-5", primary: "Excited", confidence: 0.92 },
};

let nlpOutputs: Record<string, NlpOutput> = {
  "f-1": {
    feedbackId: "f-1",
    cleanedText: "checkout process super smooth easy delivery arrived day earlier expected awesome service",
    tokens: ["checkout", "process", "super", "smooth", "easy", "delivery", "arrived", "day", "earlier", "expected", "awesome", "service"],
    stopwordsRemoved: ["checkout", "process", "super", "smooth", "easy", "delivery", "arrived", "day", "earlier", "expected", "awesome", "service"],
    namedEntities: [{ entity: "checkout", type: "PROCESS" }],
    keywords: ["checkout", "delivery", "awesome service", "smooth", "easy"]
  },
  "f-2": {
    feedbackId: "f-2",
    cleanedText: "extremely angry subscription pricing ridiculous expensive cancel plan immediately discount",
    tokens: ["extremely", "angry", "subscription", "pricing", "ridiculous", "expensive", "cancel", "plan", "immediately", "discount"],
    stopwordsRemoved: ["extremely", "angry", "subscription", "pricing", "ridiculous", "expensive", "cancel", "plan", "immediately", "discount"],
    namedEntities: [{ entity: "subscription pricing", type: "PRODUCT_FEATURE" }],
    keywords: ["subscription pricing", "expensive", "cancel plan", "angry", "discount"]
  },
  "f-3": {
    feedbackId: "f-3",
    cleanedText: "application crashed twice trying save template annoying lose progress fix bug",
    tokens: ["application", "crashed", "twice", "trying", "save", "template", "annoying", "lose", "progress", "fix", "bug"],
    stopwordsRemoved: ["application", "crashed", "twice", "trying", "save", "template", "annoying", "lose", "progress", "fix", "bug"],
    namedEntities: [{ entity: "template", type: "SOFTWARE_MODULE" }],
    keywords: ["application crashed", "save template", "annoying", "lose progress", "fix bug"]
  },
  "f-4": {
    feedbackId: "f-4",
    cleanedText: "product quality good customer support representative took minutes answer billing question neutral experience",
    tokens: ["product", "quality", "good", "customer", "support", "representative", "took", "minutes", "answer", "billing", "question", "neutral", "experience"],
    stopwordsRemoved: ["product", "quality", "good", "customer", "support", "representative", "took", "minutes", "answer", "billing", "question", "neutral", "experience"],
    namedEntities: [{ entity: "customer support", type: "DEPARTMENT" }, { entity: "45 minutes", type: "DURATION" }],
    keywords: ["product quality", "customer support", "billing question", "neutral experience"]
  },
  "f-5": {
    feedbackId: "f-5",
    cleanedText: "素晴らしいアプリですね 直感的で使いやすいです 仕事の効率が格段に上がりました",
    tokens: ["素晴らしい", "アプリ", "直感的", "使いやすい", "仕事", "効率", "格段", "上がりました"],
    stopwordsRemoved: ["素晴らしい", "アプリ", "直感的", "使いやすい", "仕事", "効率", "格段", "上がりました"],
    namedEntities: [{ entity: "アプリ", type: "PRODUCT" }],
    keywords: ["素晴らしい", "直感的", "使いやすい", "仕事の効率"]
  }
};

let aiInsights: Record<string, AiInsights> = {
  "f-1": {
    feedbackId: "f-1",
    summary: "Customer praised checkout speed and delivery speed.",
    explanation: "This is a stellar positive review. The user experienced positive friction-free checkout and early shipment delivery, boosting confidence.",
    rootCause: "Optimized logistics and simplified credit card gateway checkout flow.",
    suggestedAction: "Thank the customer. Prompt them for a public Google/Trustpilot review. Archive as a logistics success case.",
    complaints: [],
    compliments: ["Super smooth checkout", "Arrived a day earlier than expected", "Awesome service"],
    similarHistoricalFeedbackIds: []
  },
  "f-2": {
    feedbackId: "f-2",
    summary: "Customer is angry about subscription costs and threatens cancellation.",
    explanation: "High price sensitivity. Customer expresses explicit anger regarding billing and is requesting price relief to maintain active account.",
    rootCause: "Perceived lack of value proportional to recent price adjustments.",
    suggestedAction: "Trigger RAG context Article 'Pricing Complaints'. Email the customer offering a 12-month loyalty price freeze (20% off) or offer Pro tier features explanation.",
    complaints: ["Subscription pricing is ridiculous", "Way too expensive", "Cancelling immediately"],
    compliments: [],
    similarHistoricalFeedbackIds: []
  },
  "f-3": {
    feedbackId: "f-3",
    summary: "Sign-in template loss during crash.",
    explanation: "Technical glitch on the client side during saving state leading to lost customer effort, causing severe irritation.",
    rootCause: "Race condition or unhandled exception inside draft auto-save handler on client template builder.",
    suggestedAction: "Trigger RAG context Article 'App Crash'. Contact engineering with logs. Email user offering apology, technical fix status, and 1 month subscription credit.",
    complaints: ["Application crashed twice", "Annoying to lose progress", "Save template bug"],
    compliments: [],
    similarHistoricalFeedbackIds: ["f-2"]
  },
  "f-4": {
    feedbackId: "f-4",
    summary: "Neutral review complaining of support latency despite liking the core product.",
    explanation: "Mixed experience. Product itself satisfies expectations, but high contact center queues (45 mins) degraded overall sentiment to neutral.",
    rootCause: "Customer service agent understaffing during peak demand hours.",
    suggestedAction: "Thank user for product feedback. Assign support supervisor to follow up on billing concern. Log response queue wait time inside SLA dashboard.",
    complaints: ["Took almost 45 minutes to answer simple billing question", "Support latency"],
    compliments: ["Product quality is good"],
    similarHistoricalFeedbackIds: ["f-1"]
  },
  "f-5": {
    feedbackId: "f-5",
    summary: "Japanese user delighted with application interface and operational efficiency.",
    explanation: "Highly positive review from an international customer praising direct user-interface layout and general workflow efficiency gains.",
    rootCause: "Clean translation strings and high performance server rendering in international regions.",
    suggestedAction: "Send automated localized thank-you email. Keep tracking regional retention.",
    complaints: [],
    compliments: ["素晴らしいアプリ", "直感的で使いやすい", "仕事の効率が格段に上がりました"],
    similarHistoricalFeedbackIds: ["f-1"]
  }
};

// Simple context-aware TF-IDF/Keyword similarity calculation for RAG
function retrieveRagContext(text: string): { article: KnowledgeBaseArticle; score: number }[] {
  addLog("DB", "Initiating Vector-Space Retrieval-Augmented Generation (RAG) query against Knowledge Base.");
  const words = text.toLowerCase().split(/\W+/);
  
  const scored = knowledgeBase.map(article => {
    let score = 0;
    const titleWords = article.title.toLowerCase().split(/\W+/);
    const contentWords = article.content.toLowerCase().split(/\W+/);
    
    words.forEach(word => {
      if (word.length < 3) return; // Skip small helper words
      if (titleWords.includes(word)) score += 3.0; // Higher weight for title match
      if (contentWords.includes(word)) score += 1.0;
      if (article.category.toLowerCase() === word) score += 4.0; // Direct category matches
    });
    
    return { article, score };
  });
  
  // Sort and filter results
  const results = scored
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score);
  
  addLog("DB", `RAG completed. Retreived ${results.length} relevant historical support matches.`);
  return results.length > 0 ? results : [{ article: knowledgeBase[2], score: 0.1 }]; // Default to support escalation article
}

// Full NLP cleaning, entity, and sentiment engine
async function executeNlpPipeline(feedbackText: string, rating: number, source: string): Promise<{
  sentiment: SentimentData;
  emotion: EmotionData;
  nlp: NlpOutput;
  insights: AiInsights;
}> {
  const feedbackId = `f-${Date.now()}`;
  addLog("INFO", `NLP Pipeline triggered for feedback ID: ${feedbackId}. Source: ${source}.`);
  
  // 1. Text Preprocessing (Client-side / server side extraction)
  addLog("INFO", "Performing Text Preprocessing: Lowercase conversion, Regex tokenization.");
  const lowercase = feedbackText.toLowerCase();
  const rawTokens = lowercase.split(/\W+/).filter(t => t.length > 0);
  
  // Stopword list
  const stopwords = new Set(["i", "me", "my", "myself", "we", "our", "ours", "ourselves", "you", "your", "yours", "the", "a", "an", "and", "but", "is", "of", "to", "for", "with", "at", "by", "on", "it", "this", "that", "in", "or", "was", "were", "been", "am", "are", "have", "has", "had"]);
  const tokensFiltered = rawTokens.filter(t => !stopwords.has(t));
  const cleanedText = tokensFiltered.join(" ");
  addLog("INFO", `Tokenization complete. Stopped tokens count: ${rawTokens.length - tokensFiltered.length}. Cleaned string ready.`);

  // 2. RAG retrieval for context enrichment
  const ragMatches = retrieveRagContext(feedbackText);
  const bestKbArticle = ragMatches[0].article;
  addLog("AI", `RAG retrieved matches. Injecting Knowledge Base: '${bestKbArticle.title}' as context.`);

  // 3. AI / Gemini SDK Execution
  const ai = getGeminiClient();
  if (ai) {
    try {
      addLog("AI", `Calling Gemini model (${modelConfig.modelName}) with temperature ${modelConfig.temperature} for deep analysis.`);
      const prompt = `
      You are an enterprise-grade Customer Feedback NLP Analyser. Your task is to process this feedback and output a structured JSON matching the expected analysis types exactly.
      
      Feedback text: "${feedbackText}"
      Rating: ${rating}/5
      Source: ${source}
      
      RAG Knowledge Base context for suggested actions:
      ---
      TITLE: ${bestKbArticle.title}
      CATEGORY: ${bestKbArticle.category}
      CONTENT: ${bestKbArticle.content}
      ---
      
      Analyze and output a JSON object containing:
      1. "sentiment": { "label": "Positive" | "Neutral" | "Negative", "confidence": float, "score": float from -1 to 1 }
      2. "emotion": { "primary": "Happy" | "Sad" | "Angry" | "Excited" | "Frustrated" | "Confused", "confidence": float }
      3. "nlp": { "namedEntities": Array<{ "entity": string, "type": string }>, "keywords": Array<string> }
      4. "insights": { "summary": string, "explanation": string, "rootCause": string, "suggestedAction": string, "complaints": Array<string>, "compliments": Array<string> }

      Rules:
      - Clean the keywords (provide 3 to 5 key noun phrases).
      - Extract any named entity like feature names, price numbers, time delays, department names.
      - Ensure suggestedAction incorporates the RAG Knowledge Base context supplied above.
      - Return ONLY a valid, minified, parseable JSON block. No markdown syntax wrapper, no ticks.
      `;

      const response = await ai.models.generateContent({
        model: modelConfig.modelName,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature: modelConfig.temperature,
          systemInstruction: "You strictly output correct enterprise NLP JSON structures. Never output conversational responses."
        }
      });

      const textOutput = response.text || "{}";
      const cleanedJson = textOutput.trim().replace(/^```json/, "").replace(/```$/, "").trim();
      const parsed = JSON.parse(cleanedJson);

      addLog("AI", "Gemini analysis response received and parsed successfully.");

      const output = {
        sentiment: {
          feedbackId,
          label: parsed.sentiment?.label || (rating >= 4 ? "Positive" : rating <= 2 ? "Negative" : "Neutral"),
          confidence: parsed.sentiment?.confidence || 0.95,
          score: parsed.sentiment?.score || (rating >= 4 ? 0.8 : rating <= 2 ? -0.8 : 0.0),
        },
        emotion: {
          feedbackId,
          primary: parsed.emotion?.primary || (rating <= 2 ? "Frustrated" : "Happy"),
          confidence: parsed.emotion?.confidence || 0.85,
        },
        nlp: {
          feedbackId,
          cleanedText,
          tokens: tokensFiltered,
          stopwordsRemoved: tokensFiltered,
          namedEntities: parsed.nlp?.namedEntities || [],
          keywords: parsed.nlp?.keywords || tokensFiltered.slice(0, 5),
        },
        insights: {
          feedbackId,
          summary: parsed.insights?.summary || "Feedback processed by automated rule engine.",
          explanation: parsed.insights?.explanation || "Parsed via offline NLP pipeline due to API fallback.",
          rootCause: parsed.insights?.rootCause || "Determined from customer rating and text categories.",
          suggestedAction: parsed.insights?.suggestedAction || `Apply article protocols for: ${bestKbArticle.title}`,
          complaints: parsed.insights?.complaints || (rating <= 3 ? [feedbackText] : []),
          compliments: parsed.insights?.compliments || (rating >= 4 ? [feedbackText] : []),
          similarHistoricalFeedbackIds: feedbacks.slice(0, 2).map(f => f.id),
        }
      };

      return output;

    } catch (err: any) {
      addLog("ERROR", `Gemini API analysis failed: ${err.message}. Falling back to Rule-Based engine.`);
    }
  }

  // High-fidelity Rule-Based Fallback Engine
  addLog("WARNING", "Gemini API client not initialized or threw an error. Falling back to High-Fidelity Rule-Based Sentiment Analysis.");
  
  let label: 'Positive' | 'Neutral' | 'Negative' = 'Neutral';
  let score = 0.0;
  let primaryEmotion: 'Happy' | 'Sad' | 'Angry' | 'Excited' | 'Frustrated' | 'Confused' = 'Happy';
  
  const positiveKeywords = ["great", "awesome", "perfect", "good", "love", "happy", "smooth", "excellent", "best", "wonderful", "thanks"];
  const negativeKeywords = ["angry", "bad", "expensive", "ridiculous", "crash", "bug", "annoying", "poor", "slow", "broken", "worst", "fail"];
  
  let posCount = 0;
  let negCount = 0;
  
  tokensFiltered.forEach(tok => {
    if (positiveKeywords.includes(tok)) posCount++;
    if (negativeKeywords.includes(tok)) negCount++;
  });

  if (rating >= 4 || posCount > negCount) {
    label = 'Positive';
    score = 0.4 + (rating * 0.1) + (posCount * 0.05);
    primaryEmotion = posCount > 2 ? 'Excited' : 'Happy';
  } else if (rating <= 2 || negCount > posCount) {
    label = 'Negative';
    score = -0.4 - ((5 - rating) * 0.1) - (negCount * 0.05);
    primaryEmotion = feedbackText.includes("crashed") || feedbackText.includes("bug") ? 'Frustrated' : 'Angry';
  } else {
    label = 'Neutral';
    score = 0.0 + (posCount - negCount) * 0.1;
    primaryEmotion = 'Confused';
  }

  if (score > 1.0) score = 1.0;
  if (score < -1.0) score = -1.0;

  // Extract simulated entities
  const mockEntities: { entity: string; type: string }[] = [];
  if (feedbackText.toLowerCase().includes("pricing") || feedbackText.toLowerCase().includes("subscription")) {
    mockEntities.push({ entity: "Subscription Billing", type: "PRICING_MODEL" });
  }
  if (feedbackText.toLowerCase().includes("delivery") || feedbackText.toLowerCase().includes("shipping")) {
    mockEntities.push({ entity: "Shipping Transit", type: "LOGISTICS" });
  }
  if (feedbackText.toLowerCase().includes("support") || feedbackText.toLowerCase().includes("representative")) {
    mockEntities.push({ entity: "Customer Support Staff", type: "DEPARTMENT" });
  }

  const generatedSummary = `User submits feedback via ${source} rating it ${rating}/5, expressing largely ${label.toLowerCase()} sentiments.`;
  const generatedExplanation = `The feedback text has been parsed and matches ${posCount} positive indicators and ${negCount} negative indicators. Score computed at ${score.toFixed(2)}.`;
  const generatedAction = `Execute recovery action: Consult article protocol '${bestKbArticle.title}' immediately to resolve concerns.`;

  return {
    sentiment: { feedbackId, label, confidence: 0.88, score },
    emotion: { feedbackId, primary: primaryEmotion, confidence: 0.82 },
    nlp: {
      feedbackId,
      cleanedText,
      tokens: tokensFiltered,
      stopwordsRemoved: tokensFiltered,
      namedEntities: mockEntities,
      keywords: tokensFiltered.slice(0, 4)
    },
    insights: {
      feedbackId,
      summary: generatedSummary,
      explanation: generatedExplanation,
      rootCause: "Rule-based analysis matched keyword triggers inside comment body.",
      suggestedAction: generatedAction,
      complaints: label === "Negative" ? [feedbackText] : [],
      compliments: label === "Positive" ? [feedbackText] : [],
      similarHistoricalFeedbackIds: feedbacks.slice(0, 1).map(f => f.id)
    }
  };
}

// REST API Endpoints

// Health Check
app.get("/api/health", (req, res) => {
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

// User Session
app.get("/api/session", (req, res) => {
  res.json(currentUser);
});

app.post("/api/session/send-code", (req, res) => {
  const { email, role } = req.body;
  if (!email || !role) {
    return res.status(400).json({ error: "Email and role are required." });
  }

  const normalizedEmail = email.toLowerCase().trim();

  // Generate 6-digit verification code
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes expiry

  // Remove any previous code for this email
  pendingOtps = pendingOtps.filter(item => item.email !== normalizedEmail);

  // Store the new OTP
  pendingOtps.push({ email: normalizedEmail, code, role, expiresAt });

  // Log OTP to pipeline logs so it's visible in telemetry
  addLog("INFO", `🔑 [AUTH ENGINE] Generated login OTP for ${normalizedEmail}: ${code} (Role: ${role}). Expires in 10m.`);

  res.json({ success: true, message: "Code dispatched", code });
});

app.post("/api/session/verify-code", (req, res) => {
  const { email, code } = req.body;
  if (!email || !code) {
    return res.status(400).json({ error: "Email and code are required." });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const pending = pendingOtps.find(item => item.email === normalizedEmail && item.code === code);

  if (!pending) {
    addLog("WARNING", `🔒 [AUTH ENGINE] Failed login attempt for ${normalizedEmail}. Invalid verification code.`);
    return res.status(400).json({ error: "Invalid or expired verification code." });
  }

  if (pending.expiresAt < Date.now()) {
    pendingOtps = pendingOtps.filter(item => item.email !== normalizedEmail);
    addLog("WARNING", `🔒 [AUTH ENGINE] Failed login attempt for ${normalizedEmail}. Code has expired.`);
    return res.status(400).json({ error: "Verification code has expired." });
  }

  // Determine name based on email prefix or preset roles
  let name = "";
  const prefix = normalizedEmail.split('@')[0];
  const capitalized = prefix.charAt(0).toUpperCase() + prefix.slice(1);

  if (normalizedEmail === "manager@enterprise.io") name = "Sarah Jenkins";
  else if (normalizedEmail === "admin@enterprise.io") name = "Devon Patel";
  else if (normalizedEmail === "customer@enterprise.io") name = "Alex Rivera";
  else name = capitalized;

  // Log in user
  currentUser = {
    id: `u-${Date.now()}`,
    email: normalizedEmail,
    name,
    role: pending.role
  };

  // Clear used OTP
  pendingOtps = pendingOtps.filter(item => item.email !== normalizedEmail);

  addLog("INFO", `✅ [AUTH ENGINE] User ${currentUser.name} successfully authenticated as ${currentUser.role}.`);
  res.json(currentUser);
});

app.post("/api/session/logout", (req, res) => {
  if (currentUser) {
    addLog("INFO", `🚪 [AUTH ENGINE] User ${currentUser.name} (${currentUser.role}) logged out.`);
  }
  currentUser = null;
  res.json({ success: true });
});

app.post("/api/session/switch", (req, res) => {
  const { role } = req.body;
  if (role === "Customer" || role === "Manager" || role === "Admin") {
    if (currentUser) {
      currentUser.role = role;
      currentUser.name = role === "Customer" ? "Alex Rivera" : role === "Admin" ? "Devon Patel" : "Sarah Jenkins";
      currentUser.email = `${role.toLowerCase()}@enterprise.io`;
    } else {
      currentUser = {
        id: `u-switch-${Date.now()}`,
        email: `${role.toLowerCase()}@enterprise.io`,
        name: role === "Customer" ? "Alex Rivera" : role === "Admin" ? "Devon Patel" : "Sarah Jenkins",
        role
      };
    }
    addLog("INFO", `Switched user session role to: ${role}`);
    res.json(currentUser);
  } else {
    res.status(400).json({ error: "Invalid role specified." });
  }
});

// Get feedbacks
app.get("/api/feedback", (req, res) => {
  const { sentiment, category, source, search, language } = req.query;
  let results = [...feedbacks];

  if (sentiment) {
    results = results.filter(f => sentiments[f.id]?.label === sentiment);
  }
  if (category) {
    results = results.filter(f => f.category === category);
  }
  if (source) {
    results = results.filter(f => f.source === source);
  }
  if (language) {
    results = results.filter(f => f.language === language);
  }
  if (search) {
    const q = String(search).toLowerCase();
    results = results.filter(f => 
      f.text.toLowerCase().includes(q) || 
      f.userName.toLowerCase().includes(q)
    );
  }

  // Attach basic sentiment summary for dashboard/activity rendering
  const detailedResults = results.map(f => ({
    ...f,
    sentiment: sentiments[f.id],
    emotion: emotions[f.id],
    nlp: nlpOutputs[f.id],
  }));

  res.json(detailedResults);
});

// Submit Feedback (web submission / voice / bulk)
app.post("/api/feedback", async (req, res) => {
  try {
    const { text, rating, source, category, userName, language } = req.body;
    
    if (!text || !rating) {
      return res.status(400).json({ error: "Text content and rating are required." });
    }

    const newFeedback: Feedback = {
      id: `f-${Date.now()}`,
      userId: currentUser ? currentUser.id : "cust-anon",
      userName: userName || (currentUser ? currentUser.name : "Anonymous Customer"),
      text,
      source: source || "web_form",
      timestamp: new Date().toISOString(),
      language: language || "en",
      category: category || "General",
      rating: Number(rating),
      status: "Pending",
    };

    // Run AI/NLP Pipeline
    const pipelineResult = await executeNlpPipeline(newFeedback.text, newFeedback.rating, newFeedback.source);
    
    // Bind results to the correct database feedback ID
    newFeedback.id = pipelineResult.sentiment.feedbackId;
    
    // Push new records to memory db
    feedbacks.unshift(newFeedback);
    sentiments[newFeedback.id] = pipelineResult.sentiment;
    emotions[newFeedback.id] = pipelineResult.emotion;
    nlpOutputs[newFeedback.id] = pipelineResult.nlp;
    aiInsights[newFeedback.id] = pipelineResult.insights;

    // Check if negative sentiment exceeds critical alarm triggers
    if (pipelineResult.sentiment.label === "Negative" && pipelineResult.sentiment.confidence > 0.85) {
      const alertMsg: AppNotification = {
        id: `n-${Date.now()}`,
        timestamp: new Date().toISOString(),
        title: "Negative Sentiment Threshold Breached",
        message: `Urgent attention required: '${newFeedback.userName}' posted highly critical review regarding '${newFeedback.category}'.`,
        type: "alert",
        read: false
      };
      notifications.unshift(alertMsg);
      addLog("WARNING", `Automated Alert trigger! Negative review breached threshold. Slack simulation dispatched.`);
    }

    res.status(201).json({
      feedback: newFeedback,
      sentiment: pipelineResult.sentiment,
      emotion: pipelineResult.emotion,
      nlp: pipelineResult.nlp,
      insights: pipelineResult.insights
    });

  } catch (error: any) {
    addLog("ERROR", `Submission endpoint crashed: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

// Bulk Reviews Upload Simulator (CSV, TXT, PDF parsing)
app.post("/api/feedback/upload", async (req, res) => {
  try {
    const { filename, fileType, textContent } = req.body;
    
    if (!textContent || textContent.trim() === "") {
      return res.status(400).json({ error: "No text content detected inside document file." });
    }

    addLog("INFO", `Bulk File Upload Processor: Parsing ${filename} (${fileType}).`);
    
    // Split lines for bulk simulation
    const lines = textContent.split(/\r?\n/).filter((l: string) => l.trim().length > 15);
    if (lines.length === 0) {
      return res.status(400).json({ error: "Could not extract substantial feedback strings (min 15 chars per feedback line)." });
    }

    // Process up to 3 feedbacks in bulk synchronously to avoid overloading server, mock the rest
    const parsedFeedbacks = [];
    const limit = Math.min(lines.length, 3);
    
    for (let i = 0; i < limit; i++) {
      const line = lines[i];
      // Generate a rating randomly or extract from line
      const rating = line.includes("good") || line.includes("perfect") || line.includes("love") ? 5 : line.includes("bad") || line.includes("expensive") ? 1 : 3;
      
      const newFeedback: Feedback = {
        id: `f-${Date.now()}-${i}`,
        userId: "cust-bulk",
        userName: `Bulk Upload User ${i+1}`,
        text: line,
        source: fileType === "csv" ? "csv_upload" : "pdf_upload",
        timestamp: new Date(Date.now() - i * 600000).toISOString(),
        language: "en",
        category: line.toLowerCase().includes("support") ? "Customer Service" : line.toLowerCase().includes("price") ? "Pricing" : "General",
        rating,
        status: "Pending"
      };

      const result = await executeNlpPipeline(newFeedback.text, newFeedback.rating, newFeedback.source);
      newFeedback.id = result.sentiment.feedbackId;
      
      feedbacks.unshift(newFeedback);
      sentiments[newFeedback.id] = result.sentiment;
      emotions[newFeedback.id] = result.emotion;
      nlpOutputs[newFeedback.id] = result.nlp;
      aiInsights[newFeedback.id] = result.insights;
      
      parsedFeedbacks.push(newFeedback);
    }

    addLog("INFO", `Bulk Upload complete. Parsed and analyzed ${parsedFeedbacks.length} items from file.`);
    res.json({ success: true, count: parsedFeedbacks.length, items: parsedFeedbacks });

  } catch (err: any) {
    addLog("ERROR", `Bulk Upload parsing crash: ${err.message}`);
    res.status(500).json({ error: err.message });
  }
});

// Retrieve specific review details (Insights Tab details)
app.get("/api/feedback/insights/:id", (req, res) => {
  const { id } = req.params;
  const feedback = feedbacks.find(f => f.id === id);
  if (!feedback) {
    return res.status(404).json({ error: "Feedback item not found." });
  }

  res.json({
    feedback,
    sentiment: sentiments[id],
    emotion: emotions[id],
    nlp: nlpOutputs[id],
    insights: aiInsights[id]
  });
});

// Update review status
app.post("/api/feedback/status/:id", (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const index = feedbacks.findIndex(f => f.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Feedback item not found." });
  }
  if (status === "Pending" || status === "Resolved" || status === "Escalated") {
    feedbacks[index].status = status;
    addLog("INFO", `Feedback ID ${id} status updated to: ${status}`);
    res.json(feedbacks[index]);
  } else {
    res.status(400).json({ error: "Invalid status." });
  }
});

// Delete feedback item
app.delete("/api/feedback/:id", (req, res) => {
  const { id } = req.params;
  const idx = feedbacks.findIndex(f => f.id === id);
  if (idx !== -1) {
    feedbacks.splice(idx, 1);
    delete sentiments[id];
    delete emotions[id];
    delete nlpOutputs[id];
    delete aiInsights[id];
    addLog("INFO", `Feedback ID ${id} deleted permanently from database.`);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: "Not found." });
  }
});

// Context-Aware chat with Gemini about a specific review (RAG-powered)
app.post("/api/feedback/insights/:id/chat", async (req, res) => {
  try {
    const { id } = req.params;
    const { message, chatHistory } = req.body; // chatHistory is Array<{role: 'user'|'model', text: string}>
    
    const feedback = feedbacks.find(f => f.id === id);
    if (!feedback) {
      return res.status(404).json({ error: "Feedback item not found." });
    }

    const sentiment = sentiments[id];
    const emotion = emotions[id];
    const nlp = nlpOutputs[id];
    const insights = aiInsights[id];

    // Find RAG articles matched
    const matches = retrieveRagContext(feedback.text);
    const primaryArticle = matches[0].article;

    addLog("AI", `RAG Conversation triggered. Consulting customer reply guidelines for feedback ID: ${id}`);

    const ai = getGeminiClient();
    if (ai) {
      const historyPrompt = (chatHistory || []).map((h: any) => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.text}`).join("\n");
      const prompt = `
      You are an elite customer success assistant. A manager is asking you questions regarding a customer feedback.
      
      CUSTOMER REVIEW:
      ---
      Customer Name: ${feedback.userName}
      Source: ${feedback.source}
      Date: ${feedback.timestamp}
      Original text: "${feedback.text}"
      Sentiment: ${sentiment?.label} (Confidence: ${sentiment?.confidence * 100}%)
      Emotion: ${emotion?.primary}
      Keywords: ${nlp?.keywords?.join(", ")}
      AI root cause analysis: ${insights?.rootCause}
      ---

      RAG SUPPORT CONTEXT & RESOLUTION PROTOCOLS:
      ---
      Title: ${primaryArticle.title}
      Category: ${primaryArticle.category}
      Content: ${primaryArticle.content}
      ---

      Prior conversation:
      ${historyPrompt}

      Manager's current question: "${message}"

      Answer the manager's query clearly, professionally, and provide concrete examples or replies they can send directly to the customer based on the support protocol. Keep the tone enterprise-grade, polished, and empathetic.
      `;

      const response = await ai.models.generateContent({
        model: modelConfig.modelName,
        contents: prompt,
        config: {
          temperature: 0.4,
          systemInstruction: "You are Sarah Jenkins' AI Advisor. Help her resolve customer escalations with precision."
        }
      });

      return res.json({ response: response.text });
    }

    // Mock response fallback
    addLog("WARNING", "Gemini API client not initialized. Generating rule-based support advisory.");
    const mockReply = `[API FALLBACK ADVISORY]
    Sarah, here is a suggested path for resolving ${feedback.userName}'s concern:
    Based on the article "${primaryArticle.title}", you should:
    1. Acknowledge their primary emotion of ${emotion?.primary || 'neutrality'}.
    2. Suggest direct contact details. Here is a reply draft:
    "Dear ${feedback.userName}, thank you for contacting us. We received your note regarding ${feedback.category} and are working to resolve it immediately. Please let us know if we can offer further discount code solutions..."`;
    
    res.json({ response: mockReply });

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Knowledge Base endpoints
app.get("/api/rag/kb", (req, res) => {
  res.json(knowledgeBase);
});

app.post("/api/rag/kb", (req, res) => {
  const { title, category, content } = req.body;
  if (!title || !category || !content) {
    return res.status(400).json({ error: "Title, category, and content are required." });
  }
  const newArticle: KnowledgeBaseArticle = {
    id: `kb-${Date.now()}`,
    title,
    category,
    content,
  };
  knowledgeBase.push(newArticle);
  addLog("DB", `New Knowledge Base document created: '${title}' in category '${category}'.`);
  res.status(201).json(newArticle);
});

// Delete Knowledge Base article
app.delete("/api/rag/kb/:id", (req, res) => {
  const { id } = req.params;
  const idx = knowledgeBase.findIndex(a => a.id === id);
  if (idx !== -1) {
    addLog("DB", `Deleted Knowledge Base document: '${knowledgeBase[idx].title}'.`);
    knowledgeBase.splice(idx, 1);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: "Article not found." });
  }
});

// System Logs
app.get("/api/admin/logs", (req, res) => {
  res.json(logs);
});

app.post("/api/admin/logs/clear", (req, res) => {
  logs = [{ id: "l-init", timestamp: new Date().toISOString(), level: "INFO", message: "Logs cleared by administrator session." }];
  res.json(logs);
});

// AI Settings
app.get("/api/admin/settings", (req, res) => {
  res.json(modelConfig);
});

app.post("/api/admin/settings", (req, res) => {
  const { modelName, temperature, thinkingLevel } = req.body;
  if (modelName) modelConfig.modelName = modelName;
  if (temperature !== undefined) modelConfig.temperature = Number(temperature);
  if (thinkingLevel) modelConfig.thinkingLevel = thinkingLevel;
  addLog("INFO", `AI model settings updated: Model=${modelConfig.modelName}, Temp=${modelConfig.temperature}, Thinking=${modelConfig.thinkingLevel}`);
  res.json(modelConfig);
});

// Get app notifications
app.get("/api/notifications", (req, res) => {
  res.json(notifications);
});

app.post("/api/notifications/read-all", (req, res) => {
  notifications = notifications.map(n => ({ ...n, read: true }));
  res.json(notifications);
});

// Generate executive PDF-style Reports (Daily, Weekly, Monthly)
app.get("/api/reports/generate", async (req, res) => {
  try {
    const { range } = req.query; // 'daily' | 'weekly' | 'monthly'
    const limitDays = range === "daily" ? 1 : range === "weekly" ? 7 : 30;
    
    addLog("AI", `Generating standard enterprise ${range} executive report.`);

    // Math metrics
    const total = feedbacks.length;
    const positiveCount = feedbacks.filter(f => sentiments[f.id]?.label === "Positive").length;
    const negativeCount = feedbacks.filter(f => sentiments[f.id]?.label === "Negative").length;
    const neutralCount = feedbacks.filter(f => sentiments[f.id]?.label === "Neutral").length;

    const positivePct = total > 0 ? Math.round((positiveCount / total) * 100) : 0;
    const negativePct = total > 0 ? Math.round((negativeCount / total) * 100) : 0;
    const neutralPct = total > 0 ? Math.round((neutralCount / total) * 100) : 0;

    const avgRating = total > 0 ? Number((feedbacks.reduce((sum, f) => sum + f.rating, 0) / total).toFixed(2)) : 0;

    const ai = getGeminiClient();
    if (ai) {
      const summaryPrompt = `
      Write a professional corporate executive summary report for managers regarding customer sentiment performance over the last ${limitDays} days.
      
      METRICS SUMMARY:
      - Total customer reviews analyzed: ${total}
      - Positive reviews ratio: ${positivePct}%
      - Negative reviews ratio: ${negativePct}%
      - Neutral reviews ratio: ${neutralPct}%
      - Average user score: ${avgRating}/5.0

      RECENT CRITICAL REVIEWS:
      ${feedbacks.slice(0, 3).map(f => `- ${f.userName} (${f.category}): "${f.text}"`).join("\n")}

      Provide 4 distinct markdown blocks:
      1. # EXECUTIVE STRATEGIC OVERVIEW
      2. # TREND DETECTIONS & KEY EMOTIONS
      3. # RECOMMENDED PRIORITY CORRECTIVE ACTIONS
      4. # SYSTEM INFRASTRUCTURE HEALTH

      Keep the language highly professional, realistic, enterprise-grade, and concise. Do not contain unrequested marketing descriptions.
      `;

      const response = await ai.models.generateContent({
        model: modelConfig.modelName,
        contents: summaryPrompt,
        config: {
          temperature: 0.3,
        }
      });

      return res.json({
        title: `${range?.toString().toUpperCase()} SENTIMENT INTELLIGENCE REPORT`,
        timestamp: new Date().toISOString(),
        metrics: { total, positivePct, negativePct, neutralPct, avgRating },
        reportContent: response.text
      });
    }

    // Offline Rule report fallback
    const offlineReport = `
# EXECUTIVE STRATEGIC OVERVIEW
Customer satisfaction trends are holding steady at **${positivePct}% Positive** sentiment with an average score of **${avgRating}/5.0**.

# TREND DETECTIONS & KEY EMOTIONS
Critical concerns are primarily raised around **Pricing & UI/UX stability**. Emotions of **Anger** and **Frustration** are clustered heavily around product billing price spikes and draft-loss saving bugs.

# RECOMMENDED PRIORITY CORRECTIVE ACTIONS
- Dispatch coupon codes using protocol Article *Handling Late Shipping* for shipping complaints.
- Ensure automated draft saves inside client software to prevent UI progressive loss.
- Propose subscription discounts for clients protesting pricing structures.

# SYSTEM INFRASTRUCTURE HEALTH
- Machine Learning NLP Preprocessing pipeline active.
- Vector TF-IDF similarity model online.
- Logging and alert thresholds operating nominally.
    `;

    res.json({
      title: `${range?.toString().toUpperCase()} SENTIMENT INTELLIGENCE REPORT [OFFLINE BACKUP]`,
      timestamp: new Date().toISOString(),
      metrics: { total, positivePct, negativePct, neutralPct, avgRating },
      reportContent: offlineReport
    });

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});


// Serve Vite application or built static files
const isProd = process.env.NODE_ENV === "production";
if (!isProd) {
  createViteServer({
    server: { middlewareMode: true },
    appType: "spa",
  }).then((vite) => {
    app.use(vite.middlewares);
    
    // In Express v4, fallback route handles spa
    app.get("*", (req, res, next) => {
      // Don't intercept API routes
      if (req.path.startsWith("/api")) {
        return next();
      }
      const indexHtml = path.join(process.cwd(), "index.html");
      const html = fs.readFileSync(indexHtml, "utf-8");
      vite.transformIndexHtml(req.url, html).then((transformed) => {
        res.status(200).set({ "Content-Type": "text/html" }).end(transformed);
      }).catch(next);
    });
  });
} else {
  const distPath = path.join(process.cwd(), "dist");
  app.use(express.static(distPath));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) {
      return next();
    }
    res.sendFile(path.join(distPath, "index.html"));
  });
}

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server is running at http://0.0.0.0:${PORT}`);
});
