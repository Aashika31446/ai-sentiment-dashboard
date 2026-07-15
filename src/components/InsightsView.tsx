import React, { useState, useEffect, useRef } from 'react';
import { Feedback } from '../types';
import {
  ArrowLeft,
  Sparkles,
  Smile,
  CheckCircle2,
  AlertTriangle,
  Send,
  MessageCircle,
  HelpCircle,
  Workflow,
  BookOpen,
  Mail,
  Loader2,
  Trash2,
  CornerDownRight
} from 'lucide-react';

interface InsightsViewProps {
  feedbackId: string;
  onBack: () => void;
  onUpdateStatus: (id: string, status: 'Pending' | 'Resolved' | 'Escalated') => void;
}

export default function InsightsView({ feedbackId, onBack, onUpdateStatus }: InsightsViewProps) {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Chat states
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<{ role: 'user' | 'model'; text: string }[]>([]);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  // Fetch feedback detailed insights on mount
  useEffect(() => {
    let active = true;
    const fetchInsights = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/feedback/insights/${feedbackId}`);
        if (!res.ok) throw new Error("Failed to load insights details.");
        const json = await res.json();
        if (active) {
          setData(json);
          setChatHistory([
            { role: 'model', text: `Hi, I am your Gemini RAG assistant. I have cross-referenced ${json.feedback?.userName}'s review with our corporate Knowledge Base solutions. What would you like to draft or ask?` }
          ]);
        }
      } catch (err: any) {
        if (active) setError(err.message);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    fetchInsights();

    return () => {
      active = false;
    };
  }, [feedbackId]);

  // Scroll to bottom of chat
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, isSendingChat]);

  if (isLoading) {
    return (
      <div className="py-24 text-center space-y-4 bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
        <Loader2 className="h-10 w-10 animate-spin text-indigo-600 mx-auto" />
        <p className="text-sm font-semibold text-slate-500">Retrieving vector embeddings and compiling RAG insights...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="py-16 text-center space-y-4 bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
        <AlertTriangle className="h-10 w-10 text-rose-500 mx-auto" />
        <h3 className="font-sans text-base font-bold text-slate-800">Analysis Retrieval Error</h3>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">{error || 'Data is missing.'}</p>
        <button onClick={onBack} className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-indigo-700">
          Back to Dashboard
        </button>
      </div>
    );
  }

  const { feedback, sentiment, emotion, nlp, insights } = data;

  const handleSendChat = async (e?: React.FormEvent, customMsg?: string) => {
    if (e) e.preventDefault();
    const textToSend = customMsg || chatInput;
    if (!textToSend.trim() || isSendingChat) return;

    const userMessage = { role: 'user' as const, text: textToSend };
    setChatHistory(prev => [...prev, userMessage]);
    if (!customMsg) setChatInput('');
    setIsSendingChat(true);

    try {
      const res = await fetch(`/api/feedback/insights/${feedbackId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend,
          chatHistory: chatHistory // Sends prior context for complete session continuity
        })
      });
      if (!res.ok) throw new Error("RAG Agent failed to respond.");
      const json = await res.json();
      setChatHistory(prev => [...prev, { role: 'model', text: json.response }]);
    } catch (err: any) {
      setChatHistory(prev => [...prev, { role: 'model', text: `System alert: ${err.message}. Ensure Gemini API key is active.` }]);
    } finally {
      setIsSendingChat(false);
    }
  };

  const chatStarters = [
    "Draft a professional reply email solving this customer's concern.",
    "Draft a slack message alert to escalate this to engineering.",
    "Give me 3 step-by-step actions Sarah Jenkins can do now.",
    "Summarize the root cause in simple bullet points."
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Top action bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-indigo-600 transition-all shadow-sm"
            id="back-to-dashboard-btn"
          >
            <ArrowLeft className="h-4.5 w-4.5" />
          </button>
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Feedback Analysis</span>
            <h2 className="font-sans text-lg font-bold text-slate-800 leading-none mt-1">
              Deep Intelligence & NLP Insights
            </h2>
          </div>
        </div>

        {/* Change status inside detail view */}
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-slate-500">Protocol Status:</span>
          <select
            value={feedback.status}
            onChange={(e) => onUpdateStatus(feedback.id, e.target.value as any)}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold uppercase focus:ring-2 focus:ring-indigo-500 focus:outline-none border border-slate-200 bg-white text-slate-700 font-medium transition-all shadow-sm ${
              feedback.status === "Resolved"
                ? 'bg-green-50 border-green-200 text-green-800'
                : feedback.status === "Escalated"
                ? 'bg-red-50 border-red-200 text-red-800 animate-pulse'
                : 'bg-indigo-50 border-indigo-100 text-indigo-800'
            }`}
            id="insights-status-select"
          >
            <option value="Pending">Pending</option>
            <option value="Resolved">Resolved</option>
            <option value="Escalated">Escalated</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        
        {/* Left Column: Metrics & Preprocessing details */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Card: Original feedback text & Source metadata */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm text-left">
            <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="h-9 w-9 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-bold flex items-center justify-center font-sans">
                  {feedback.userName[0]}
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800 text-sm leading-none">{feedback.userName}</h3>
                  <span className="text-[10px] text-slate-400 block mt-1">
                    Submitted via <strong className="uppercase font-semibold">{feedback.source.replace('_', ' ')}</strong> on {new Date(feedback.timestamp).toLocaleString()}
                  </span>
                </div>
              </div>
              
              {/* Rating stars */}
              <div className="flex items-center gap-0.5 text-amber-400">
                {Array(5).fill(0).map((_, idx) => (
                  <Smile
                    key={idx}
                    className={`h-4.5 w-4.5 ${
                      idx < feedback.rating ? 'fill-amber-400 text-amber-500' : 'text-slate-200'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Original content quotes */}
            <blockquote className="bg-slate-50 border border-slate-200 border-l-4 border-l-indigo-500 rounded-xl p-4 text-sm text-slate-700 italic leading-relaxed font-sans">
              "{feedback.text}"
            </blockquote>

            {/* AI Summary Banner */}
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-indigo-50 border border-indigo-100 p-3 text-xs text-indigo-900">
              <Sparkles className="h-4.5 w-4.5 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <strong className="font-bold block mb-0.5">AI Synthesis Summary:</strong>
                <p className="text-slate-600 leading-normal">{insights?.summary || 'No summary compiled.'}</p>
              </div>
            </div>
          </div>

          {/* Card: NLP Pipeline Tokenization details */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm text-left space-y-4">
            <h3 className="font-sans text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Workflow className="h-4.5 w-4.5 text-indigo-600" /> Preprocessing NLP Diagnostics
            </h3>
            
            {/* Tokens filter table */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-500">Stopword-Free Cleaned Text</span>
                <p className="text-xs bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-600 leading-relaxed font-mono">
                  {nlp?.cleanedText || 'None extracted.'}
                </p>
              </div>
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-500">Extracted Keywords</span>
                <div className="flex flex-wrap gap-1.5">
                  {(nlp?.keywords || []).map((keyw: string, idx: number) => (
                    <span key={idx} className="rounded-xl border border-indigo-100 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                      #{keyw}
                    </span>
                  ))}
                  {(nlp?.keywords || []).length === 0 && <span className="text-xs text-slate-400">None</span>}
                </div>
              </div>
            </div>

            {/* Named entity recognitions */}
            <div className="border-t border-slate-100 pt-4">
              <span className="block text-[11px] font-bold text-slate-500 mb-2">Named Entity Recognition (NER) Output</span>
              {(!nlp?.namedEntities || nlp.namedEntities.length === 0) ? (
                <div className="text-xs text-slate-400 italic">No named business entities recognized in string.</div>
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {nlp.namedEntities.map((ent: any, idx: number) => (
                    <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs flex flex-col">
                      <span className="font-semibold text-slate-800">{ent.entity}</span>
                      <span className="text-[9px] font-bold text-indigo-600 uppercase mt-0.5">{ent.type}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Card: Key Sentiment Breakdown */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            
            {/* Block 1: Sentiment Badge */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm text-left">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Polarized Label</span>
              <div className="flex items-center gap-1.5 mt-2">
                <span className={`h-2.5 w-2.5 rounded-full ${
                  sentiment?.label === "Positive" ? 'bg-green-500' : sentiment?.label === "Negative" ? 'bg-red-500' : 'bg-slate-400'
                }`} />
                <span className="text-sm font-bold text-slate-800">{sentiment?.label || 'Neutral'}</span>
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block">Score: {sentiment?.score?.toFixed(2) || '0.00'}</span>
            </div>

            {/* Block 2: Confidence level */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm text-left">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">AI Confidence</span>
              <div className="mt-1.5">
                <span className="text-lg font-extrabold text-slate-800">
                  {sentiment?.confidence ? Math.round(sentiment.confidence * 100) : '0'}%
                </span>
                <div className="w-full bg-slate-100 rounded-full h-1.5 mt-1.5">
                  <div 
                    className="bg-indigo-600 h-1.5 rounded-full transition-all" 
                    style={{ width: `${sentiment?.confidence ? sentiment.confidence * 100 : 0}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Block 3: Primary Emotion */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm text-left">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Detected Emotion</span>
              <p className="text-sm font-bold text-slate-800 mt-2 capitalize">{emotion?.primary || 'Neutral'}</p>
              <span className="text-[10px] text-slate-400 mt-1 block">Confidence: {emotion?.confidence ? Math.round(emotion.confidence * 100) : '0'}%</span>
            </div>

          </div>

          {/* Card: Deep AI Explanations */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm text-left space-y-4">
            <h3 className="font-sans text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="h-4.5 w-4.5 text-indigo-600" /> Gemini Generative Analysis
            </h3>

            <div className="space-y-3.5 text-xs">
              <div>
                <h4 className="font-bold text-slate-700 flex items-center gap-1">
                  <CornerDownRight className="h-3.5 w-3.5 text-indigo-500" /> Sentiment explanation:
                </h4>
                <p className="text-slate-600 mt-1 pl-4.5 leading-relaxed">{insights?.explanation || 'None compiled.'}</p>
              </div>
              
              <div>
                <h4 className="font-bold text-slate-700 flex items-center gap-1">
                  <CornerDownRight className="h-3.5 w-3.5 text-indigo-500" /> Root-Cause Analysis:
                </h4>
                <p className="text-slate-600 mt-1 pl-4.5 leading-relaxed">{insights?.rootCause || 'Undetermined root cause.'}</p>
              </div>
            </div>

            {/* Compliments vs Complaints table split */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-100 pt-4 text-xs">
              <div className="rounded-xl bg-green-50/50 border border-green-100 p-3">
                <span className="font-bold text-green-800 block mb-1.5">Compliments Extracted</span>
                {(!insights?.compliments || insights.compliments.length === 0) ? (
                  <p className="text-[11px] text-slate-400 italic">No compliments recorded.</p>
                ) : (
                  <ul className="list-disc list-inside space-y-1 text-slate-600">
                    {insights.compliments.map((comp: string, i: number) => <li key={i}>{comp}</li>)}
                  </ul>
                )}
              </div>
              <div className="rounded-xl bg-red-50/30 border border-red-100 p-3">
                <span className="font-bold text-red-800 block mb-1.5">Complaints Extracted</span>
                {(!insights?.complaints || insights.complaints.length === 0) ? (
                  <p className="text-[11px] text-slate-400 italic">No complaint points detected.</p>
                ) : (
                  <ul className="list-disc list-inside space-y-1 text-slate-600">
                    {insights.complaints.map((comp: string, i: number) => <li key={i}>{comp}</li>)}
                  </ul>
                )}
              </div>
            </div>

          </div>

        </div>

        {/* Right Column: RAG support articles & Live Chat Window */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Card: RAG Context Articles matching */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm text-left">
            <h3 className="font-sans text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 mb-3">
              <BookOpen className="h-4.5 w-4.5 text-indigo-600" /> RAG Knowledge Base Retrieval
            </h3>
            <span className="text-[10px] text-slate-400 block mb-3">Retrieved from corporate compliance rules based on semantic similarity:</span>
            
            <div className="rounded-xl bg-slate-950 border border-slate-800 text-white p-4 font-mono text-[11px] leading-relaxed">
              <div className="flex items-center gap-1.5 text-emerald-400 border-b border-slate-800 pb-2 mb-2">
                <CheckCircle2 className="h-4 w-4" /> Recommended Action Protocol:
              </div>
              <p className="text-slate-300 font-sans text-xs italic">"{insights?.suggestedAction}"</p>
            </div>
          </div>

          {/* Card: Interactive RAG Advisor Chat Panel */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-md flex flex-col h-[520px]">
            
            {/* Chat header */}
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center gap-2 text-left rounded-t-2xl">
              <div className="h-8 w-8 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                <MessageCircle className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1">
                  Gemini RAG Advisor <Sparkles className="h-3 w-3 text-indigo-600 animate-pulse" />
                </h3>
                <p className="text-[9px] text-slate-400">Context-Aware customer reply advisor</p>
              </div>
            </div>

            {/* Chat message streams */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 max-h-[300px]">
              {chatHistory.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[85%] rounded-2xl p-3 text-xs leading-normal text-left ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white font-medium rounded-tr-none'
                      : 'bg-slate-50 text-slate-800 rounded-tl-none border border-slate-200'
                  }`}>
                    {msg.text.split('\n').map((line, lidx) => (
                      <span key={lidx} className="block mt-0.5">{line}</span>
                    ))}
                  </div>
                </div>
              ))}
              
              {isSendingChat && (
                <div className="flex justify-start">
                  <div className="bg-slate-50 rounded-2xl rounded-tl-none p-3 text-xs text-slate-400 flex items-center gap-2 border border-slate-200">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                    Advisor is drafting resolution...
                  </div>
                </div>
              )}
              <div ref={chatBottomRef} />
            </div>

            {/* Quick chat starters */}
            <div className="px-4 py-2 bg-slate-50/50 border-t border-slate-200 flex flex-wrap gap-1.5 text-left max-h-[110px] overflow-y-auto">
              {chatStarters.map((starter, i) => (
                <button
                  key={i}
                  onClick={() => handleSendChat(undefined, starter)}
                  disabled={isSendingChat}
                  className="bg-white hover:bg-indigo-50 border border-slate-200 text-slate-600 text-[10px] px-2.5 py-1 rounded-full transition-all text-left font-medium"
                >
                  {starter}
                </button>
              ))}
            </div>

            {/* Chat inputs */}
            <form onSubmit={handleSendChat} className="p-3 border-t border-slate-200 bg-white rounded-b-2xl flex gap-2">
              <input
                type="text"
                placeholder="Ask Gemini to draft replies, reply emails..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                disabled={isSendingChat}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all bg-slate-50 text-slate-800"
                id="insights-chat-input"
              />
              <button
                type="submit"
                disabled={isSendingChat || !chatInput.trim()}
                className="rounded-xl bg-indigo-600 hover:bg-indigo-700 p-2 text-white transition-all disabled:opacity-50"
                id="insights-chat-send-btn"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>

          </div>

        </div>

      </div>

    </div>
  );
}
