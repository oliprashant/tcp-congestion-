import React, { useEffect } from 'react';
import { Toast } from '../types';
import { X, Trophy, Info, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ToastContainerProps {
  toasts: Toast[];
  onRemove: (id: string | number) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onRemove }) => {
  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 pointer-events-none max-w-sm w-full font-sans">
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} onRemove={onRemove} />
        ))}
      </AnimatePresence>
    </div>
  );
};

const ToastCard: React.FC<{ toast: Toast; onRemove: (id: string | number) => void }> = ({
  toast,
  onRemove,
}) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onRemove(toast.id);
    }, 5000);
    return () => clearTimeout(timer);
  }, [toast.id, onRemove]);

  const getIcon = () => {
    switch (toast.type) {
      case 'success':
        return <Trophy className="w-5 h-5 text-amber-400 shrink-0" />;
      case 'info':
        return <Info className="w-5 h-5 text-blue-450 shrink-0" />;
      default:
        return <Sparkles className="w-5 h-5 text-emerald-400 shrink-0" />;
    }
  };

  const borderClass =
    toast.type === 'success'
      ? 'border-amber-500/30 shadow-amber-950/20'
      : 'border-blue-500/30 shadow-blue-950/20';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.2 } }}
      className={`pointer-events-auto w-full bg-[#161922] border ${borderClass} rounded-xl p-4 shadow-2xl flex items-start gap-3 text-white overflow-hidden relative`}
    >
      {/* Accent strip */}
      <div
        className={`absolute left-0 top-0 bottom-0 w-1 ${
          toast.type === 'success' ? 'bg-amber-500' : 'bg-blue-500'
        }`}
      />

      <div className="pl-1 shrink-0">{getIcon()}</div>

      <div className="flex-1 flex flex-col gap-0.5 select-none">
        <h4 className="text-sm font-bold tracking-tight text-white">{toast.title}</h4>
        <p className="text-xs text-slate-300 leading-normal">{toast.message}</p>

        {toast.reward !== undefined && (
          <div className="mt-2 flex items-center gap-2">
            <span className="text-[10px] font-mono bg-[#0A0C10] border border-white/5 px-2 py-0.5 rounded text-amber-400 font-semibold">
              Reward: {toast.reward.toFixed(2)}
            </span>
            {toast.episode !== undefined && (
              <span className="text-[10px] font-mono bg-[#0A0C10] border border-white/5 px-2 py-0.5 rounded text-slate-400">
                Ep {toast.episode}
              </span>
            )}
          </div>
        )}
      </div>

      <button
        onClick={() => onRemove(toast.id)}
        className="text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0"
        type="button"
        aria-label="Close"
      >
        <X className="w-4 h-4" />
      </button>
    </motion.div>
  );
};
