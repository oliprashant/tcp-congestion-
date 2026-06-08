import React from 'react';
import { BookOpen, AlertCircle, HelpCircle, ArrowUpRight, CheckCircle2 } from 'lucide-react';

export const MentorGuide: React.FC = () => {
  return (
    <div className="bg-[#161922] rounded-xl border border-white/5 p-6 flex flex-col gap-6 shadow-2xl" id="mentor-guide-container">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-[#0A0C10] text-[#10b981] border border-white/10 rounded-xl">
          <BookOpen className="w-5 h-5 text-emerald-400" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-white uppercase tracking-wider font-display">TCP Congestion Control - Q-Learning Core Theory</h2>
          <p className="text-sm text-slate-400">A mentor's handbook to first-principles network optimization</p>
        </div>
      </div>

      {/* Grid of educational cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Why traditional TCP falls short */}
        <div className="flex flex-col gap-3 p-4 rounded-xl bg-orange-950/20 border border-orange-500/25">
          <div className="flex items-center gap-2 text-orange-400 font-bold text-sm">
            <AlertCircle className="w-4 h-4 text-orange-400" />
            <span>Reactive "Sawtooth" Waveforms (Reno & CUBIC)</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Standard algorithms (like TCP Reno and CUBIC) act blindly on a rule-based reactive paradigm: 
            <em className="text-orange-205 text-orange-300"> "Increase the window size linearly until a packet drop occurs, then drop the window immediately by 50%."</em>
          </p>
          <p className="text-xs text-slate-300 leading-relaxed">
            This creates the famous **sawtooth curve**. By design, Reno and CUBIC **force physical queues to overflow** resulting in high latencies (jitter) and severe transmission waste (packet loss) just to measure the link's bottleneck capacity.
          </p>
        </div>

        {/* Why DQN is the solution */}
        <div className="flex flex-col gap-3 p-4 rounded-xl bg-blue-950/20 border border-blue-500/25">
          <div className="flex items-center gap-2 text-blue-400 font-bold text-sm">
            <ArrowUpRight className="w-4 h-4 text-blue-400" />
            <span>Proactive Control Law (Deep Q-Learning)</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            A Deep Q-Network agent treats the congestion engine as a Reinforcement Learning environment. At every round-trip interval, 
            it samples network status indicators (CWND, unacknowledged bytes, RTT, loss rate, throughput, connection time).
          </p>
          <p className="text-xs text-slate-300 leading-relaxed">
            Through **exploratory value evaluation**, the DQN agent maintains the congestion window at the <strong className="text-blue-300">optimal "knee-point"</strong> of the network curve. It maximizes throughput *before* queue buffers overflow, keeping RTT latency low and packet loss close to zero.
          </p>
        </div>
      </div>

      <div className="h-px bg-white/5 my-1" />

      {/* States - Actions - Rewards table */}
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
          <HelpCircle className="w-4 h-4 text-slate-500" />
          <span>The Reinforcement Learning Formulation</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-3.5 rounded-lg border border-white/10 bg-[#0A0C10]">
            <div className="text-xs font-bold text-white mb-1.5 flex items-center gap-1.5 uppercase tracking-wider">
              <span className="w-2.5 h-2.5 rounded-full block shrink-0" style={{ backgroundColor: '#2563eb' }} />
              <span>State Vector (S)</span>
            </div>
            <ul className="text-2xs text-slate-400 flex flex-col gap-1 list-disc pl-3">
              <li>Connection time elapsed (ratio)</li>
              <li>Current congestion window (bytes)</li>
              <li>Unacknowledged bytes in flight</li>
              <li>ACK packets received</li>
              <li>Throughput (Mbps)</li>
              <li>RTT delay (seconds)</li>
              <li>Packet loss rate (fraction)</li>
            </ul>
          </div>

          <div className="p-3.5 rounded-lg border border-white/10 bg-[#0A0C10]">
            <div className="text-xs font-bold text-white mb-1.5 flex items-center gap-1.5 uppercase tracking-wider">
              <span className="w-2.5 h-2.5 rounded-full block shrink-0" style={{ backgroundColor: '#10B981' }} />
              <span>Action Space (A)</span>
            </div>
            <ul className="text-2xs text-slate-400 flex flex-col gap-1 list-decimal pl-3">
              <li>Increase size by 1 MSS</li>
              <li>Halve window size (-50%)</li>
              <li>Maintain window size</li>
              <li>Exponential growth (x2)</li>
              <li>Linear growth (+0.5 MSS)</li>
              <li>Fast recovery adjustment (x0.7)</li>
            </ul>
          </div>

          <div className="p-3.5 rounded-lg border border-white/10 bg-[#0A0C10]">
            <div className="text-xs font-bold text-white mb-1.5 flex items-center gap-1.5 uppercase tracking-wider">
              <span className="w-2.5 h-2.5 rounded-full block shrink-0" style={{ backgroundColor: '#6366F1' }} />
              <span>Reward Structure (R)</span>
            </div>
            <div className="text-2xs text-slate-400 flex flex-col gap-2 leading-relaxed">
              <p className="font-mono bg-[#1D212B] p-1.5 rounded-md border border-white/10 inline-block text-blue-400 text-center">
                r = α * (t_norm) - (1-α) * (r_norm)
              </p>
              <p>
                Balances two competing objectives: maximizing normalized throughput (t_norm) and minimizing normalized RTT queuing delay (r_norm) where α = 0.5.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Deliverable achievements checklist */}
      <div className="bg-[#0A0C10] p-4 rounded-xl border border-white/10 flex flex-col gap-2">
        <span className="text-xs font-semibold text-slate-400 uppercase">Expected Outcome Highlights</span>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-2xs text-slate-400 leading-relaxed">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4.5 h-4.5 text-blue-400 shrink-0" />
            <span>Throughput improvements of 15% - 20% compared to Reno.</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4.5 h-4.5 text-blue-400 shrink-0" />
            <span>Elimination of queue sawtooth spikes, generating smooth RTT graphs.</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4.5 h-4.5 text-blue-400 shrink-0" />
            <span>Prevention of drop-loops on high-delay links (Satellite / BDP).</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4.5 h-4.5 text-blue-400 shrink-0" />
            <span>Stable, robust convergence rates using Double DQN state tracking.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
