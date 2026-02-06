
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { analyzeAsset, getCompetitorAnalysis } from './services/geminiService';
import { AssetAnalysis, CompetitorAnalysisData, User, UserHistoryItem } from './types';
import AnalysisView from './components/AnalysisView';
import ComparisonView from './components/ComparisonView';
import CompetitorModal from './components/CompetitorModal';
import AuthModal from './components/AuthModal';
import ProfileModal from './components/ProfileModal';
import PaymentModal from './components/PaymentModal';
import { getCurrentUser, logoutUser, saveHistoryItem, getUserHistory, calculateTotalPayments, syncUsageTime, checkSubscriptionStatus } from './services/userService';

const TradeModal: React.FC<{ 
  isOpen: boolean; 
  onClose: () => void; 
  analysis: AssetAnalysis | null;
  onTradeExecuted: () => void;
}> = ({ isOpen, onClose, analysis, onTradeExecuted }) => {
  if (!isOpen || !analysis) return null;

  const isPositiveSignal = analysis.forecastAlert.signal.includes('BUY');
  const actionText = isPositiveSignal ? 'BUY' : 'SELL';
  
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/90 backdrop-blur-xl animate-in fade-in duration-300">
      <div className="bg-zinc-900 border border-zinc-800/50 w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden">
        <div className="p-8 border-b border-zinc-800/50 flex justify-between items-center bg-zinc-950/50">
          <div>
            <h3 className="text-sm font-black text-white uppercase tracking-[0.2em]">Execution Desk</h3>
            <p className="text-[10px] text-zinc-500 font-bold uppercase mt-1">Order Intention: {actionText} {analysis.symbol}</p>
          </div>
          <button onClick={onClose} className="p-2 text-zinc-500 hover:text-white hover:bg-white/5 rounded-full transition-all"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
        </div>
        <div className="p-10 space-y-8">
          <div className={`p-6 rounded-2xl border flex items-center justify-between ${isPositiveSignal ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-rose-500/5 border-rose-500/20'}`}>
            <div className="space-y-1">
              <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">AiSpotOn Signal</span>
              <div className={`text-2xl font-black uppercase ${isPositiveSignal ? 'text-emerald-400' : 'text-rose-400'}`}>{analysis.forecastAlert.signal.replace('_', ' ')}</div>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-black text-zinc-500 uppercase block">Market Confidence</span>
              <span className="text-2xl font-black text-white mono">{(analysis.forecastAlert.probability * 100).toFixed(0)}%</span>
            </div>
          </div>
          <p className="text-sm text-zinc-400 leading-relaxed text-center px-4">
            Order will be routed through optimized institutional liquidity pools to minimize slippage and ensure best execution price.
          </p>
          <button onClick={() => { onTradeExecuted(); onClose(); }} className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-[11px] font-black uppercase tracking-[0.3em] transition-all shadow-xl active:scale-95">
            Confirm Execution
          </button>
        </div>
        <div className="p-4 bg-zinc-950 border-t border-zinc-800/50 text-center">
          <button onClick={onClose} className="text-zinc-600 hover:text-zinc-400 text-[10px] font-black uppercase tracking-widest">Abort Transaction</button>
        </div>
      </div>
    </div>
  );
};

const SystemClock: React.FC = () => {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="hidden lg:flex flex-col items-end px-6 border-l border-zinc-800/50">
      <span className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">System Matrix</span>
      <span className="text-xs font-bold text-zinc-300 mono uppercase">
        {time.toLocaleTimeString('en-SG', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
      </span>
    </div>
  );
};

const App: React.FC = () => {
  const [query, setQuery] = useState('');
  const [analysis, setAnalysis] = useState<AssetAnalysis | null>(null);
  const [comparison, setComparison] = useState<[AssetAnalysis, AssetAnalysis] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isInfraModalOpen, setIsInfraModalOpen] = useState(false);
  const [isTradeModalOpen, setIsTradeModalOpen] = useState(false);
  const [isCompetitorModalOpen, setIsCompetitorModalOpen] = useState(false);
  const [competitorData, setCompetitorData] = useState<CompetitorAnalysisData | null>(null);
  const [isCompetitorLoading, setIsCompetitorLoading] = useState(false);
  const [isFullWidth, setIsFullWidth] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [userHistory, setUserHistory] = useState<UserHistoryItem[]>([]);
  const [totalPayments, setTotalPayments] = useState(0);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentReason, setPaymentReason] = useState<'EXPIRED' | 'EMPTY_BALANCE' | 'NEW_USER'>('NEW_USER');

  useEffect(() => {
    const currentUser = getCurrentUser();
    if (currentUser) {
      const validatedUser = checkSubscriptionStatus(currentUser);
      setUser(validatedUser);
      refreshUserStats(validatedUser.id);
    }
  }, []);

  useEffect(() => {
    if ((!analysis && !comparison) || isPaymentModalOpen || isAuthModalOpen || !user) return;
    const interval = setInterval(() => {
      setUser(prevUser => prevUser ? syncUsageTime(prevUser) : null);
    }, 1000);
    return () => clearInterval(interval);
  }, [analysis, comparison, isPaymentModalOpen, isAuthModalOpen, !!user]);

  const validateAccess = (u: User | null, forceOpen = true): boolean => {
    if (!u) { if (forceOpen) setIsAuthModalOpen(true); return false; }
    const validated = checkSubscriptionStatus(u);
    setUser(validated);
    if (validated.subscription.status === 'INACTIVE' || validated.subscription.status === 'EXPIRED') {
      if (forceOpen) { setPaymentReason(validated.subscription.status === 'EXPIRED' ? 'EXPIRED' : 'NEW_USER'); setIsPaymentModalOpen(true); }
      return false;
    }
    if (validated.subscription.minutesRemaining <= 0) {
      if (forceOpen) { setPaymentReason('EMPTY_BALANCE'); setIsPaymentModalOpen(true); }
      return false;
    }
    return true;
  };

  const refreshUserStats = (userId: string) => {
    setUserHistory(getUserHistory(userId));
    setTotalPayments(calculateTotalPayments(userId));
  };

  const handleLoginSuccess = (loggedInUser: User) => {
    const validatedUser = checkSubscriptionStatus(loggedInUser);
    setUser(validatedUser);
    refreshUserStats(validatedUser.id);
    validateAccess(validatedUser, false);
    setIsAuthModalOpen(false);
  };

  const performSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery) return;
    const currentUser = getCurrentUser();
    if (!validateAccess(currentUser)) return;
    setLoading(true);
    setError(null);
    setComparison(null);
    setAnalysis(null);
    try {
      const splitTerms = searchQuery.toLowerCase().split(/\s+vs\s+|,/);
      if (splitTerms.length === 2) {
        const [t1, t2] = splitTerms.map(t => t.trim());
        const [a1, a2] = await Promise.all([analyzeAsset(t1), analyzeAsset(t2)]);
        setComparison([a1, a2]);
      } else {
        const data = await analyzeAsset(searchQuery);
        setAnalysis(data);
      }
    } catch (err: any) {
      setError(err.message || 'Analysis failed. Terminal unavailable.');
    } finally {
      setLoading(false);
    }
  }, []);

  const formatTimeRemaining = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h}H ${m < 10 ? '0' + m : m}M`;
  };

  return (
    <div className="min-h-screen pb-24 bg-[#050505]">
      <header className="sticky top-0 z-50 w-full border-b border-zinc-800/50 bg-black/60 backdrop-blur-xl">
        <div className={`mx-auto px-6 h-16 flex items-center justify-between gap-6 transition-all duration-300 ${isFullWidth ? 'w-full max-w-[98%]' : 'container'}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center font-black text-white text-2xl shadow-lg shadow-blue-600/20">A</div>
            <h1 className="hidden md:block text-2xl font-black tracking-tighter text-white">AiSpotOn<span className="text-blue-500">.pro</span></h1>
          </div>
          
          <div className="flex-1 max-w-2xl">
            <form onSubmit={(e) => {e.preventDefault(); performSearch(query);}} className="relative group">
              <div className="absolute inset-0 bg-blue-600/10 rounded-full blur-md opacity-0 group-focus-within:opacity-100 transition-opacity"></div>
              <input 
                type="text" 
                placeholder={user ? "Scan Ticker (e.g. BTC) or Compare (AAPL vs MSFT)..." : "Sign in to activate scanner..."} 
                className="relative w-full h-11 px-6 rounded-full bg-zinc-900/50 border border-zinc-800/50 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:bg-zinc-900 transition-all placeholder:text-zinc-600"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                disabled={!user}
              />
              <button type="submit" disabled={loading || !query || !user} className="absolute right-1.5 top-1.5 h-8 px-5 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-black text-[10px] uppercase tracking-widest disabled:opacity-30 transition-all active:scale-95 shadow-lg">
                {loading ? 'Scanning...' : 'Analyze'}
              </button>
            </form>
          </div>

          <div className="flex items-center gap-2">
            {user && (
               <div className="hidden md:flex flex-col items-center px-6 border-l border-zinc-800/50 relative group cursor-help transition-all hover:bg-white/[0.02]">
                  <span className="text-[9px] font-black text-zinc-600 uppercase tracking-[0.2em] mb-1.5">Usage Pool</span>
                  <div className="w-24 h-1.5 bg-zinc-800 rounded-full overflow-hidden mb-1.5 border border-zinc-700/30">
                    <div className={`h-full transition-all duration-1000 ${user.subscription.minutesRemaining < 60 ? 'bg-rose-500' : 'bg-blue-500'}`} style={{ width: `${(user.subscription.minutesRemaining / user.subscription.initialMinutes) * 100}%` }} />
                  </div>
                  <span className={`text-[10px] font-black mono uppercase ${user.subscription.minutesRemaining < 60 ? 'text-rose-500' : 'text-blue-400'}`}>{formatTimeRemaining(user.subscription.minutesRemaining)}</span>
                  
                  {/* ADVANCED TOOLTIP */}
                  <div className="absolute top-full right-0 mt-3 w-80 bg-zinc-950/95 border border-zinc-800/50 rounded-2xl p-6 shadow-3xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 z-[60] backdrop-blur-2xl">
                    <div className="space-y-6">
                      <div className="flex justify-between items-center pb-4 border-b border-zinc-800/50">
                        <span className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Session Intelligence</span>
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      </div>
                      <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-black text-zinc-600 uppercase">Start Point</span>
                          <div className="text-sm font-black text-white mono">{new Date(user.subscription.sessionStartedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                        </div>
                        <div className="space-y-1.5 text-right">
                          <span className="text-[9px] font-black text-zinc-600 uppercase">Limit Vector</span>
                          <div className="text-sm font-black text-blue-500 mono">{new Date(user.subscription.sessionStartedAt + user.subscription.initialMinutes * 60000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                        </div>
                      </div>
                      <div className="pt-4 border-t border-zinc-800/50 grid grid-cols-2 gap-4">
                         <div className="flex flex-col"><span className="text-[8px] font-black text-zinc-600 uppercase mb-1">Consumption</span><span className="text-xs text-zinc-300 font-black mono">{user.subscription.initialMinutes - user.subscription.minutesRemaining}m</span></div>
                         <div className="flex flex-col items-end"><span className="text-[8px] font-black text-zinc-600 uppercase mb-1">Available</span><span className="text-xs text-emerald-500 font-black mono">{user.subscription.minutesRemaining}m</span></div>
                      </div>
                    </div>
                  </div>
               </div>
            )}
            <SystemClock />
            {user ? (
              <button onClick={() => setIsProfileModalOpen(true)} className="flex items-center gap-3 pl-6 border-l border-zinc-800/50 hover:opacity-80 transition-opacity">
                <div className="text-right hidden md:block">
                  <div className="text-[10px] font-black text-white uppercase tracking-tight">{user.name}</div>
                  <div className="text-[8px] font-black text-blue-500 uppercase tracking-widest">Institutional</div>
                </div>
                <div className="w-9 h-9 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-sm font-black text-white shadow-inner">
                  {user.name.charAt(0).toUpperCase()}
                </div>
              </button>
            ) : <button onClick={() => setIsAuthModalOpen(true)} className="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">Activation Required</button>}
          </div>
        </div>
      </header>

      <main className={`px-6 pt-10 mx-auto transition-all duration-500 ${isFullWidth ? 'w-full max-w-[98%]' : 'container'}`}>
        {loading ? (
          <div className="flex flex-col items-center justify-center py-48 space-y-8">
            <div className="relative">
              <div className="w-20 h-20 border-4 border-blue-500/10 border-t-blue-500 rounded-full animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-10 h-10 bg-blue-500/20 rounded-full animate-ping"></div>
              </div>
            </div>
            <div className="text-center space-y-2">
              <p className="text-white text-lg font-black uppercase tracking-[0.4em] animate-pulse">Syncing Intelligence Core</p>
              <p className="text-zinc-600 text-[9px] font-bold uppercase tracking-widest">Injesting Institutional Market Feeds...</p>
            </div>
          </div>
        ) : error ? (
          <div className="max-w-xl mx-auto text-center py-32 bg-rose-500/5 border border-rose-500/20 rounded-3xl p-12">
            <div className="w-16 h-16 bg-rose-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8 text-rose-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </div>
            <p className="text-rose-400 text-sm font-black uppercase tracking-[0.2em] mb-4">{error}</p>
            <button onClick={() => setError(null)} className="text-[10px] font-black text-zinc-500 uppercase underline decoration-rose-500/30 hover:text-white transition-colors">Reset Terminal Connection</button>
          </div>
        ) : comparison ? (
          <ComparisonView data1={comparison[0]} data2={comparison[1]} />
        ) : analysis ? (
          <AnalysisView data={analysis} onExecuteTrade={() => setIsTradeModalOpen(true)} />
        ) : (
          <div className="flex flex-col items-center justify-center py-48 space-y-6 opacity-30">
            <div className="w-24 h-24 border-2 border-dashed border-zinc-800 rounded-3xl flex items-center justify-center">
               <svg className="w-10 h-10 text-zinc-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            </div>
            <div className="text-center">
              <h2 className="text-zinc-500 text-xl font-black uppercase tracking-[0.4em]">Standby Mode</h2>
              <p className="text-zinc-700 text-[10px] font-bold uppercase tracking-[0.3em] mt-2">Scanner Idle • Enter Ticker to Begin</p>
            </div>
          </div>
        )}
      </main>

      <footer className="fixed bottom-0 left-0 w-full p-4 text-center text-[9px] text-zinc-800 bg-black/80 backdrop-blur-md border-t border-zinc-900/50 pointer-events-none z-40 uppercase tracking-[0.3em] font-black">
        Terminal v1.0.1 • Institutional Grounding Active • Sec-Scan: Enforced • © 2026 AiSpotOn.pro
      </footer>

      <TradeModal isOpen={isTradeModalOpen} onClose={() => setIsTradeModalOpen(false)} analysis={analysis} onTradeExecuted={() => {}} />
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} onLoginSuccess={handleLoginSuccess} />
      {user && <ProfileModal isOpen={isProfileModalOpen} onClose={() => setIsProfileModalOpen(false)} user={user} history={userHistory} totalPayments={totalPayments} onLogout={() => setUser(null)} onRefreshHistory={() => refreshUserStats(user.id)} onLoadSnapshot={(s) => setAnalysis(s)} />}
      {user && <PaymentModal isOpen={isPaymentModalOpen} user={user} onPaymentComplete={(u) => {setUser(u); setIsPaymentModalOpen(false);}} reason={paymentReason} />}
    </div>
  );
};

export default App;
