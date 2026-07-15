import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import CustomerPortal from './components/CustomerPortal';
import LoginPortal from './components/LoginPortal';
import DashboardView from './components/DashboardView';
import InsightsView from './components/InsightsView';
import AdminPortal from './components/AdminPortal';
import { User, Feedback, KnowledgeBaseArticle, SystemLog, AppNotification, ModelConfig } from './types';
import {
  LayoutDashboard,
  MessageSquare,
  ShieldAlert,
  Terminal,
  Activity,
  ArrowRight,
  Sliders,
  CheckCircle,
  HelpCircle
} from 'lucide-react';

export default function App() {
  // Session / Config states
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [modelConfig, setModelConfig] = useState<ModelConfig>({
    modelName: "gemini-3.5-flash",
    temperature: 0.2,
    thinkingLevel: "LOW",
  });

  // Data collections
  const [feedbacks, setFeedbacks] = useState<(Feedback & { sentiment?: any; emotion?: any; nlp?: any })[]>([]);
  const [knowledgeBase, setKnowledgeBase] = useState<KnowledgeBaseArticle[]>([]);
  const [systemLogs, setSystemLogs] = useState<SystemLog[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  // Navigation / View states
  // 'Dashboard' | 'Customer' | 'Admin' | 'Insights'
  const [activeView, setActiveView] = useState<'Dashboard' | 'Customer' | 'Admin' | 'Insights'>('Dashboard');
  const [selectedFeedbackId, setSelectedFeedbackId] = useState<string | null>(null);

  // Checks if the API key is active (will determine by checking settings content)
  const [apiKeyActive, setApiKeyActive] = useState(true);

  // 1. Initial data fetching on mount
  useEffect(() => {
    fetchSession();
    fetchModelConfig();
    fetchFeedbacks();
    fetchKnowledgeBase();
    fetchLogs();
    fetchNotifications();

    // 2. Real-time polling interval for active feeds & logs telemetry
    const interval = setInterval(() => {
      fetchLogs();
      fetchNotifications();
      fetchFeedbacks();
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  // Fetch API handlers
  const fetchSession = async () => {
    try {
      const res = await fetch('/api/session');
      if (res.ok) {
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await res.json();
          if (data && data.role) {
            setCurrentUser(data);
            // Align default view to matching role on first mount
            if (data.role === "Customer") setActiveView("Customer");
            else if (data.role === "Admin") setActiveView("Admin");
            else setActiveView("Dashboard");
          } else {
            setCurrentUser(null);
          }
        } else {
          setCurrentUser(null);
        }
      } else {
        setCurrentUser(null);
      }
    } catch (err) {
      console.error("Session fetch fail:", err);
      setCurrentUser(null);
    }
  };

  const handleLogout = async () => {
    try {
      const res = await fetch('/api/session/logout', {
        method: 'POST'
      });
      if (res.ok) {
        setCurrentUser(null);
        setActiveView('Dashboard');
      }
    } catch (err) {
      console.error("Logout fail:", err);
    }
  };

  const fetchModelConfig = async () => {
    try {
      const res = await fetch('/api/admin/settings');
      if (res.ok) {
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await res.json();
          setModelConfig(data);
        }
      }
    } catch (err) {
      console.error("Settings fetch fail:", err);
    }
  };

  const fetchFeedbacks = async () => {
    try {
      const res = await fetch('/api/feedback');
      if (res.ok) {
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await res.json();
          setFeedbacks(data);
        }
      }
    } catch (err) {
      console.error("Feedbacks fetch fail:", err);
    }
  };

  const fetchKnowledgeBase = async () => {
    try {
      const res = await fetch('/api/rag/kb');
      if (res.ok) {
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await res.json();
          setKnowledgeBase(data);
        }
      }
    } catch (err) {
      console.error("KB articles fetch fail:", err);
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await fetch('/api/admin/logs');
      if (res.ok) {
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await res.json();
          // Check log warnings to verify if API key is active
          const hasWarning = data.some((log: any) => log.level === "WARNING" && log.message.includes("Rule-Based"));
          setApiKeyActive(!hasWarning);
          setSystemLogs(data.reverse()); // Show newest logs first in admin
        }
      }
    } catch (err) {
      console.error("Logs fetch fail:", err);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await res.json();
          setNotifications(data);
        }
      }
    } catch (err) {
      console.error("Notifications fetch fail:", err);
    }
  };

  // Callback Actions

  const handleRoleSwitch = async (role: 'Customer' | 'Manager' | 'Admin') => {
    try {
      const res = await fetch('/api/session/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role })
      });
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data);
        // Switch view automatically based on demo role
        if (role === 'Customer') setActiveView('Customer');
        else if (role === 'Admin') setActiveView('Admin');
        else setActiveView('Dashboard');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmitFeedback = async (payload: any) => {
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error("Submitting feedback pipeline failed.");
    const json = await res.json();
    fetchFeedbacks();
    fetchLogs();
    fetchNotifications();
    return json;
  };

  const handleUpdateStatus = async (id: string, status: 'Pending' | 'Resolved' | 'Escalated') => {
    try {
      const res = await fetch(`/api/feedback/status/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        fetchFeedbacks();
        fetchLogs();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteFeedback = async (id: string) => {
    try {
      const res = await fetch(`/api/feedback/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        fetchFeedbacks();
        fetchLogs();
        if (selectedFeedbackId === id) {
          setSelectedFeedbackId(null);
          setActiveView('Dashboard');
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateModelConfig = async (newConfig: ModelConfig) => {
    const res = await fetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newConfig)
    });
    if (res.ok) {
      const data = await res.json();
      setModelConfig(data);
      fetchLogs();
    }
  };

  const handleAddKbArticle = async (article: Omit<KnowledgeBaseArticle, 'id'>) => {
    const res = await fetch('/api/rag/kb', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(article)
    });
    if (res.ok) {
      fetchKnowledgeBase();
      fetchLogs();
    }
  };

  const handleDeleteKbArticle = async (id: string) => {
    const res = await fetch(`/api/rag/kb/${id}`, {
      method: 'DELETE'
    });
    if (res.ok) {
      fetchKnowledgeBase();
      fetchLogs();
    }
  };

  const handleClearLogs = async () => {
    const res = await fetch('/api/admin/logs/clear', {
      method: 'POST'
    });
    if (res.ok) {
      fetchLogs();
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    const res = await fetch('/api/notifications/read-all', {
      method: 'POST'
    });
    if (res.ok) {
      fetchNotifications();
    }
  };

  const handleDrillDownInsights = (id: string) => {
    setSelectedFeedbackId(id);
    setActiveView('Insights');
  };

  if (!currentUser) {
    return (
      <LoginPortal
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          if (user.role === "Customer") setActiveView("Customer");
          else if (user.role === "Admin") setActiveView("Admin");
          else setActiveView("Dashboard");
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans antialiased text-slate-900">
      
      {/* Dynamic Header */}
      <Header
        currentUser={currentUser}
        onRoleSwitch={handleRoleSwitch}
        notifications={notifications}
        onMarkAllRead={handleMarkAllNotificationsRead}
        apiKeyStatus={apiKeyActive}
        onLogout={handleLogout}
      />

      {/* Main Grid Viewport */}
      <div className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row gap-8">
        
        {/* Navigation Sidebar Panel */}
        <aside className="w-full md:w-64 shrink-0 flex flex-col gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-1 text-left">
            <span className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-2.5">
              Management Portal
            </span>

            {/* View 1: Dashboard (Manager Portal) */}
            <button
              onClick={() => setActiveView('Dashboard')}
              className={`w-full rounded-xl px-3 py-2.5 text-xs font-semibold flex items-center gap-2.5 transition-all ${
                activeView === 'Dashboard' 
                  ? 'bg-indigo-50 text-indigo-700 border border-indigo-100 shadow-sm' 
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
              id="nav-btn-dashboard"
            >
              <LayoutDashboard className="h-4.5 w-4.5" />
              Intelligence Center
            </button>

            {/* View 2: Customer Submit (Voice submitted) */}
            <button
              onClick={() => setActiveView('Customer')}
              className={`w-full rounded-xl px-3 py-2.5 text-xs font-semibold flex items-center gap-2.5 transition-all ${
                activeView === 'Customer' 
                  ? 'bg-indigo-50 text-indigo-700 border border-indigo-100 shadow-sm' 
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
              id="nav-btn-customer"
            >
              <MessageSquare className="h-4.5 w-4.5" />
              Customer Interface
            </button>

            {/* View 3: Admin Configuration Panel */}
            <button
              onClick={() => setActiveView('Admin')}
              className={`w-full rounded-xl px-3 py-2.5 text-xs font-semibold flex items-center gap-2.5 transition-all ${
                activeView === 'Admin' 
                  ? 'bg-indigo-50 text-indigo-700 border border-indigo-100 shadow-sm' 
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
              id="nav-btn-admin"
            >
              <Sliders className="h-4.5 w-4.5" />
              Admin Control Room
            </button>

          </div>

          {/* Quick SLA Status Card */}
          <div className="bg-slate-900 rounded-2xl p-5 text-white text-left shadow-lg relative overflow-hidden">
            <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-2 translate-y-2">
              <Activity className="h-32 w-32" />
            </div>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Service SLA status</span>
            <p className="text-xl font-bold mt-1.5 font-sans text-white">99.85%</p>
            <div className="w-full bg-slate-700 h-1 rounded-full my-3">
              <div className="bg-indigo-500 h-1 rounded-full" style={{ width: '99.85%' }}></div>
            </div>
            <div className="text-[10px] text-slate-400 leading-normal">
              Average response time: <strong className="text-indigo-400">4.2ms</strong>.<br />
              All microservices healthy.
            </div>
          </div>
        </aside>

        {/* Dynamic Main View Workspace Area */}
        <main className="flex-1 min-w-0">
          
          {/* Active View Selector */}
          {activeView === 'Dashboard' && (
            <DashboardView
              feedbacks={feedbacks}
              onSelectFeedback={handleDrillDownInsights}
              onUpdateStatus={handleUpdateStatus}
              onDeleteFeedback={handleDeleteFeedback}
            />
          )}

          {activeView === 'Customer' && (
            <CustomerPortal
              onSubmitFeedback={handleSubmitFeedback}
            />
          )}

          {activeView === 'Admin' && (
            <AdminPortal
              modelConfig={modelConfig}
              onUpdateModelConfig={handleUpdateModelConfig}
              knowledgeBase={knowledgeBase}
              onAddKbArticle={handleAddKbArticle}
              onDeleteKbArticle={handleDeleteKbArticle}
              systemLogs={systemLogs}
              onClearLogs={handleClearLogs}
            />
          )}

          {activeView === 'Insights' && selectedFeedbackId && (
            <InsightsView
              feedbackId={selectedFeedbackId}
              onBack={() => setActiveView('Dashboard')}
              onUpdateStatus={handleUpdateStatus}
            />
          )}

        </main>

      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 mt-12 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 SentimentStudio Corp. Enterprise-Grade NLP Analysis Engine.</p>
          <div className="flex items-center gap-4">
            <a href="#privacy" className="hover:text-slate-800 transition">Privacy Policy</a>
            <a href="#terms" className="hover:text-slate-800 transition">Terms of Service</a>
            <a href="#docs" className="hover:text-indigo-600 transition font-semibold text-indigo-600">API Documentation</a>
          </div>
        </div>
      </footer>

    </div>
  );
}
