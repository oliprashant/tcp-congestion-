import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Brain, Activity, TrendingUp, HelpCircle } from 'lucide-react';
import { EpisodeInfo } from '../types';

interface LiveChartsProps {
  episodes: EpisodeInfo[];
  epsilon: number;
  currentEpisode: number;
  totalEpisodes: number;
}

export const LiveCharts: React.FC<LiveChartsProps> = ({
  episodes,
  epsilon,
  currentEpisode,
  totalEpisodes,
}) => {
  // Compute standard summary statistics
  const maxReward = episodes.length > 0 ? Math.max(...episodes.map(e => e.reward)) : 0;
  const avgThroughput =
    episodes.length > 0
      ? (episodes.reduce((sum, e) => sum + e.avgThroughput, 0) / episodes.length).toFixed(1)
      : '0.0';
  const avgRtt =
    episodes.length > 0
      ? ((episodes.reduce((sum, e) => sum + e.avgRtt, 0) / episodes.length) * 1000).toFixed(1)
      : '0.0';

  const chartData = episodes.map((ep) => ({
    episode: ep.episode,
    Reward: ep.reward,
    Throughput: ep.avgThroughput,
    RTT: parseFloat((ep.avgRtt * 1000).toFixed(1)), // convert to ms
  }));

  return (
    <div className="flex flex-col gap-6" id="live-charts-container">
      {/* Grid of Micro Stats cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Status */}
        <div className="bg-[#161922] border border-white/5 rounded-xl p-4 shadow-2xl flex flex-col justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Progress</span>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-2xl font-bold text-white font-display">
              {currentEpisode}
            </span>
            <span className="text-slate-500 text-sm">/ {totalEpisodes}</span>
          </div>
          <div className="w-full bg-[#0A0C10] border border-white/10 rounded-full h-1.5 mt-3 overflow-hidden">
            <div
              className="bg-blue-500 h-1.5 rounded-full transition-all duration-300"
              style={{ width: `${(currentEpisode / totalEpisodes) * 100}%` }}
            />
          </div>
        </div>

        {/* Epsilon */}
        <div className="bg-[#161922] border border-white/5 rounded-xl p-4 shadow-2xl flex flex-col justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center justify-between">
            <span>Exploration (ε)</span>
            <span className="text-[10px] bg-[#0A0C10] text-slate-400 border border-white/10 px-1.5 py-0.5 rounded-sm lowercase font-normal">epsilon-decay</span>
          </span>
          <span className="text-2xl font-bold text-indigo-400 font-display mt-2">
            {epsilon.toFixed(2)}
          </span>
          <p className="text-xs text-slate-400 mt-2 leading-tight">
            {epsilon > 0.5 ? 'Exploring new states' : epsilon > 0.1 ? 'Refining control policy' : 'Exploiting learned models'}
          </p>
        </div>

        {/* Max Reward */}
        <div className="bg-[#161922] border border-white/5 rounded-xl p-4 shadow-2xl flex flex-col justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Max Reward Peak</span>
          <span className="text-2xl font-bold text-emerald-400 font-display mt-2">
            {maxReward > 0 ? maxReward.toFixed(1) : '—'}
          </span>
          <p className="text-xs text-slate-400 mt-2">Shows agent learning convergence</p>
        </div>

        {/* Combined Metrics */}
        <div className="bg-[#161922] border border-white/5 rounded-xl p-4 shadow-2xl flex flex-col justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Avg Perf (Tput / RTT)</span>
          <div className="flex flex-col gap-0.5 mt-2">
            <div className="flex justify-between items-baseline">
              <span className="text-sm font-semibold text-slate-350">Throughput</span>
              <span className="text-sm font-mono font-medium text-blue-400">{avgThroughput} Mbps</span>
            </div>
            <div className="flex justify-between items-baseline">
              <span className="text-sm font-semibold text-slate-355 text-slate-350">RTT delay</span>
              <span className="text-sm font-mono font-medium text-blue-400">{avgRtt} ms</span>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Cumulative Rewards curve */}
        <div className="bg-[#161922] rounded-xl shadow-2xl border border-white/5 p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white font-display flex items-center gap-2">
              <Brain className="w-4 h-4 text-blue-400" />
              <span>DQN Cumulative Episode Reward</span>
            </h3>
            <span className="text-xs text-slate-500 font-mono">r = α * t_norm - (1-α) * rtt_norm</span>
          </div>

          <div className="h-64 mt-1">
            {chartData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-6 border-2 border-dashed border-white/10 rounded-xl text-slate-500">
                <TrendingUp className="w-8 h-8 stroke-1 text-slate-600 mb-2 animate-pulse" />
                <span className="text-sm">Awaiting learning logs...</span>
                <span className="text-xs text-slate-500">Click Start Training above to stream live feedback.</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#272D3D" />
                  <XAxis dataKey="episode" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#161922', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff' }}
                    labelFormatter={(label) => `Episode ${label}`}
                  />
                  <Line
                    type="monotone"
                    dataKey="Reward"
                    stroke="#3b82f6"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: '#3b82f6' }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Dynamic Throughput and RTT delay curves */}
        <div className="bg-[#161922] rounded-xl shadow-2xl border border-white/5 p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white font-display flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              <span>Throughput vs Delay Waveform</span>
            </h3>
            <span className="text-xs text-slate-500">Real-Time Metrics</span>
          </div>

          <div className="h-64 mt-1">
            {chartData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-6 border-2 border-dashed border-white/10 rounded-xl text-slate-500">
                <Activity className="w-8 h-8 stroke-1 text-slate-600 mb-2 animate-pulse" />
                <span className="text-sm">Awaiting simulation telemetry...</span>
                <span className="text-xs text-slate-500">Physics parameters populate here live.</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#272D3D" />
                  <XAxis dataKey="episode" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis yAxisId="left" stroke="#3b82f6" fontSize={11} tickLine={false} label={{ value: 'Mbps', angle: -90, position: 'insideLeft', offset: 10, fill: '#3b82f6', style: { fontSize: 10 } }} />
                  <YAxis yAxisId="right" orientation="right" stroke="#10b981" fontSize={11} tickLine={false} label={{ value: 'RTT (ms)', angle: 90, position: 'insideRight', offset: 10, fill: '#10b981', style: { fontSize: 10 } }} />
                  <Tooltip contentStyle={{ backgroundColor: '#161922', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff' }} />
                  <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="Throughput"
                    name="Throughput (Mbps)"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="RTT"
                    name="RTT Latency (ms)"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
