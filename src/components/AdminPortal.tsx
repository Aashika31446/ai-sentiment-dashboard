import React, { useState, useEffect } from 'react';
import { KnowledgeBaseArticle, SystemLog, ModelConfig } from '../types';
import {
  Settings,
  BookOpen,
  Terminal,
  FileText,
  Plus,
  Trash2,
  Sliders,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  Loader2,
  FolderOpen
} from 'lucide-react';

interface AdminPortalProps {
  modelConfig: ModelConfig;
  onUpdateModelConfig: (config: ModelConfig) => Promise<void>;
  knowledgeBase: KnowledgeBaseArticle[];
  onAddKbArticle: (article: Omit<KnowledgeBaseArticle, 'id'>) => Promise<void>;
  onDeleteKbArticle: (id: string) => Promise<void>;
  systemLogs: SystemLog[];
  onClearLogs: () => Promise<void>;
}

export default function AdminPortal({
  modelConfig,
  onUpdateModelConfig,
  knowledgeBase,
  onAddKbArticle,
  onDeleteKbArticle,
  systemLogs,
  onClearLogs
}: AdminPortalProps) {
  // Tabs: 'kb' | 'ai' | 'logs' | 'reports'
  const [activeTab, setActiveTab] = useState<'kb' | 'ai' | 'logs' | 'reports'>('kb');

  // Add KB state
  const [kbTitle, setKbTitle] = useState('');
  const [kbCategory, setKbCategory] = useState('Product Quality');
  const [kbContent, setKbContent] = useState('');
  const [isAddingKb, setIsAddingKb] = useState(false);

  // Update AI state
  const [tempConfig, setTempConfig] = useState<ModelConfig>({ ...modelConfig });
  const [isUpdatingAi, setIsUpdatingAi] = useState(false);
  const [aiSuccessMessage, setAiSuccessMessage] = useState(false);

  // Reports generator state
  const [reportRange, setReportRange] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [generatedReport, setGeneratedReport] = useState<any>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  // Sync state when model config shifts
  useEffect(() => {
    setTempConfig({ ...modelConfig });
  }, [modelConfig]);

  const handleAddKb = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kbTitle.trim() || !kbContent.trim()) return;
    setIsAddingKb(true);
    try {
      await onAddKbArticle({
        title: kbTitle,
        category: kbCategory,
        content: kbContent
      });
      setKbTitle('');
      setKbContent('');
    } catch (err) {
      console.error(err);
    } finally {
      setIsAddingKb(false);
    }
  };

  const handleSaveAi = async () => {
    setIsUpdatingAi(true);
    setAiSuccessMessage(false);
    try {
      await onUpdateModelConfig(tempConfig);
      setAiSuccessMessage(true);
      setTimeout(() => setAiSuccessMessage(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsUpdatingAi(false);
    }
  };

  const handleGenerateReport = async () => {
    setIsGeneratingReport(true);
    setGeneratedReport(null);
    try {
      const res = await fetch(`/api/reports/generate?range=${reportRange}`);
      if (!res.ok) throw new Error("Could not compile executive report.");
      const json = await res.json();
      setGeneratedReport(json);
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingReport(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 animate-in fade-in duration-300">
      
      {/* Sidebar navigation tabs */}
      <div className="lg:col-span-3 space-y-2">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-1 text-left">
          <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-2.5">
            Admin Modules
          </span>
          
          <button
            onClick={() => setActiveTab('kb')}
            className={`w-full rounded-xl px-3 py-2.5 text-xs font-semibold flex items-center gap-2.5 transition-all ${
              activeTab === 'kb' 
                ? 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-700' 
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
            id="admin-tab-kb"
          >
            <BookOpen className="h-4.5 w-4.5" />
            Knowledge Base RAG
          </button>
          
          <button
            onClick={() => setActiveTab('ai')}
            className={`w-full rounded-xl px-3 py-2.5 text-xs font-semibold flex items-center gap-2.5 transition-all ${
              activeTab === 'ai' 
                ? 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-700' 
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
            id="admin-tab-ai"
          >
            <Sliders className="h-4.5 w-4.5" />
            AI Model Controls
          </button>
          
          <button
            onClick={() => setActiveTab('logs')}
            className={`w-full rounded-xl px-3 py-2.5 text-xs font-semibold flex items-center gap-2.5 transition-all ${
              activeTab === 'logs' 
                ? 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-700' 
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
            id="admin-tab-logs"
          >
            <Terminal className="h-4.5 w-4.5" />
            System Live Logs
          </button>

          <button
            onClick={() => setActiveTab('reports')}
            className={`w-full rounded-xl px-3 py-2.5 text-xs font-semibold flex items-center gap-2.5 transition-all ${
              activeTab === 'reports' 
                ? 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-700' 
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
            id="admin-tab-reports"
          >
            <FileText className="h-4.5 w-4.5" />
            Executive Reports
          </button>

        </div>
      </div>

      {/* Main Tab Panels content container */}
      <div className="lg:col-span-9">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm min-h-[500px] text-left">
          
          {/* TAB 1: KNOWLEDGE BASE RAG */}
          {activeTab === 'kb' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div>
                <h3 className="font-sans text-base font-bold text-slate-800 flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-indigo-600" /> RAG Knowledge Base Articles
                </h3>
                <p className="text-xs text-slate-500 mt-1">Articles are scanned by the TF-IDF vector database to provide relevant resolution context for customer feedback</p>
              </div>

              {/* Grid: KB items vs Add KB Form */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 border-t border-slate-100 pt-5">
                
                {/* List items block */}
                <div className="lg:col-span-7 space-y-4 max-h-[440px] overflow-y-auto pr-1">
                  {knowledgeBase.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-400 border border-dashed border-slate-300 rounded-xl bg-slate-50">No articles loaded.</div>
                  ) : (
                    knowledgeBase.map((art) => (
                      <div key={art.id} className="rounded-xl border border-slate-200 p-4 relative bg-slate-50 hover:bg-white transition hover:shadow-sm">
                        <button
                          onClick={() => onDeleteKbArticle(art.id)}
                          className="absolute top-4 right-4 text-slate-400 hover:text-red-600 p-1 rounded-lg hover:bg-red-50 transition"
                          title="Delete article"
                          id={`delete-kb-btn-${art.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                        <span className="rounded-full bg-indigo-50 border border-indigo-100 px-2 py-0.5 text-[9px] font-bold text-indigo-700 uppercase tracking-wider">
                          {art.category}
                        </span>
                        <h4 className="font-bold text-slate-800 text-sm mt-1.5">{art.title}</h4>
                        <p className="text-xs text-slate-500 whitespace-pre-line leading-relaxed mt-2.5 bg-white p-2.5 rounded-lg border border-slate-200">{art.content}</p>
                      </div>
                    ))
                  )}
                </div>

                {/* Form to Create KB item */}
                <div className="lg:col-span-5 bg-slate-50 rounded-2xl p-5 border border-slate-200">
                  <h4 className="font-bold text-slate-800 text-sm mb-4 flex items-center gap-1.5">
                    <Plus className="h-4 w-4 text-indigo-600" /> Create Support Protocol
                  </h4>
                  <form onSubmit={handleAddKb} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Article Title</label>
                      <input
                        type="text"
                        placeholder="e.g. Compensation for Lost Deliveries"
                        value={kbTitle}
                        onChange={(e) => setKbTitle(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all"
                        required
                        id="admin-kb-title"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Trigger Category</label>
                      <select
                        value={kbCategory}
                        onChange={(e) => setKbCategory(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all"
                        id="admin-kb-category"
                      >
                        <option value="Product Quality">Product Quality</option>
                        <option value="Customer Service">Customer Service</option>
                        <option value="Shipping">Shipping</option>
                        <option value="UI/UX">UI/UX</option>
                        <option value="Pricing">Pricing</option>
                        <option value="General">General</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Resolution Content (Context instructions)</label>
                      <textarea
                        rows={6}
                        placeholder="Outline the rules, step-by-step scripts, and refund offers Gemini should inject into its recommendations..."
                        value={kbContent}
                        onChange={(e) => setKbContent(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all leading-relaxed"
                        required
                        id="admin-kb-content"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isAddingKb || !kbTitle.trim() || !kbContent.trim()}
                      className="w-full rounded-xl bg-indigo-600 text-white py-2 text-xs font-semibold hover:bg-indigo-700 shadow-sm transition-all disabled:opacity-50"
                      id="admin-kb-submit-btn"
                    >
                      {isAddingKb ? 'Creating...' : 'Append Article'}
                    </button>
                  </form>
                </div>

              </div>
            </div>
          )}

          {/* TAB 2: AI MODEL TUNING */}
          {activeTab === 'ai' && (
            <div className="space-y-6 animate-in fade-in duration-200 max-w-xl">
              <div>
                <h3 className="font-sans text-base font-bold text-slate-800 flex items-center gap-2">
                  <Sliders className="h-5 w-5 text-indigo-600" /> AI Model & Pipeline Settings
                </h3>
                <p className="text-xs text-slate-500 mt-1">Configure active Gemini models, system instructions, and LLM temperature parameters</p>
              </div>

              <div className="space-y-5 border-t border-slate-100 pt-5">
                
                {aiSuccessMessage && (
                  <div className="flex items-center gap-2 rounded-xl bg-emerald-500/15 border border-emerald-500/25 p-3 text-emerald-800 text-xs font-semibold animate-in slide-in-from-top-2 duration-200">
                    <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" /> Configuration saved & initialized successfully inside running process!
                  </div>
                )}

                {/* Select Model Alias */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Gemini LLM model</label>
                  <select
                    value={tempConfig.modelName}
                    onChange={(e) => setTempConfig({ ...tempConfig, modelName: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white text-slate-700 font-semibold"
                    id="admin-ai-model-select"
                  >
                    <option value="gemini-3.5-flash">gemini-3.5-flash (Standard - Recommended)</option>
                    <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite (Lite - Faster)</option>
                    <option value="gemini-3.1-pro-preview">gemini-3.1-pro-preview (Paid Model Flow)</option>
                  </select>
                </div>

                {/* Model temperature slider */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-xs font-bold text-slate-700">Temperature Polarity</label>
                    <span className="font-mono text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
                      {tempConfig.temperature}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={tempConfig.temperature}
                    onChange={(e) => setTempConfig({ ...tempConfig, temperature: Number(e.target.value) })}
                    className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                    id="admin-ai-temp-slider"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                    <span>0.0 (Deterministic / Analytical)</span>
                    <span>1.0 (Creative / Exploratory)</span>
                  </div>
                </div>

                {/* Thinking level */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Gemini Thinking Level</label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(['MINIMAL', 'LOW', 'HIGH'] as const).map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setTempConfig({ ...tempConfig, thinkingLevel: level })}
                        className={`rounded-xl border p-3 text-xs font-semibold text-center transition-all ${
                          tempConfig.thinkingLevel === level
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                        id={`ai-thinking-btn-${level.toLowerCase()}`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                  <span className="block text-[10px] text-slate-400 mt-2 leading-relaxed">
                    *Thinking controls the depth of logical processing blocks. STANDARD (LOW) optimizes latency vs. analytical performance.
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleSaveAi}
                  disabled={isUpdatingAi}
                  className="w-full sm:w-auto rounded-xl bg-indigo-600 text-white px-5 py-2.5 text-xs font-semibold hover:bg-indigo-700 shadow-sm transition-all disabled:opacity-50 inline-flex items-center gap-1.5 justify-center"
                  id="admin-ai-save-btn"
                >
                  {isUpdatingAi ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                    </>
                  ) : 'Apply Configuration'}
                </button>

              </div>
            </div>
          )}

          {/* TAB 3: SYSTEM LOGS TERMINAL */}
          {activeTab === 'logs' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-sans text-base font-bold text-slate-800 flex items-center gap-2">
                    <Terminal className="h-5 w-5 text-indigo-600" /> Pipeline Debug Logs
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">Real-time telemetry showing pre-processing streams, DB operations, and Gemini prompts</p>
                </div>
                <button
                  onClick={onClearLogs}
                  className="rounded-xl border border-slate-200 hover:bg-red-50 hover:text-red-700 text-xs px-3 py-1.5 text-slate-600 font-semibold transition-all inline-flex items-center gap-1.5"
                  id="admin-clear-logs-btn"
                >
                  <Trash2 className="h-4 w-4" /> Clear Logs
                </button>
              </div>

              {/* Terminal box */}
              <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 font-mono text-[11px] text-slate-300 h-96 overflow-y-auto space-y-1.5 leading-relaxed text-left">
                {systemLogs.map((log) => (
                  <div key={log.id} className="flex items-start gap-2">
                    <span className="text-slate-500 shrink-0 select-none">
                      [{new Date(log.timestamp).toLocaleTimeString()}]
                    </span>
                    <span className={`font-bold shrink-0 select-none ${
                      log.level === 'AI' 
                        ? 'text-fuchsia-400' 
                        : log.level === 'DB' 
                        ? 'text-emerald-400' 
                        : log.level === 'WARNING' 
                        ? 'text-amber-400 font-bold' 
                        : log.level === 'ERROR' 
                        ? 'text-red-400 font-bold animate-pulse' 
                        : 'text-indigo-400'
                    }`}>
                      {log.level}
                    </span>
                    <span className="text-slate-300">{log.message}</span>
                  </div>
                ))}
                {systemLogs.length === 0 && (
                  <div className="text-slate-500 py-24 text-center">No terminal streams. Submit feedback to trigger telemetry logs.</div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: EXECUTIVE REPORTS */}
          {activeTab === 'reports' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div>
                <h3 className="font-sans text-base font-bold text-slate-800 flex items-center gap-2">
                  <FileText className="h-5 w-5 text-indigo-600" /> Sentiment Executive Reports
                </h3>
                <p className="text-xs text-slate-500 mt-1">Compile AI-generated corporate briefings outlining strategic user sentiments, complaints, and recommendations</p>
              </div>

              {/* Select Report parameters */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center border-t border-slate-100 pt-5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-700">Select summary timeline:</span>
                  <select
                    value={reportRange}
                    onChange={(e) => setReportRange(e.target.value as any)}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white text-slate-700 font-semibold"
                    id="report-range-select"
                  >
                    <option value="daily">Daily Strategic Review (1 day)</option>
                    <option value="weekly">Weekly Intelligence Summary (7 days)</option>
                    <option value="monthly">Monthly Executive Report (30 days)</option>
                  </select>
                </div>

                <button
                  onClick={handleGenerateReport}
                  disabled={isGeneratingReport}
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-1.5 text-xs font-bold shadow-md hover:shadow-indigo-100/50 transition-all disabled:opacity-50 inline-flex items-center gap-1.5 justify-center"
                  id="generate-report-btn"
                >
                  {isGeneratingReport ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Drafting briefings...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" /> Compile Report
                    </>
                  )}
                </button>
              </div>

              {/* Render drafted Markdown briefing */}
              {generatedReport && (
                <div className="rounded-2xl border border-slate-200 p-6 bg-slate-50 text-left animate-in fade-in duration-300 space-y-4">
                  <div className="flex items-center justify-between border-b border-indigo-100/50 pb-3">
                    <div>
                      <span className="rounded-full bg-indigo-600 text-white text-[9px] font-bold uppercase tracking-wider px-2 py-0.5">
                        Draft Complete
                      </span>
                      <h4 className="font-extrabold text-slate-800 text-base mt-2">{generatedReport.title}</h4>
                      <p className="text-[10px] text-slate-400 mt-1">Compiled on {new Date(generatedReport.timestamp).toLocaleString()} • AI summary scale</p>
                    </div>
                    
                    {/* Tiny metrics stats block inside report */}
                    <div className="grid grid-cols-2 gap-2 text-right">
                      <div className="text-[10px]">
                        <span className="text-slate-400 block">Total Catalog:</span>
                        <strong className="text-slate-800 font-mono">{generatedReport.metrics?.total} items</strong>
                      </div>
                      <div className="text-[10px]">
                        <span className="text-slate-400 block">Average Score:</span>
                        <strong className="text-slate-800 font-mono">{generatedReport.metrics?.avgRating}/5★</strong>
                      </div>
                    </div>
                  </div>

                  {/* Render content */}
                  <div className="prose prose-sm font-sans text-xs text-slate-700 max-h-96 overflow-y-auto whitespace-pre-line leading-relaxed bg-white rounded-xl p-5 border border-slate-200 shadow-inner">
                    {generatedReport.reportContent}
                  </div>
                  
                  <div className="text-right">
                    <button
                      onClick={() => window.print()}
                      className="rounded-xl border border-slate-200 hover:bg-slate-50 text-xs px-3.5 py-2 text-slate-700 font-bold transition-all shadow-sm"
                      id="print-report-btn"
                    >
                      Print Briefing
                    </button>
                  </div>
                </div>
              )}

              {!generatedReport && !isGeneratingReport && (
                <div className="py-20 border border-dashed border-slate-300 rounded-2xl text-center space-y-3.5 bg-slate-50/50">
                  <FileText className="h-10 w-10 text-slate-400 mx-auto" />
                  <p className="text-xs text-slate-400 max-w-sm mx-auto leading-normal">
                    Click 'Compile Report' to query Gemini and generate executive strategic summaries of feedback parameters, core clusters, and SLA health indicators.
                  </p>
                </div>
              )}

            </div>
          )}

        </div>
      </div>

    </div>
  );
}
