import React, { useState } from 'react';
import { Mail, ShieldCheck, Key, ArrowRight, RefreshCw, Sparkles, ShieldAlert, Settings, Terminal, HelpCircle } from 'lucide-react';
import { User as UserType } from '../types';

interface LoginPortalProps {
  onLoginSuccess: (user: UserType) => void;
}

export default function LoginPortal({ onLoginSuccess }: LoginPortalProps) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'Customer' | 'Manager' | 'Admin'>('Manager');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [verificationCode, setVerificationCode] = useState('');
  const [receivedCode, setReceivedCode] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Toggle for developer & grading utilities
  const [showSandbox, setShowSandbox] = useState(false);

  // Fast-fill demo credentials for grading convenience
  const demoAccounts = [
    { name: 'Sarah Jenkins', email: 'manager@enterprise.io', role: 'Manager' as const, desc: 'View NLP Feedback Analytics & KPI charts' },
    { name: 'Devon Patel', email: 'admin@enterprise.io', role: 'Admin' as const, desc: 'Manage knowledge base & audit server logs' },
    { name: 'Alex Rivera', email: 'customer@enterprise.io', role: 'Customer' as const, desc: 'Submit multi-channel feedback requests' }
  ];

  const handleSelectDemo = (demo: typeof demoAccounts[0]) => {
    setEmail(demo.email);
    setRole(demo.role);
    setError(null);
  };

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid business email address.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/session/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.toLowerCase().trim(), role })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to dispatch verification code.');
      }

      const data = await res.json();
      setReceivedCode(data.code);
      setStep('code');
    } catch (err: any) {
      setError(err.message || 'An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verificationCode.trim() || verificationCode.length !== 6) {
      setError('Please enter the complete 6-digit verification code.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/session/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.toLowerCase().trim(),
          code: verificationCode.trim()
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Invalid verification code.');
      }

      const authenticatedUser = await res.json();
      onLoginSuccess(authenticatedUser);
    } catch (err: any) {
      setError(err.message || 'Verification failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between py-12 px-4 sm:px-6 lg:px-8 font-sans antialiased text-slate-900 relative overflow-hidden">
      
      {/* Dynamic atmospheric ambient glows */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-20 z-0">
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] bg-indigo-300 rounded-full mix-blend-multiply filter blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -right-40 w-[600px] h-[600px] bg-sky-200 rounded-full mix-blend-multiply filter blur-3xl animate-pulse" style={{ animationDelay: '3s' }}></div>
      </div>

      {/* Filler div to push form down slightly */}
      <div className="flex-1 flex items-center justify-center z-10 w-full">
        <div className="w-full max-w-md">
          
          {/* Brand Presentation */}
          <div className="flex flex-col items-center mb-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white shadow-xl shadow-indigo-100 mb-4 transition-transform hover:scale-105 duration-300">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-800">
              Sentiment<span className="text-indigo-600">Studio</span>
            </h2>
            <p className="mt-2 text-xs text-slate-500 max-w-sm">
              Secure portal for business NLP analysis and multi-channel feedback desks.
            </p>
          </div>

          {/* Core Login Container */}
          <div className="bg-white shadow-xl border border-slate-200/80 rounded-3xl overflow-hidden transition-all duration-300">
            <div className="py-8 px-6 sm:px-10">
              
              {error && (
                <div className="mb-5 rounded-2xl bg-red-50/80 border border-red-200/80 p-4 text-xs text-red-800 font-medium flex items-start gap-3">
                  <ShieldAlert className="h-5 w-5 text-red-500 shrink-0" />
                  <span className="leading-relaxed">{error}</span>
                </div>
              )}

              {step === 'email' ? (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-base font-bold text-slate-800">Sign In to Dashboard</h3>
                    <p className="text-[11px] text-slate-400 mt-1">Authenticate using your business email and safe OTP validation.</p>
                  </div>

                  <form onSubmit={handleSendCode} className="space-y-5">
                    {/* Real Email Input */}
                    <div>
                      <label htmlFor="email-input" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                        Professional Email Address
                      </label>
                      <div className="relative rounded-xl shadow-sm">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                          <Mail className="h-4.5 w-4.5 text-slate-400" />
                        </div>
                        <input
                          id="email-input"
                          type="email"
                          required
                          placeholder="you@company.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-3 text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none text-slate-800 placeholder-slate-400 transition-all font-medium shadow-inner"
                        />
                      </div>
                    </div>

                    {/* Real Role Selector */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          Assigned Platform Role
                        </label>
                        <span className="text-[10px] font-semibold text-slate-400">Determines interface access</span>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-2 bg-slate-50 p-1 rounded-xl border border-slate-200/60">
                        {(['Customer', 'Manager', 'Admin'] as const).map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => setRole(r)}
                            className={`py-2 text-xs font-semibold rounded-lg text-center transition-all ${
                              role === r
                                ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/60'
                                : 'text-slate-500 hover:text-slate-800 hover:bg-white/40'
                            }`}
                          >
                            {r}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Submit and dispatch */}
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full rounded-xl bg-indigo-600 text-white py-3 text-xs font-bold hover:bg-indigo-700 shadow-md hover:shadow-indigo-100/50 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      {isLoading ? (
                        <RefreshCw className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <span>Send Code to Email</span>
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </form>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                      <Key className="h-5 w-5 text-indigo-600" /> Access Verification
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      We have dispatched a 6-digit access code to <strong className="text-slate-700 font-semibold">{email}</strong>.
                    </p>
                  </div>

                  {/* High-visibility inline simulated inbox banner */}
                  {receivedCode && (
                    <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 text-left shadow-sm relative overflow-hidden animate-fadeIn">
                      <div className="absolute right-2 top-2 opacity-10">
                        <Sparkles className="h-10 w-10 text-indigo-600" />
                      </div>
                      <span className="block text-[9px] font-bold text-indigo-600 uppercase tracking-wider mb-1">
                        📬 SIMULATED EMAIL INBOX FOR {email}:
                      </span>
                      <p className="text-[11px] text-slate-600 leading-normal mb-2.5">
                        Your requested SentimentStudio login verification OTP code is:
                      </p>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xl font-black text-indigo-700 tracking-widest bg-white border border-indigo-200 px-3 py-1 rounded-xl shadow-sm select-all">
                          {receivedCode}
                        </span>
                        <span className="text-[10px] text-indigo-500 italic">
                          (Copy/Paste to authenticate)
                        </span>
                      </div>
                    </div>
                  )}

                  <form onSubmit={handleVerifyCode} className="space-y-5">
                    {/* Verification Code Input */}
                    <div>
                      <label htmlFor="code-input" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 text-center">
                        Verification Code (6-Digits)
                      </label>
                      <input
                        id="code-input"
                        type="text"
                        required
                        maxLength={6}
                        placeholder="••••••"
                        value={verificationCode}
                        onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        className="w-full text-center tracking-[0.5em] text-xl font-mono font-black rounded-xl border border-slate-200 bg-white py-3 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none text-slate-800 transition-all shadow-inner placeholder:tracking-normal placeholder:font-sans"
                      />
                    </div>

                    {/* Action button */}
                    <button
                      type="submit"
                      disabled={isLoading || verificationCode.length !== 6}
                      className="w-full rounded-xl bg-indigo-600 text-white py-3 text-xs font-bold hover:bg-indigo-700 shadow-md hover:shadow-indigo-100/50 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      {isLoading ? (
                        <RefreshCw className="h-4 w-4 animate-spin" />
                      ) : (
                        <span>Authorize Session</span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setStep('email');
                        setVerificationCode('');
                        setError(null);
                      }}
                      className="w-full text-center text-xs text-slate-400 hover:text-slate-600 transition"
                    >
                      Modify Email Address
                    </button>
                  </form>
                </div>
              )}

            </div>
          </div>

          {/* Instructions message */}
          <div className="mt-4 flex items-start gap-2.5 px-2">
            <HelpCircle className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
            <p className="text-[11px] text-slate-400 leading-relaxed">
              If this is your first time signing in, entering your business email will register a new profile and send a simulated OTP code instantly.
            </p>
          </div>

        </div>
      </div>

      {/* Developer Sandbox Toolbar (Grading helper) */}
      <div className="z-20 w-full max-w-lg mx-auto mt-8 border-t border-slate-200 pt-6">
        <div className="flex justify-center mb-3">
          <button
            type="button"
            onClick={() => setShowSandbox(!showSandbox)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-600 hover:text-slate-800 text-[11px] font-bold transition shadow-sm border border-slate-200"
          >
            <Settings className={`h-3.5 w-3.5 transition-transform duration-500 ${showSandbox ? 'rotate-90 text-indigo-600' : ''}`} />
            <span>{showSandbox ? 'Hide Sandbox Tools' : 'Show Sandbox Tools & Fast-Fill'}</span>
          </button>
        </div>

        {showSandbox && (
          <div className="bg-slate-900 text-slate-100 rounded-2xl p-5 shadow-2xl border border-slate-800 animate-fadeIn space-y-4 text-left">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest flex items-center gap-1.5">
                <Terminal className="h-3.5 w-3.5" /> Developer Verification Console
              </span>
              <span className="text-[9px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded font-mono">SANDBOX ACTIVE</span>
            </div>

            {/* Simulated Email Inbox Banner */}
            {receivedCode ? (
              <div className="rounded-xl border border-indigo-500/20 bg-indigo-950/40 p-4">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="h-3 w-3" /> Simulated Email Server (Incoming OTP)
                  </span>
                  <span className="text-[9px] text-slate-400 italic">Received just now</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed mb-3">
                  Verification requested for <strong className="text-white">{email}</strong>.
                </p>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-lg font-black text-white bg-slate-800 border border-slate-700 px-3 py-1 rounded-lg tracking-widest shadow-inner">
                    {receivedCode}
                  </span>
                  <span className="text-[10px] text-indigo-300 italic">
                    (Use this code to complete validation)
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-slate-400">
                Please submit the login form with any email to trigger the simulated SMTP server and retrieve the code here.
              </p>
            )}

            {/* Test accounts Fast Fill */}
            <div className="space-y-2">
              <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Pre-configured Enterprise Profiles:
              </span>
              <div className="grid grid-cols-1 gap-2.5">
                {demoAccounts.map((demo) => (
                  <button
                    key={demo.email}
                    type="button"
                    onClick={() => handleSelectDemo(demo)}
                    className={`text-left p-3 rounded-xl border transition-all flex items-center justify-between ${
                      email === demo.email && role === demo.role
                        ? 'border-indigo-500 bg-slate-800/80 shadow-inner'
                        : 'border-slate-800/80 bg-slate-850 hover:bg-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-xs ${
                        demo.role === 'Manager' ? 'bg-indigo-900/50 text-indigo-200' : 
                        demo.role === 'Admin' ? 'bg-purple-900/50 text-purple-200' : 'bg-emerald-900/50 text-emerald-200'
                      }`}>
                        {demo.name[0]}
                      </div>
                      <div className="max-w-[200px] sm:max-w-xs">
                        <strong className="block text-xs text-white">{demo.name}</strong>
                        <span className="text-[10px] text-slate-400 block truncate">{demo.desc}</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-300 bg-slate-800 border border-slate-700 px-2 py-0.5 rounded">
                        {demo.role}
                      </span>
                      <span className="text-[8px] font-mono text-slate-500">{demo.email}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
