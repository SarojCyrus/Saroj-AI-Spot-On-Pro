
import React from 'react';
import { User, UserHistoryItem } from '../types';
import { clearUserHistory } from '../services/userService';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User;
  history: UserHistoryItem[];
  totalPayments: number;
  onLogout: () => void;
  onRefreshHistory: () => void;
  onLoadSnapshot: (snapshot: any) => void;
}

const ProfileModal: React.FC<ProfileModalProps> = ({ 
  isOpen, onClose, user, history, totalPayments, onLogout, onRefreshHistory, onLoadSnapshot 
}) => {
  if (!isOpen) return null;

  const handleClearData = () => {
    if (confirm("Are you sure you want to delete all historical usage data? This action cannot be undone.")) {
      clearUserHistory(user.id);
      onRefreshHistory();
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-zinc-900 border border-zinc-800 w-full max-w-4xl h-[80vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-300">
        
        {/* Header */}
        <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-950/50">
          <div className="flex items-center gap-4">
             <div className="w-12 h-12 bg-zinc-800 rounded-full flex items-center justify-center font-black text-lg text-white border border-zinc-700">
               {user.name.charAt(0).toUpperCase()}
             </div>
             <div>
               <h3 className="text-lg font-black text-white uppercase tracking-tight">{user.name}</h3>
               <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">{user.email}</p>
             </div>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar / Stats */}
          <div className="w-64 bg-zinc-950/30 border-r border-zinc-800 p-6 space-y-8 overflow-y-auto hidden md:block">
            <div>
              <span className="text-[9px] font-black text-zinc-600 uppercase tracking-widest block mb-2">Member Since</span>
              <span className="text-xs font-bold text-zinc-300 mono">{new Date(user.joinedAt).toLocaleDateString()}</span>
            </div>
            
            <div>
              <span className="text-[9px] font-black text-zinc-600 uppercase tracking-widest block mb-2">Accumulated Payments</span>
              <div className="text-2xl font-black text-emerald-400 mono tracking-tight">${totalPayments.toFixed(2)}</div>
              <span className="text-[9px] text-zinc-600 italic mt-1 block">Platform Fees & Commissions</span>
            </div>

            <div>
              <span className="text-[9px] font-black text-zinc-600 uppercase tracking-widest block mb-2">Total Activities</span>
              <div className="text-xl font-black text-blue-400 mono">{history.length}</div>
              <span className="text-[9px] text-zinc-600 italic mt-1 block">Last 30 Days</span>
            </div>

            <div className="pt-8 border-t border-zinc-800 space-y-3">
              <button 
                onClick={handleClearData}
                className="w-full py-2 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 text-rose-400 rounded text-[10px] font-black uppercase tracking-widest transition-all"
              >
                Delete Usage Data
              </button>
              <button 
                onClick={onLogout}
                className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded text-[10px] font-black uppercase tracking-widest transition-all"
              >
                Sign Out
              </button>
            </div>
          </div>

          {/* Main History Area */}
          <div className="flex-1 overflow-y-auto p-8 custom-scrollbar bg-zinc-900">
             <div className="flex justify-between items-center mb-6">
                <h4 className="text-xs font-black text-white uppercase tracking-widest flex items-center gap-2">
                  <div className="w-1 h-4 bg-blue-500"></div> Usage History (30 Days)
                </h4>
                <div className="flex items-center gap-2">
                   <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                   <span className="text-[9px] font-bold text-zinc-500 uppercase">Auto-Retention Active</span>
                </div>
             </div>

             {history.length === 0 ? (
               <div className="flex flex-col items-center justify-center h-64 border border-dashed border-zinc-800 rounded-xl">
                 <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest">No Activity Recorded</p>
                 <p className="text-[9px] text-zinc-700 mt-2">Searches and trades will appear here.</p>
               </div>
             ) : (
               <div className="space-y-3">
                 {history.map((item) => (
                   <div key={item.id} className="bg-zinc-950 border border-zinc-800 p-4 rounded-xl hover:border-zinc-700 transition-colors group flex justify-between items-center">
                      <div className="flex items-start gap-4">
                        <div className={`w-8 h-8 rounded flex items-center justify-center border ${
                          item.type === 'TRADE_EXECUTION' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' : 'bg-blue-500/10 border-blue-500/20 text-blue-500'
                        }`}>
                          {item.type === 'TRADE_EXECUTION' ? '$' : 'S'}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                             <span className="text-xs font-black text-white">{item.symbol}</span>
                             <span className="text-[9px] font-bold text-zinc-500 uppercase px-1.5 py-0.5 bg-zinc-800 rounded">{item.assetType}</span>
                             {item.platformFee > 0 && <span className="text-[9px] font-black text-emerald-500 mono">+${item.platformFee.toFixed(2)} Fee</span>}
                          </div>
                          <p className="text-[10px] text-zinc-400 mt-1 line-clamp-1">{item.details}</p>
                          <p className="text-[9px] text-zinc-600 font-mono mt-1">{new Date(item.timestamp).toLocaleString()}</p>
                        </div>
                      </div>
                      
                      {item.dataSnapshot && (
                        <button 
                          onClick={() => { onClose(); onLoadSnapshot(item.dataSnapshot); }}
                          className="px-3 py-1.5 bg-zinc-800 text-zinc-300 hover:bg-blue-600 hover:text-white rounded text-[9px] font-black uppercase tracking-widest transition-all opacity-0 group-hover:opacity-100"
                        >
                          Load
                        </button>
                      )}
                   </div>
                 ))}
               </div>
             )}
             
             <p className="text-[9px] text-zinc-600 italic mt-8 text-center border-t border-zinc-800 pt-4">
               Data Retention Policy: Historical usage data including search parameters, estimations, and trade logs are retained for 30 days for compliance and user convenience. You may request immediate deletion via the "Delete Usage Data" option.
             </p>
          </div>
        </div>

        {/* Mobile Logout (visible only on small screens) */}
        <div className="p-4 bg-zinc-950 border-t border-zinc-800 md:hidden">
          <button 
             onClick={onLogout}
             className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded text-[10px] font-black uppercase tracking-widest transition-all"
           >
             Sign Out
           </button>
        </div>
      </div>
    </div>
  );
};

export default ProfileModal;
