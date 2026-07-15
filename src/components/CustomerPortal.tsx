import React, { useState, useRef, useEffect } from 'react';
import { Feedback } from '../types';
import {
  MessageSquare,
  Mic,
  MicOff,
  UploadCloud,
  Loader2,
  CheckCircle2,
  Smile,
  AlertCircle,
  FileText,
  Workflow,
  Sparkles,
  ArrowRight,
  BookOpen
} from 'lucide-react';

interface CustomerPortalProps {
  onSubmitFeedback: (data: {
    text: string;
    rating: number;
    category: string;
    source: 'web_form' | 'voice_recording' | 'csv_upload' | 'pdf_upload';
    userName?: string;
    language?: string;
  }) => Promise<any>;
}

export default function CustomerPortal({ onSubmitFeedback }: CustomerPortalProps) {
  // Input states
  const [text, setText] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [category, setCategory] = useState('Product Quality');
  const [userName, setUserName] = useState('');
  const [language, setLanguage] = useState('en');

  // Interactive states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successResult, setSuccessResult] = useState<any>(null);
  const [dragActive, setDragActive] = useState(false);

  // Simulated voice states
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioLevels, setAudioLevels] = useState<number[]>(Array(18).fill(4));
  const recordTimerRef = useRef<NodeJS.Timeout | null>(null);
  const audioAnimateRef = useRef<number | null>(null);

  // File Upload states
  const [uploadedFile, setUploadedFile] = useState<{ name: string; size: string; type: string } | null>(null);

  // Audio equalizer simulation
  useEffect(() => {
    if (isRecording) {
      recordTimerRef.current = setInterval(() => {
        setRecordingSeconds(prev => prev + 1);
      }, 1000);

      const animateAudio = () => {
        setAudioLevels(Array(18).fill(0).map(() => Math.floor(Math.random() * 32) + 6));
        audioAnimateRef.current = requestAnimationFrame(animateAudio);
      };
      animateAudio();
    } else {
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      if (audioAnimateRef.current) cancelAnimationFrame(audioAnimateRef.current);
      setRecordingSeconds(0);
      setAudioLevels(Array(18).fill(4));
    }

    return () => {
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      if (audioAnimateRef.current) cancelAnimationFrame(audioAnimateRef.current);
    };
  }, [isRecording]);

  const handleStartRecording = () => {
    setIsRecording(true);
    setSuccessResult(null);
  };

  const handleStopRecording = () => {
    setIsRecording(false);
    // Insert simulated transcript based on randomly generated customer scenarios
    const transcripts = [
      "I am so frustrated because the delivery was delayed by three days. No one contacted me from support and I need this for my weekend event.",
      "The layout is extremely neat and fast. I love the new dark theme, but the subscription charges went up without any discount option.",
      "The app crashed twice when I tried to export my CSV tables. Please patch this bug as soon as possible, thank you.",
      "Amazing service! The team answered my question in five minutes. Highly recommended and absolutely perfect core template."
    ];
    const picked = transcripts[Math.floor(Math.random() * transcripts.length)];
    setText(picked);
    
    // Guess category from keywords
    if (picked.includes("delivery") || picked.includes("delayed")) setCategory("Shipping");
    else if (picked.includes("pricing") || picked.includes("charges") || picked.includes("discount")) setCategory("Pricing");
    else if (picked.includes("crashed") || picked.includes("bug")) setCategory("UI/UX");
    else setCategory("Customer Service");
    
    setRating(picked.includes("Amazing") || picked.includes("love") ? 5 : picked.includes("crashed") || picked.includes("frustrated") ? 2 : 3);
  };

  // Drag and drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processUploadedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processUploadedFile(e.target.files[0]);
    }
  };

  const processUploadedFile = (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['csv', 'txt', 'pdf'].includes(ext || '')) {
      alert("Unsupported file format! Please upload .csv, .txt, or .pdf files.");
      return;
    }

    setUploadedFile({
      name: file.name,
      size: `${(file.size / 1024).toFixed(1)} KB`,
      type: ext || 'txt'
    });

    // Simulated content parsing based on file name
    let sampleText = "";
    if (ext === 'csv') {
      sampleText = "Michael, 1, Pricing, 'I am extremely angry. The subscription pricing is ridiculous and too expensive. Cancel my subscription immediately.'\nEmma Watson, 3, Customer Service, 'The quality is good but customer support representative was very slow to reply.'";
      setCategory("Pricing");
      setRating(1);
    } else if (ext === 'pdf') {
      sampleText = "Technical Incident Report: App crashes when attempting to auto-save custom draft templates inside the developer sandbox. High severity frustration.";
      setCategory("UI/UX");
      setRating(2);
    } else {
      sampleText = "The shipping is incredibly fast and delivery came well packed. Great communication from logistics partner.";
      setCategory("Shipping");
      setRating(5);
    }

    setText(sampleText);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    setIsSubmitting(true);
    setSuccessResult(null);

    const source = uploadedFile 
      ? (uploadedFile.type === 'csv' ? 'csv_upload' : 'pdf_upload')
      : (recordingSeconds > 0 ? 'voice_recording' : 'web_form');

    try {
      const response = await onSubmitFeedback({
        text,
        rating,
        category,
        source: source as any,
        userName: userName.trim() || undefined,
        language
      });
      setSuccessResult(response);
      setText('');
      setUploadedFile(null);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      
      {/* Form Submission Block */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-sans text-lg font-bold text-slate-800 flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-indigo-600" /> Submit Customer Voice
            </h2>
            <p className="text-xs text-slate-500 mt-1">Submit feedback to trigger real-time AI and RAG analytics pipeline</p>
          </div>
          <span className="rounded-full bg-green-50 border border-green-100 px-2 py-1 text-[10px] font-bold text-green-700 uppercase tracking-wide">
            Live Stream
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          
          {/* User & metadata line */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Your Name (Optional)</label>
              <input
                type="text"
                placeholder="e.g. Alex Rivera"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-slate-50 text-slate-800 transition-all"
                id="customer-name-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Feedback Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white text-slate-700 font-medium transition-all"
                id="customer-lang-input"
              >
                <option value="en">English (en)</option>
                <option value="ja">日本語 (ja)</option>
                <option value="es">Español (es)</option>
                <option value="fr">Français (fr)</option>
                <option value="de">Deutsch (de)</option>
              </select>
            </div>
          </div>

          {/* Source Selectors: Text / Voice / File Upload */}
          <div className="border-t border-slate-100 pt-4">
            <span className="block text-xs font-semibold text-slate-600 mb-3">Choose Input Source</span>
            <div className="grid grid-cols-2 gap-3">
              
              {/* Voice recording button */}
              <button
                type="button"
                onClick={isRecording ? handleStopRecording : handleStartRecording}
                className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-semibold transition ${
                  isRecording 
                    ? 'border-red-200 bg-red-50 text-red-700 animate-pulse' 
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
                id="customer-voice-btn"
              >
                {isRecording ? (
                  <>
                    <MicOff className="h-4 w-4 text-red-600" />
                    Stop ({recordingSeconds}s)
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4 text-slate-500" />
                    Record Audio (Whisper)
                  </>
                )}
              </button>

              {/* Drag Drop File Input Dummy Trigger */}
              <label className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer transition-all">
                <UploadCloud className="h-4 w-4 text-slate-500" />
                Upload CSV / TXT / PDF
                <input
                  type="file"
                  onChange={handleFileChange}
                  accept=".csv,.txt,.pdf"
                  className="hidden"
                />
              </label>

            </div>
          </div>

          {/* Equalizer animation when voice active */}
          {isRecording && (
            <div className="rounded-xl bg-red-50/30 border border-red-100 p-4 flex flex-col items-center justify-center">
              <span className="text-[10px] text-red-600 font-bold tracking-wider uppercase mb-3">Live Mic Voice Processing...</span>
              <div className="flex items-end gap-[3px] h-10 px-6">
                {audioLevels.map((lvl, idx) => (
                  <div
                    key={idx}
                    className="w-1.5 bg-red-500 rounded-full transition-all duration-75"
                    style={{ height: `${lvl}%` }}
                  />
                ))}
              </div>
              <p className="text-xs text-red-500 mt-3 font-medium">Click red 'Stop' button to finish & convert speech to text</p>
            </div>
          )}

          {/* Drag & Drop File Area */}
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            className={`rounded-xl border border-dashed p-4 text-center transition ${
              dragActive 
                ? 'border-indigo-500 bg-indigo-50/20' 
                : 'border-slate-200 bg-slate-50'
            }`}
          >
            {uploadedFile ? (
              <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl p-2 max-w-sm mx-auto">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-indigo-600" />
                  <div className="text-left">
                    <p className="text-xs font-bold text-slate-800 truncate max-w-[180px]">{uploadedFile.name}</p>
                    <p className="text-[10px] text-slate-400">{uploadedFile.size}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => { setUploadedFile(null); setText(''); }}
                  className="text-xs font-bold text-red-600 hover:text-red-800"
                >
                  Clear
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-400 leading-normal">
                Drag and drop customer feedback sheets or files here to auto-fill.<br />
                Supports <strong className="text-slate-600">.csv</strong>, <strong className="text-slate-600">.txt</strong>, or <strong className="text-slate-600">.pdf</strong>
              </p>
            )}
          </div>

          {/* Feedback Text Area */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Feedback Content</label>
            <textarea
              rows={4}
              placeholder="How was your experience? Type, record, or upload a file above..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-slate-50 text-slate-800 transition-all leading-relaxed"
              required
              id="customer-text-area"
            />
          </div>

          {/* Category & Stars Rating Line */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Feedback Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white text-slate-700 font-medium transition-all"
                id="customer-category-select"
              >
                <option value="Product Quality">Product Quality</option>
                <option value="Customer Service">Customer Service</option>
                <option value="Shipping">Shipping</option>
                <option value="UI/UX">UI/UX</option>
                <option value="Pricing">Pricing</option>
                <option value="General">General</option>
              </select>
            </div>
            
            {/* Custom Stars Rating Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">User Score (Rating)</label>
              <div className="flex items-center space-x-1.5 h-[38px]">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1 focus:outline-none transition-transform hover:scale-110"
                    id={`rating-star-${star}`}
                  >
                    <Smile
                      className={`h-6 w-6 ${
                        star <= rating 
                          ? 'fill-amber-400 text-amber-500' 
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
                <span className="text-xs font-bold text-slate-600 ml-2">({rating}/5 stars)</span>
              </div>
            </div>
          </div>

          {/* Submit Action */}
          <button
            type="submit"
            disabled={isSubmitting || !text.trim()}
            className="w-full rounded-xl bg-indigo-600 py-3 text-xs font-bold text-white hover:bg-indigo-700 hover:shadow-indigo-100/50 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            id="customer-submit-btn"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Executing NLP Pipeline & Gemini AI...
              </>
            ) : (
              <>
                Analyze Feedback
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

        </form>
      </div>

      {/* Real-time Pipeline Visualizer */}
      <div className="lg:col-span-5 bg-slate-900 rounded-2xl border border-slate-800 p-6 text-white shadow-xl flex flex-col justify-between">
        
        {/* Visual Pipeline Header */}
        <div>
          <div className="flex items-center justify-between mb-5 border-b border-slate-800 pb-3">
            <span className="font-mono text-xs font-semibold text-indigo-400 flex items-center gap-1.5 uppercase">
              <Workflow className="h-4 w-4" /> System NLP Analyzer
            </span>
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
          </div>

          {isSubmitting ? (
            <div className="py-20 text-center space-y-4">
              <Loader2 className="h-8 w-8 animate-spin text-indigo-400 mx-auto" />
              <p className="font-mono text-xs text-slate-400">Pumping text to Express API...</p>
              <div className="text-left max-w-xs mx-auto text-[11px] font-mono text-slate-500 space-y-1 bg-slate-950 p-3 rounded-lg border border-slate-800">
                <div>[0.1s] Sanitizing feedback string...</div>
                <div>[0.2s] Applying stopword filters...</div>
                <div>[0.3s] Fetching context articles (RAG)...</div>
                <div>[0.5s] Dispaching telemetry payload to Gemini...</div>
              </div>
            </div>
          ) : successResult ? (
            <div className="space-y-4 animate-in fade-in duration-300">
              
              {/* Process Successful Banner */}
              <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3 text-emerald-400 text-xs font-semibold">
                <CheckCircle2 className="h-4.5 w-4.5" /> Core pipeline completed successfully!
              </div>

              {/* Step 1: Preprocessed string */}
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-left font-mono">
                <span className="text-[10px] text-slate-500 uppercase font-bold">1. Cleaned Tokens (Lowercased & Stopwords Removed)</span>
                <p className="text-xs text-indigo-300 leading-normal mt-1.5">{successResult.nlp?.cleanedText || 'None'}</p>
              </div>

              {/* Step 2: Named Entities */}
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-left font-mono">
                <span className="text-[10px] text-slate-500 uppercase font-bold">2. Extracted Entities & Keywords</span>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {successResult.nlp?.namedEntities?.map((ent: any, idx: number) => (
                    <span key={idx} className="bg-indigo-950/80 border border-indigo-900/60 text-indigo-300 text-[10px] px-2 py-0.5 rounded-md">
                      {ent.entity} ({ent.type})
                    </span>
                  ))}
                  {successResult.nlp?.keywords?.map((keyw: any, idx: number) => (
                    <span key={idx} className="bg-slate-800 text-slate-300 text-[10px] px-2 py-0.5 rounded-md">
                      #{keyw}
                    </span>
                  ))}
                </div>
              </div>

              {/* Step 3: Sentiment & Confidence */}
              <div className="grid grid-cols-2 gap-3 font-mono">
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-left">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">3. Sentiment Score</span>
                  <div className="flex items-center gap-1.5 mt-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${
                      successResult.sentiment?.label === "Positive" 
                        ? 'bg-emerald-400' 
                        : successResult.sentiment?.label === "Negative" 
                        ? 'bg-rose-400' 
                        : 'bg-amber-400'
                    }`} />
                    <span className="text-xs font-bold text-white">{successResult.sentiment?.label}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 block mt-1">Conf: {Math.round(successResult.sentiment?.confidence * 100)}%</span>
                </div>
                
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-left">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">4. Emotion Detected</span>
                  <p className="text-xs font-bold text-white mt-2 capitalize">{successResult.emotion?.primary}</p>
                  <span className="text-[10px] text-slate-400 block mt-1">Conf: {Math.round(successResult.emotion?.confidence * 100)}%</span>
                </div>
              </div>

              {/* Step 4: AI Summary / Recommendations */}
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-left font-mono">
                <span className="text-[10px] text-indigo-400 font-bold uppercase flex items-center gap-1">
                  <Sparkles className="h-3 w-3" /> 5. RAG Action Items & Explanations
                </span>
                <p className="text-xs text-slate-300 leading-relaxed mt-2 italic">"{successResult.insights?.summary}"</p>
                <div className="mt-2.5 border-t border-slate-900 pt-2.5">
                  <span className="text-[9px] text-slate-500 block uppercase font-bold">Retrieved Support Action:</span>
                  <p className="text-[11px] text-emerald-400 leading-normal mt-1">{successResult.insights?.suggestedAction}</p>
                </div>
              </div>

            </div>
          ) : (
            <div className="py-20 text-center space-y-4">
              <Workflow className="h-10 w-10 text-slate-700 mx-auto" />
              <p className="text-sm font-semibold text-slate-400">Waiting for Customer Submit...</p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto leading-normal">
                When you submit feedback, the real-time preprocessing, token cleansing, and LLM analysis will print here step-by-step.
              </p>
            </div>
          )}
        </div>

        {/* Console Footnote */}
        <div className="border-t border-slate-800 pt-3 text-left font-mono text-[10px] text-slate-500 flex items-center justify-between mt-6">
          <span>System state: Operational</span>
          <span className="text-indigo-400 uppercase">Interactive pipeline</span>
        </div>

      </div>
    </div>
  );
}
