import React, { useEffect, useRef } from 'react';
import { Terminal, Database, ShieldAlert, Cpu } from 'lucide-react';

interface HistoryViewerProps {
  logs: string[];
  status: string;
}

export const HistoryViewer: React.FC<HistoryViewerProps> = ({ logs, status }) => {
  const terminalEndRef = useRef<HTMLDivElement>(null);

  // Automatically scroll the simulator terminal down on update streams
  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  return (
    <div className="bg-[#161922] rounded-xl border border-white/5 p-5 flex flex-col gap-4 text-slate-100 shadow-2xl" id="history-viewer-container">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Terminal className="w-4.5 h-4.5 text-blue-400" />
          <h3 className="text-sm font-semibold font-display tracking-tight text-white">Agent Console Streams</h3>
        </div>
        <div className="flex items-center gap-2">
          {status === 'Running' && (
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500" />
            </span>
          )}
          <span
            className={`text-2xs uppercase tracking-widest font-mono font-semibold px-2 py-0.5 rounded-sm ${
              status === 'Completed'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                : status === 'Running'
                ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                : status === 'Failed'
                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                : 'bg-[#0A0C10] text-[#E2E8F0] border border-white/10'
            }`}
          >
            {status}
          </span>
        </div>
      </div>

      {/* Terminal View */}
      <div className="bg-[#0A0C10] rounded-xl border border-white/10 p-4 h-64 overflow-y-auto font-mono text-xs text-slate-300 leading-relaxed flex flex-col gap-1.5 custom-scrollbar">
        {logs.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 font-sans gap-2">
            <Cpu className="w-6 h-6 text-slate-600 animate-pulse" />
            <span>Telemetry buffer is empty. Ready to listen...</span>
          </div>
        ) : (
          logs.map((log, index) => {
            let logColor = 'text-slate-300';
            if (log.includes('Reward =')) logColor = 'text-blue-300';
            if (log.includes('completed')) logColor = 'text-emerald-300';
            if (log.includes('Exception') || log.includes('failed')) logColor = 'text-rose-400';

            return (
              <div key={index} className={`${logColor} hover:bg-slate-900/40 px-1 py-0.5 rounded-xs transition-colors`}>
                <span className="text-slate-500 mr-2">[{new Date().toLocaleTimeString()}]</span>
                <span>{log}</span>
              </div>
            );
          })
        )}
        <div ref={terminalEndRef} />
      </div>

      {/* Database sync indicators */}
      <div className="flex items-center justify-between text-2xs text-slate-500 font-mono pt-1">
        <span className="flex items-center gap-1">
          <Database className="w-3.5 h-3.5" />
          <span>Local SQLite Database synchronizing: OK</span>
        </span>
        <span className="flex items-center gap-1">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>RL Target Parameter buffers: online</span>
        </span>
      </div>
    </div>
  );
};
