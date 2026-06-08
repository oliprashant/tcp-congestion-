import React from 'react';
import { Play, Settings, Sliders, Zap, Database, Server, RefreshCw } from 'lucide-react';
import { SimulationConfig } from '../types';

interface NetworkConfigProps {
  config: SimulationConfig;
  onChange: (config: SimulationConfig) => void;
  onStartTraining: () => void;
  isTraining: boolean;
}

const ENVIRONMENT_PROFILES = [
  {
    name: 'Broadband (Standard)',
    icon: Server,
    bandwidth: 10,
    delay: 50,
    loss: 0.001,
    episodes: 30,
    maxSteps: 100,
    description: '10 Mbps symmetric link, 50ms propagation latency, 0.1% loss.'
  },
  {
    name: 'High Loss Wireless',
    icon: Zap,
    bandwidth: 15,
    delay: 20,
    loss: 0.015,
    episodes: 40,
    maxSteps: 100,
    description: 'Unstable wireless hop: 1.5% random packet-loss rate.'
  },
  {
    name: 'Satellite BDP Link',
    icon: Database,
    bandwidth: 8,
    delay: 250,
    loss: 0.0005,
    episodes: 50,
    maxSteps: 100,
    description: 'High Bandwidth-Delay Product (BDP): heavy propagation delay (250ms).'
  }
];

export const NetworkConfig: React.FC<NetworkConfigProps> = ({
  config,
  onChange,
  onStartTraining,
  isTraining,
}) => {
  const handleProfileSelect = (prof: typeof ENVIRONMENT_PROFILES[0]) => {
    onChange({
      bandwidth: prof.bandwidth,
      delay: prof.delay,
      loss: prof.loss,
      episodes: prof.episodes,
      maxSteps: prof.maxSteps,
    });
  };

  return (
    <div className="bg-[#161922] rounded-xl border border-white/5 p-6 flex flex-col gap-6 shadow-2xl" id="network-config-container">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-[#0A0C10] text-blue-450 border border-white/10 rounded-xl">
          <Sliders className="w-5 h-5 text-blue-400" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-white uppercase tracking-wider font-display">Environment Configuration</h2>
          <p className="text-sm text-slate-400">Configure topology and agent parameters</p>
        </div>
      </div>

      {/* Preset Profiles */}
      <div className="flex flex-col gap-2.5">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Environment Profiles</span>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {ENVIRONMENT_PROFILES.map((prof) => {
            const Icon = prof.icon;
            const isSelected =
              config.bandwidth === prof.bandwidth &&
              config.delay === prof.delay &&
              config.loss === prof.loss;

            return (
              <button
                key={prof.name}
                type="button"
                onClick={() => handleProfileSelect(prof)}
                disabled={isTraining}
                className={`flex flex-col text-left p-3.5 rounded-xl border transition-all ${
                  isSelected
                    ? 'border-blue-500/50 bg-[#1D212B] shadow-2xl'
                    : 'border-white/5 bg-[#0A0C10] hover:border-white/10 hover:bg-[#1D212B]/50 text-slate-300'
                } ${isTraining ? 'opacity-60 cursor-not-allowed' : ''}`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <Icon className={`w-4 h-4 ${isSelected ? 'text-blue-400' : 'text-slate-400'}`} />
                  <span className={`text-sm font-semibold ${isSelected ? 'text-blue-400' : 'text-slate-200'}`}>
                    {prof.name}
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-normal">{prof.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-white/5 my-1" />

      {/* Parameter Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Link Speed */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-slate-400 flex justify-between uppercase tracking-wider">
            <span>Link Bandwidth</span>
            <span className="text-blue-400 font-mono font-medium">{config.bandwidth} Mbps</span>
          </label>
          <input
            type="range"
            min="2"
            max="100"
            step="1"
            value={config.bandwidth}
            onChange={(e) => onChange({ ...config, bandwidth: Number(e.target.value) })}
            disabled={isTraining}
            className="w-full h-1.5 bg-[#0A0C10] rounded-lg appearance-none cursor-pointer accent-blue-500 border border-white/10 disabled:opacity-50"
          />
          <span className="text-xs text-slate-500">Controls the link capacity bottle-neck</span>
        </div>

        {/* Link Latency */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-slate-400 flex justify-between uppercase tracking-wider">
            <span>Propagation Delay</span>
            <span className="text-blue-400 font-mono font-medium">{config.delay} ms</span>
          </label>
          <input
            type="range"
            min="5"
            max="400"
            step="5"
            value={config.delay}
            onChange={(e) => onChange({ ...config, delay: Number(e.target.value) })}
            disabled={isTraining}
            className="w-full h-1.5 bg-[#0A0C10] rounded-lg appearance-none cursor-pointer accent-blue-500 border border-white/10 disabled:opacity-50"
          />
          <span className="text-xs text-slate-500">One-way transmission delay (RTT is 2x delay)</span>
        </div>

        {/* Packet Loss */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-slate-400 flex justify-between uppercase tracking-wider">
            <span>Random Error Loss</span>
            <span className="text-blue-400 font-mono font-medium">{(config.loss * 100).toFixed(2)}%</span>
          </label>
          <input
            type="range"
            min="0"
            max="0.05"
            step="0.0005"
            value={config.loss}
            onChange={(e) => onChange({ ...config, loss: Number(e.target.value) })}
            disabled={isTraining}
            className="w-full h-1.5 bg-[#0A0C10] rounded-lg appearance-none cursor-pointer accent-blue-500 border border-white/10 disabled:opacity-50"
          />
          <span className="text-xs text-slate-500">Base packet loss rate from channel noise</span>
        </div>

        {/* Training Duration */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-slate-400 flex justify-between uppercase tracking-wider">
            <span>Training Episodes</span>
            <span className="text-blue-400 font-mono font-medium">{config.episodes} Runs</span>
          </label>
          <input
            type="range"
            min="5"
            max="150"
            step="5"
            value={config.episodes}
            onChange={(e) => onChange({ ...config, episodes: Number(e.target.value) })}
            disabled={isTraining}
            className="w-full h-1.5 bg-[#0A0C10] rounded-lg appearance-none cursor-pointer accent-blue-500 border border-white/10 disabled:opacity-50"
          />
          <span className="text-xs text-slate-500">Total epochs for DQN exploration and convergence</span>
        </div>
      </div>

      {/* Start Button */}
      <button
        type="button"
        onClick={onStartTraining}
        disabled={isTraining}
        id="start-training-btn"
        className="mt-2 w-full flex items-center justify-center gap-2 px-5 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium text-sm shadow-lg shadow-blue-900/20 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none"
      >
        {isTraining ? (
          <>
            <RefreshCw className="w-5 h-5 animate-spin text-white" />
            <span>Training Agent in Real-Time...</span>
          </>
        ) : (
          <>
            <Play className="w-4 h-4 fill-current text-white" />
            <span>Start DQN Reinforcement Training</span>
          </>
        )}
      </button>
    </div>
  );
};
