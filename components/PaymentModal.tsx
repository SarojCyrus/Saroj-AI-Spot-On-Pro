
import React, { useState } from 'react';
import { User } from '../types';
import { processBasePayment, processOveragePayment } from '../services/userService';

interface PaymentModalProps {
  isOpen: boolean;
  user: User;
  onPaymentComplete: (updatedUser: User) => void;
  reason: 'EXPIRED' | 'EMPTY_BALANCE' | 'NEW_USER';
}

const PaymentModal: React.FC<PaymentModalProps> = ({ isOpen, user, onPaymentComplete, reason }) => {
  const [selectedTopUpHours, setSelectedTopUpHours] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isOpen) return null;

  // Determine which view to show
  // If user is new OR billing cycle expired -> Show Base Plan ($39)
  // If user has active billing cycle but 0 minutes -> Show Top Up ($2.99/hr)
  
  const isBasePlanRequired = reason === 'NEW_USER' || reason === 'EXPIRED';

  const handleBasePayment = async () => {
    setIsProcessing(true);
    await new Promise(r => setTimeout(r, 1500)); // Sim delay
    const updatedUser = processBasePayment(user);
    setIsProcessing(false);
    onPaymentComplete(updatedUser);
  };

  const handleOveragePayment = async () => {
    setIsProcessing(true);
    await new Promise(r => setTimeout(r, 1500)); // Sim delay
    const updatedUser = processOveragePayment(user, selectedTopUpHours);
    setIsProcessing(false);
    onPaymentComplete(updatedUser);
  };

  const topUpCost = selectedTopUpHours * 2.99;

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/90 backdrop-blur-lg animate-in fade-in duration-300">
      <div className="bg-zinc-900 border border-zinc-800 w-full max-w-lg rounded-2xl shadow-[0_0_50px_rgba(37,99,235,0.2)] overflow-hidden animate-in zoom-in-95 duration-300">
        
        <div className="p-8 bg-zinc-950/50 border-b border-zinc-800 text-center">
          <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center font-black text-2xl text-white mx-auto mb-4 shadow-[0_0_20px_rgba(37,99,235,0.4)]">
            $
          </div>
          <h3 className="text-xl font-black text-white uppercase tracking-tight">Service Access Required</h3>
          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-2">
            {reason === 'EXPIRED' ? 'Monthly Billing Cycle Ended' : reason === 'EMPTY_BALANCE' ? 'Allocated Hours Exhausted' : 'Activate Institutional Account'}
          </p>
        </div>

        <div className="p-8 space-y-8">
          
          {isBasePlanRequired ? (
            <div className="space-y-6">
              <div className="p-6 rounded-xl border border-blue-500/30 bg-blue-500/5 relative overflow-hidden group hover:border-blue-500/50 transition-colors cursor-pointer" onClick={handleBasePayment}>
                <div className="absolute top-0 right-0 bg-blue-600 text-[8px] font-black text-white px-2 py-1 rounded-bl-lg uppercase tracking-widest">
                  Monthly Standard
                </div>
                <div className="flex justify-between items-end mb-4">
                  <span className="text-xs font-black text-zinc-300 uppercase tracking-widest">First 8 Hours</span>
                  <span className="text-2xl font-black text-white mono">$39.00</span>
                </div>
                <p className="text-[11px] text-zinc-400 leading-relaxed mb-4">
                  Includes 8 hours of institutional terminal usage. Valid for 30 days. Unused hours do not roll over.
                </p>
                <button 
                  disabled={isProcessing}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-black uppercase tracking-widest transition-all shadow-lg flex justify-center items-center gap-2"
                >
                  {isProcessing ? 'Processing...' : 'Pay $39.00 & Activate'}
                </button>
              </div>
              <p className="text-[9px] text-zinc-600 text-center italic">
                Secure payment via Institutional Gateway. Usage beyond 8 hours will be charged at $2.99/hour.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-zinc-950 border border-zinc-800 p-6 rounded-xl">
                 <div className="flex justify-between items-center mb-6">
                   <h4 className="text-xs font-black text-white uppercase tracking-widest">Extend Usage Time</h4>
                   <span className="text-[10px] font-bold text-emerald-400 uppercase bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded">Rate: $2.99 / HR</span>
                 </div>

                 <div className="space-y-6">
                   <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold text-zinc-400 uppercase">Hours Selected</span>
                      <span className="text-xl font-black text-white mono">{selectedTopUpHours} HR</span>
                   </div>
                   
                   <input 
                     type="range" 
                     min="1" 
                     max="20" 
                     step="1"
                     value={selectedTopUpHours}
                     onChange={(e) => setSelectedTopUpHours(parseInt(e.target.value))}
                     className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                   />

                   <div className="flex justify-between items-center pt-4 border-t border-zinc-800">
                      <span className="text-[10px] font-bold text-zinc-400 uppercase">Total Charge</span>
                      <span className="text-2xl font-black text-blue-400 mono">${topUpCost.toFixed(2)}</span>
                   </div>
                 </div>
              </div>

              <button 
                onClick={handleOveragePayment}
                disabled={isProcessing}
                className="w-full py-3 bg-white text-black hover:bg-zinc-200 rounded-lg text-xs font-black uppercase tracking-widest transition-all shadow-lg flex justify-center items-center gap-2"
              >
                {isProcessing ? 'Processing...' : `Confirm Payment $${topUpCost.toFixed(2)}`}
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default PaymentModal;
