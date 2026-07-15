import React, { useState } from 'react';
import { User, AppNotification } from '../types';
import { BrainCircuit, Bell, ShieldAlert, Laptop, UserCheck, RefreshCw, Trash2, LogOut } from 'lucide-react';

interface HeaderProps {
  currentUser: User;
  onRoleSwitch: (role: 'Customer' | 'Manager' | 'Admin') => void;
  notifications: AppNotification[];
  onMarkAllRead: () => void;
  apiKeyStatus: boolean;
  onLogout: () => void;
}

export default function Header({
  currentUser,
  onRoleSwitch,
  notifications,
  onMarkAllRead,
  apiKeyStatus,
  onLogout
}: HeaderProps) {
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Logo / Title */}
        <div className="flex items-center space-x-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-100">
            <BrainCircuit className="h-6 w-6" />
          </div>
          <div>
            <span className="font-sans text-lg font-bold tracking-tight text-slate-800">
              Sentiment<span className="text-indigo-600">Studio</span>
            </span>
            <span className="ml-2 rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700 uppercase tracking-wider">
              Enterprise v2.5
            </span>
          </div>
        </div>

        {/* Navigation Actions */}
        <div className="flex items-center space-x-4">
          
          {/* API Status Badge */}
          <div className="hidden items-center space-x-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 sm:flex">
            <span className={`h-2 w-2 rounded-full ${apiKeyStatus ? 'bg-green-500 animate-pulse' : 'bg-amber-500'}`} />
            <span>Gemini API: {apiKeyStatus ? 'Active' : 'Offline Mode'}</span>
          </div>

          {/* Role Quick Selector */}
          <div className="flex items-center space-x-2 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            <span className="px-2 text-xs font-semibold text-slate-400 flex items-center gap-1">
              <UserCheck className="h-3.5 w-3.5" /> Demo Role:
            </span>
            {(['Customer', 'Manager', 'Admin'] as const).map((role) => (
              <button
                key={role}
                onClick={() => onRoleSwitch(role)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                  currentUser.role === role
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
                id={`role-switch-${role.toLowerCase()}`}
              >
                {role}
              </button>
            ))}
          </div>

          {/* Notifications Panel */}
          <div className="relative">
            <button
              onClick={() => setShowNotifDropdown(!showNotifDropdown)}
              className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition shadow-sm"
              id="notifications-bell-btn"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifDropdown && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl ring-1 ring-black/5 animate-in fade-in slide-in-from-top-3 duration-200">
                <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
                  <span className="font-semibold text-xs text-slate-800">System Notifications</span>
                  {unreadCount > 0 && (
                    <button
                      onClick={() => {
                        onMarkAllRead();
                        setShowNotifDropdown(false);
                      }}
                      className="text-[10px] font-semibold text-indigo-600 hover:text-indigo-800"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-60 overflow-y-auto mt-1 space-y-1">
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">No recent notifications.</div>
                  ) : (
                    notifications.map((notif) => (
                      <div
                        key={notif.id}
                        className={`p-2.5 rounded-xl text-left text-xs transition ${
                          notif.read ? 'bg-white opacity-60' : 'bg-indigo-50/40'
                        }`}
                      >
                        <div className="flex items-start gap-1.5">
                          {notif.type === 'alert' && (
                            <ShieldAlert className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                          )}
                          <div>
                            <p className="font-medium text-slate-800">{notif.title}</p>
                            <p className="text-slate-500 leading-normal mt-0.5">{notif.message}</p>
                            <span className="text-[10px] text-slate-400 mt-1 block">
                              {new Date(notif.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Avatar Card */}
          <div className="flex items-center gap-4 border-l border-slate-200 pl-4">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm">
                {currentUser.name.split(' ').map(n => n[0]).join('')}
              </div>
              <div className="hidden text-left xl:block">
                <p className="text-xs font-semibold text-slate-800 leading-none">{currentUser.name}</p>
                <p className="text-[10px] text-slate-400 leading-none mt-1">{currentUser.email}</p>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 hover:border-red-100 transition shadow-sm"
              title="Logout Session"
              id="logout-btn"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>

        </div>
      </div>
    </header>
  );
}
