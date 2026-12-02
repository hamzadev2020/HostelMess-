import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import MemberManagement from './components/MemberManagement';
import DailyAttendance from './components/DailyAttendance';
import MenuSettings from './components/MenuSettings';
import DailyExpenses from './components/DailyExpenses';
import MemberAccountView from './components/MemberAccountView';
import MonthlyReports from './components/MonthlyReports';
import SettingsModal from './components/SettingsModal';
import Login from './components/Login';
import {
  fetchDashboard,
  fetchMembers,
  fetchSettings,
  resetDemoData,
  getStoredToken,
  verifySession,
  logoutAdmin,
  setUnauthorizedHandler,
} from './api';

export default function App() {
  const [admin, setAdmin] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Core Data
  const [stats, setStats] = useState(null);
  const [members, setMembers] = useState([]);
  const [settings, setSettings] = useState(null);
  const [selectedMemberId, setSelectedMemberId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [isResetting, setIsResetting] = useState(false);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [dashRes, membersRes, settingsRes] = await Promise.all([
        fetchDashboard(),
        fetchMembers(),
        fetchSettings(),
      ]);

      if (dashRes.success) setStats(dashRes.data);
      if (membersRes.success) {
        setMembers(membersRes.data || []);
        if (membersRes.data && membersRes.data.length > 0) {
          setSelectedMemberId((prev) => prev || membersRes.data[0].id);
        }
      }
      if (settingsRes.success) setSettings(settingsRes.data);
    } catch (err) {
      console.error('Failed to load application data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAdmin(null);
    });

    const checkAuth = async () => {
      const token = getStoredToken();
      if (!token) {
        setAuthChecking(false);
        return;
      }
      try {
        const res = await verifySession();
        if (res.success && res.admin) {
          setAdmin(res.admin);
          await loadInitialData();
        }
      } catch (err) {
        logoutAdmin();
        setAdmin(null);
      } finally {
        setAuthChecking(false);
      }
    };

    checkAuth();
  }, []);

  const handleLoginSuccess = async (loggedInAdmin) => {
    setAdmin(loggedInAdmin);
    await loadInitialData();
  };

  const handleLogout = () => {
    logoutAdmin();
    setAdmin(null);
    setStats(null);
    setMembers([]);
    setActiveTab('dashboard');
  };

  const refreshDashboardAndMembers = async () => {
    try {
      const [dashRes, membersRes] = await Promise.all([
        fetchDashboard(),
        fetchMembers(),
      ]);
      if (dashRes.success) setStats(dashRes.data);
      if (membersRes.success) setMembers(membersRes.data || []);
    } catch (err) {
      console.error('Error refreshing data:', err);
    }
  };

  const handleViewMemberAccount = (memberId) => {
    setSelectedMemberId(memberId);
    setActiveTab('accounts');
  };

  const handleResetDemo = async () => {
    if (window.confirm('Clear all current data (members, attendance, expenses, payments)?')) {
      try {
        setIsResetting(true);
        const res = await resetDemoData();
        if (res.success) {
          await loadInitialData();
          alert('Database has been cleared successfully!');
        }
      } catch (err) {
        alert('Failed to reset data: ' + err.message);
      } finally {
        setIsResetting(false);
      }
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-300">Checking session...</p>
        </div>
      </div>
    );
  }

  if (!admin) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-100/70 flex flex-col md:flex-row antialiased text-slate-800">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        openSettings={() => setIsSettingsOpen(true)}
        onLogout={handleLogout}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          activeTab={activeTab}
          setMobileOpen={setMobileOpen}
          settings={settings}
          onResetDemo={handleResetDemo}
          isResetting={isResetting}
        />

        <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <Dashboard
              stats={stats}
              loading={loading}
              onNavigate={(tab) => setActiveTab(tab)}
              settings={settings}
            />
          )}

          {activeTab === 'members' && (
            <MemberManagement
              members={members}
              loading={loading}
              onRefresh={refreshDashboardAndMembers}
              onViewAccount={handleViewMemberAccount}
              settings={settings}
            />
          )}

          {activeTab === 'attendance' && (
            <DailyAttendance
              onAttendanceChange={refreshDashboardAndMembers}
              settings={settings}
              onNavigateToMenu={() => setActiveTab('menu')}
            />
          )}

          {activeTab === 'menu' && (
            <MenuSettings
              onMenuChange={refreshDashboardAndMembers}
              settings={settings}
            />
          )}

          {activeTab === 'expenses' && (
            <DailyExpenses
              onExpenseChange={refreshDashboardAndMembers}
              settings={settings}
            />
          )}

          {activeTab === 'accounts' && (
            <MemberAccountView
              memberId={selectedMemberId || members[0]?.id}
              onBack={() => setActiveTab('members')}
              onSelectMember={(id) => setSelectedMemberId(id)}
              settings={settings}
            />
          )}

          {activeTab === 'reports' && (
            <MonthlyReports
              settings={settings}
              onViewMemberAccount={handleViewMemberAccount}
            />
          )}
        </main>
      </div>

      <SettingsModal
        settings={settings}
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={(newSettings) => setSettings(newSettings)}
      />
    </div>
  );
}
