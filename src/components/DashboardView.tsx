import React, { useState } from 'react';
import { Feedback, DashboardStats } from '../types';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart as ReBarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  AreaChart as ReAreaChart,
  Area
} from 'recharts';
import {
  TrendingUp,
  MessageSquare,
  Smile,
  Frown,
  Meh,
  Activity,
  Search,
  Filter,
  Download,
  FileSpreadsheet,
  FileText,
  Calendar,
  AlertTriangle,
  ArrowUpRight,
  Sparkles,
  ChevronRight,
  Hash
} from 'lucide-react';

interface DashboardViewProps {
  feedbacks: (Feedback & { sentiment?: any; emotion?: any; nlp?: any })[];
  onSelectFeedback: (id: string) => void;
  onUpdateStatus: (id: string, status: 'Pending' | 'Resolved' | 'Escalated') => void;
  onDeleteFeedback: (id: string) => void;
}

export default function DashboardView({
  feedbacks,
  onSelectFeedback,
  onUpdateStatus,
  onDeleteFeedback
}: DashboardViewProps) {
  // Filter states
  const [search, setSearch] = useState('');
  const [selectedSentiment, setSelectedSentiment] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedLanguage, setSelectedLanguage] = useState('All');
  const [tagFilter, setTagFilter] = useState('');

  // 1. Math Statistics
  const total = feedbacks.length;
  const positiveFeedbacks = feedbacks.filter(f => f.sentiment?.label === "Positive");
  const negativeFeedbacks = feedbacks.filter(f => f.sentiment?.label === "Negative");
  const neutralFeedbacks = feedbacks.filter(f => f.sentiment?.label === "Neutral");

  const positivePct = total > 0 ? Math.round((positiveFeedbacks.length / total) * 100) : 0;
  const negativePct = total > 0 ? Math.round((negativeFeedbacks.length / total) * 100) : 0;
  const neutralPct = total > 0 ? Math.round((neutralFeedbacks.length / total) * 100) : 0;

  const averageRating = total > 0 ? Number((feedbacks.reduce((sum, f) => sum + f.rating, 0) / total).toFixed(1)) : 0.0;
  
  // CSAT Score = % of 4 and 5 star reviews
  const csatScore = total > 0 ? Math.round((feedbacks.filter(f => f.rating >= 4).length / total) * 100) : 0;

  // Filter lists
  const filteredFeedbacks = feedbacks.filter(f => {
    const matchesSearch = f.text.toLowerCase().includes(search.toLowerCase()) || 
                          f.userName.toLowerCase().includes(search.toLowerCase());
    const matchesSentiment = selectedSentiment === 'All' || f.sentiment?.label === selectedSentiment;
    const matchesCategory = selectedCategory === 'All' || f.category === selectedCategory;
    const matchesLanguage = selectedLanguage === 'All' || f.language === selectedLanguage;
    const matchesTag = !tagFilter || (f.nlp?.keywords || []).map((k: string) => k.toLowerCase()).includes(tagFilter.toLowerCase());

    return matchesSearch && matchesSentiment && matchesCategory && matchesLanguage && matchesTag;
  });

  // 2. Prepare charts data
  // A. Sentiment Distribution (Pie Chart)
  const sentimentChartData = [
    { name: 'Positive', value: positiveFeedbacks.length, color: '#10b981' },
    { name: 'Negative', value: negativeFeedbacks.length, color: '#f43f5e' },
    { name: 'Neutral', value: neutralFeedbacks.length, color: '#f59e0b' }
  ].filter(item => item.value > 0);

  // B. Category Distribution (Bar Chart)
  const categoriesList = ['Product Quality', 'Customer Service', 'Shipping', 'UI/UX', 'Pricing', 'General'];
  const categoryChartData = categoriesList.map(cat => {
    const catReviews = feedbacks.filter(f => f.category === cat);
    const pos = catReviews.filter(f => f.sentiment?.label === "Positive").length;
    const neg = catReviews.filter(f => f.sentiment?.label === "Negative").length;
    return {
      category: cat,
      Total: catReviews.length,
      Positive: pos,
      Negative: neg
    };
  });

  // C. Trend Analysis (Area Chart over mock sequence or sorted timestamp date string)
  const sortedFeedbacks = [...feedbacks].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  const trendChartData = sortedFeedbacks.map((f, idx) => ({
    name: new Date(f.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    Score: f.sentiment?.score !== undefined ? Number(f.sentiment.score.toFixed(2)) : 0.0,
    Rating: f.rating
  }));

  // D. Emotional State Counts (Simple badges)
  const emotionCounts: Record<string, number> = { Happy: 0, Sad: 0, Angry: 0, Excited: 0, Frustrated: 0, Confused: 0 };
  feedbacks.forEach(f => {
    const em = f.emotion?.primary;
    if (em && emotionCounts[em] !== undefined) emotionCounts[em]++;
  });

  // E. Dynamic Word Cloud (Keywords extraction frequencies)
  const keywordFrequencies: Record<string, number> = {};
  feedbacks.forEach(f => {
    const keywords = f.nlp?.keywords || [];
    keywords.forEach((kw: string) => {
      const clean = kw.toLowerCase().trim();
      if (clean) keywordFrequencies[clean] = (keywordFrequencies[clean] || 0) + 1;
    });
  });
  const wordCloudTags = Object.entries(keywordFrequencies)
    .map(([text, count]) => ({ text, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 15);

  // Export protocols
  const handleExportCSV = () => {
    const header = "id,userName,text,category,rating,sentiment,emotion,timestamp\n";
    const rows = filteredFeedbacks.map(f => 
      `"${f.id}","${f.userName}","${f.text.replace(/"/g, '""')}","${f.category}",${f.rating},"${f.sentiment?.label || ''}","${f.emotion?.primary || ''}","${f.timestamp}"`
    ).join("\n");
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Sentiment_Report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintPDF = () => {
    window.print();
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* 1. Dashboard Stats Bento Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-6">
        
        {/* Card: Total Reviews */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total reviews</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-600">
              <MessageSquare className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{total}</p>
          <div className="mt-1 flex items-center text-[10px] text-slate-400">
            <Activity className="h-3 w-3 text-green-500 mr-1 animate-pulse" />
            <span>Streaming Active</span>
          </div>
        </div>

        {/* Card: Positive Sentiment Ratio */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Positive %</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-green-50 border border-green-100 text-green-600">
              <Smile className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{positivePct}%</p>
          <div className="mt-1 flex items-center text-[10px] text-green-600 font-semibold">
            <span>{positiveFeedbacks.length} submissions</span>
          </div>
        </div>

        {/* Card: Negative Sentiment Ratio */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Negative %</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-50 border border-red-100 text-red-600">
              <Frown className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{negativePct}%</p>
          <div className="mt-1 flex items-center text-[10px] text-red-600 font-semibold">
            <span>{negativeFeedbacks.length} submissions</span>
          </div>
        </div>

        {/* Card: Neutral Sentiment Ratio */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Neutral %</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 border border-amber-100 text-amber-600">
              <Meh className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{neutralPct}%</p>
          <div className="mt-1 flex items-center text-[10px] text-amber-600 font-semibold">
            <span>{neutralFeedbacks.length} reviews</span>
          </div>
        </div>

        {/* Card: Average Star Rating */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Average Rating</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-yellow-50 border border-yellow-100 text-yellow-600">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{averageRating}</p>
          <div className="mt-1 flex items-center text-[10px] text-slate-400">
            <span>Out of 5.0 scale</span>
          </div>
        </div>

        {/* Card: CSAT Score */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">CSAT Score</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 border border-teal-100 text-teal-600">
              <Smile className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{csatScore}%</p>
          <div className="mt-1 flex items-center text-[10px] text-teal-600 font-semibold">
            <span>4★ & 5★ reviews</span>
          </div>
        </div>

      </div>

      {/* 2. Visual Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        
        {/* Recharts Area: Sentiment Trend Line */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-2">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Real-Time Sentiment Score Trend</h3>
              <p className="text-[10px] text-slate-400">Polarity range: -1.0 (Critical) to +1.0 (Flawless)</p>
            </div>
            <span className="rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 font-mono text-[9px] font-bold text-slate-600 uppercase tracking-wide">
              Live Stream
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ReAreaChart data={trendChartData}>
                <defs>
                  <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" fontSize={10} stroke="#94a3b8" />
                <YAxis domain={[-1, 1]} fontSize={10} stroke="#94a3b8" />
                <Tooltip />
                <Area type="monotone" dataKey="Score" stroke="#6366f1" fillOpacity={1} fill="url(#colorScore)" strokeWidth={2} />
              </ReAreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recharts Pie: Sentiment Share */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-800 mb-1">Sentiment Distribution</h3>
            <p className="text-[10px] text-slate-400">Total percentage breakdown of catalog reviews</p>
          </div>
          <div className="h-44 w-full my-3 flex items-center justify-center">
            {sentimentChartData.length === 0 ? (
              <div className="text-xs text-slate-400">No data available</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sentimentChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {sentimentChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="space-y-1.5 border-t border-slate-100 pt-3">
            {sentimentChartData.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 font-medium text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  {item.name}
                </div>
                <span className="font-semibold text-slate-800">
                  {item.value} ({Math.round((item.value / total) * 100)}%)
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* 3. Category & Word Cloud Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        
        {/* Category breakdown Recharts Bar */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800 mb-4 border-b border-slate-100 pb-2">Category Performance Index</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ReBarChart data={categoryChartData}>
                <XAxis dataKey="category" fontSize={9} stroke="#94a3b8" />
                <YAxis fontSize={10} stroke="#94a3b8" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="Positive" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Negative" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Total" fill="#e2e8f0" radius={[4, 4, 0, 0]} />
              </ReBarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Emotion States & Word Cloud Bento */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-slate-800">Enterprise Word Cloud</h3>
              {tagFilter && (
                <button
                  onClick={() => setTagFilter('')}
                  className="text-[10px] font-bold text-red-600 hover:text-red-800"
                >
                  Clear filter
                </button>
              )}
            </div>
            <p className="text-[10px] text-slate-400 mb-4">Click tags to filter feedback feed below</p>
            
            {wordCloudTags.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">No keyword clusters processed yet.</div>
            ) : (
              <div className="flex flex-wrap gap-2 py-2">
                {wordCloudTags.map((tag, idx) => {
                  const sizeClasses = tag.count > 2 
                    ? 'text-xs font-bold bg-indigo-50 text-indigo-700 border-indigo-100' 
                    : 'text-[11px] font-medium bg-slate-50 text-slate-600 border-slate-100';
                  const activeClass = tagFilter.toLowerCase() === tag.text.toLowerCase()
                    ? 'ring-2 ring-indigo-500 bg-indigo-600 text-white border-indigo-600'
                    : '';

                  return (
                    <button
                      key={idx}
                      onClick={() => setTagFilter(tagFilter.toLowerCase() === tag.text.toLowerCase() ? '' : tag.text)}
                      className={`px-2.5 py-1 rounded-xl border transition-all flex items-center gap-1 ${sizeClasses} ${activeClass}`}
                    >
                      <Hash className="h-3 w-3 opacity-40" />
                      {tag.text}
                      <span className="text-[9px] opacity-60">({tag.count})</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 pt-4 mt-4">
            <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Primary Emotional States</span>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(emotionCounts).map(([emotion, count]) => (
                <div key={emotion} className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-center">
                  <span className="block text-[10px] text-slate-400 leading-none">{emotion}</span>
                  <span className="block text-sm font-bold text-slate-800 mt-1">{count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* 4. Live Activity Table & Filter Controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        
        {/* Table Filters header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-5 mb-5">
          <div>
            <h3 className="font-sans text-base font-bold text-slate-800 flex items-center gap-2">
              <Activity className="h-5 w-5 text-indigo-600" /> Active Feedback catalog
            </h3>
            <p className="text-xs text-slate-400 mt-1">Found {filteredFeedbacks.length} reviews matching current selectors</p>
          </div>
          
          {/* Quick Export tools */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={handleExportCSV}
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 flex items-center gap-1.5 shadow-sm transition-all"
              id="export-csv-btn"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" /> Export CSV
            </button>
            <button
              onClick={handlePrintPDF}
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 flex items-center gap-1.5 shadow-sm transition-all"
              id="export-pdf-btn"
            >
              <FileText className="h-4 w-4 text-indigo-600" /> Print PDF Report
            </button>
          </div>
        </div>

        {/* Inputs selector row */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5 mb-6">
          
          {/* Search text input */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search content or author..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-slate-50 text-slate-800"
              id="dashboard-search-input"
            />
          </div>

          {/* Sentiment category filter */}
          <div>
            <select
              value={selectedSentiment}
              onChange={(e) => setSelectedSentiment(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white text-slate-700 font-medium"
              id="filter-sentiment-select"
            >
              <option value="All">All Sentiments</option>
              <option value="Positive">Positive</option>
              <option value="Neutral">Neutral</option>
              <option value="Negative">Negative</option>
            </select>
          </div>

          {/* Category filter */}
          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white text-slate-700 font-medium"
              id="filter-category-select"
            >
              <option value="All">All Categories</option>
              {categoriesList.map(cat => <option key={cat} value={cat}>{cat}</option>)}
            </select>
          </div>

          {/* Language filter */}
          <div>
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white text-slate-700 font-medium"
              id="filter-language-select"
            >
              <option value="All">All Languages</option>
              <option value="en">English (en)</option>
              <option value="ja">Japanese (ja)</option>
              <option value="es">Spanish (es)</option>
              <option value="fr">French (fr)</option>
              <option value="de">German (de)</option>
            </select>
          </div>

          {/* Clear all filters trigger */}
          <div>
            <button
              onClick={() => {
                setSearch('');
                setSelectedSentiment('All');
                setSelectedCategory('All');
                setSelectedLanguage('All');
                setTagFilter('');
              }}
              className="w-full rounded-xl border border-slate-200 hover:bg-slate-50 text-xs py-2 text-slate-600 font-semibold transition-all"
              id="clear-all-filters-btn"
            >
              Reset Selectors
            </button>
          </div>

        </div>

        {/* Selected tag bubble feedback */}
        {tagFilter && (
          <div className="flex items-center gap-2 mb-4 bg-indigo-50 border border-indigo-100 rounded-xl px-3 py-1.5 text-xs text-indigo-700 max-w-max animate-in slide-in-from-left duration-200">
            <span>Filtering keywords containing tag: <strong>#{tagFilter}</strong></span>
            <button onClick={() => setTagFilter('')} className="font-bold hover:text-red-700 ml-1">×</button>
          </div>
        )}

        {/* Feed table list */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-max border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider">
                <th className="px-4 py-3.5">Author</th>
                <th className="px-4 py-3.5">Rating & Feedback</th>
                <th className="px-4 py-3.5">Sentiment Label</th>
                <th className="px-4 py-3.5">RAG Category</th>
                <th className="px-4 py-3.5">Status Action</th>
                <th className="px-4 py-3.5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredFeedbacks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-sm text-slate-400">
                    No matching reviews discovered inside memory database.
                  </td>
                </tr>
              ) : (
                filteredFeedbacks.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50 transition-colors">
                    
                    {/* Column 1: Author */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-full bg-slate-100 text-slate-600 border border-slate-200 flex items-center justify-center font-bold font-sans">
                          {f.userName[0]}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800 leading-none">{f.userName}</p>
                          <span className="text-[10px] text-slate-400 block mt-1 uppercase font-mono tracking-wider">
                            {f.source.replace('_', ' ')} • {f.language}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Column 2: Rating & Text body */}
                    <td className="px-4 py-3 max-w-sm">
                      <div className="flex items-center gap-1 text-amber-400 mb-1">
                        {Array(5).fill(0).map((_, idx) => (
                          <Smile
                            key={idx}
                            className={`h-3.5 w-3.5 ${
                              idx < f.rating ? 'fill-amber-400 text-amber-500' : 'text-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-slate-600 line-clamp-2 leading-relaxed">{f.text}</p>
                    </td>

                    {/* Column 3: Sentiment Badge */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                          f.sentiment?.label === "Positive"
                            ? 'bg-green-50 text-green-700 border border-green-100'
                            : f.sentiment?.label === "Negative"
                            ? 'bg-red-50 text-red-700 border border-red-100'
                            : 'bg-slate-50 text-slate-600 border border-slate-200'
                        }`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${
                            f.sentiment?.label === "Positive" ? 'bg-green-500' : f.sentiment?.label === "Negative" ? 'bg-red-500' : 'bg-slate-400'
                          }`} />
                          {f.sentiment?.label || 'Neutral'}
                        </span>
                        {f.emotion?.primary && (
                          <span className="text-[10px] font-medium text-slate-400 capitalize">
                            ({f.emotion.primary})
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Column 4: RAG Category */}
                    <td className="px-4 py-3">
                      <span className="font-semibold text-slate-700">{f.category}</span>
                    </td>

                    {/* Column 5: Status selection dropdown */}
                    <td className="px-4 py-3">
                      <select
                        value={f.status}
                        onChange={(e) => onUpdateStatus(f.id, e.target.value as any)}
                        className={`rounded-xl px-2 py-1 text-[10px] font-bold uppercase focus:outline-none border ${
                          f.status === "Resolved"
                            ? 'bg-green-50 border-green-200 text-green-800'
                            : f.status === "Escalated"
                            ? 'bg-red-50 border-red-200 text-red-800 animate-pulse'
                            : 'bg-indigo-50 border-indigo-100 text-indigo-800'
                        }`}
                        id={`status-dropdown-${f.id}`}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Escalated">Escalated</option>
                      </select>
                    </td>

                    {/* Column 6: Action Button */}
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => onSelectFeedback(f.id)}
                        className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-indigo-600 shadow-sm transition inline-flex items-center gap-1"
                        id={`review-details-btn-${f.id}`}
                      >
                        Insights <ChevronRight className="h-3 w-3" />
                      </button>
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

      </div>

    </div>
  );
}
