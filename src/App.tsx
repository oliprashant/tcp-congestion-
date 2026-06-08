import { useState, useEffect, useRef } from 'react';
import { NetworkConfig } from './components/NetworkConfig';
import { LiveCharts } from './components/LiveCharts';
import { ComparisonCharts } from './components/ComparisonCharts';
import { HistoryViewer } from './components/HistoryViewer';
import { CodeExporter } from './components/CodeExporter';
import { MentorGuide } from './components/MentorGuide';
import { SimulationConfig, EpisodeInfo, ComparisonResult, TrainingStatus, Toast } from './types';
import { Activity, Brain, FileCode, BookOpen, Network, ShieldCheck, HeartPulse } from 'lucide-react';
import { ToastContainer } from './components/ToastNotification';

export default function App() {
  const [config, setConfig] = useState<SimulationConfig>({
    bandwidth: 10,
    delay: 50,
    loss: 0.001,
    episodes: 30,
    maxSteps: 100,
  });

  const [activeTab, setActiveTab] = useState<'live' | 'compare' | 'exporter' | 'guide'>('live');
  const [isTraining, setIsTraining] = useState<boolean>(false);
  const [trainingStatus, setTrainingStatus] = useState<TrainingStatus>({
    runId: '',
    status: 'Idle',
    episodesCompleted: 0,
    latestMetrics: null,
  });

  const [episodes, setEpisodes] = useState<EpisodeInfo[]>([]);
  const [logs, setLogs] = useState<string[]>([]);
  const [comparisonData, setComparisonData] = useState<ComparisonResult[]>([]);
  const [isComparisonLoading, setIsComparisonLoading] = useState<boolean>(false);

  const [toasts, setToasts] = useState<Toast[]>([]);

  const processedCountRef = useRef<number>(0);
  const maxRewardRef = useRef<number>(-Infinity);

  const showToast = (toast: Toast) => {
    setToasts((prev) => [...prev.slice(-3), toast]); // Limit visible toasts to 4 at once for screen space
  };

  const removeToast = (id: string | number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Monitor episodes array for newly completed runs and identify record rewards
  useEffect(() => {
    if (episodes.length === 0) {
      processedCountRef.current = 0;
      maxRewardRef.current = -Infinity;
      return;
    }

    const newlyCompleted = episodes.slice(processedCountRef.current);
    if (newlyCompleted.length > 0) {
      newlyCompleted.forEach((ep) => {
        if (ep.reward > maxRewardRef.current) {
          const previousRecord = maxRewardRef.current;
          maxRewardRef.current = ep.reward;

          if (previousRecord === -Infinity) {
            showToast({
              id: `baseline-${ep.episode}-${Date.now()}-${Math.random()}`,
              title: 'Baseline Record Established',
              message: `Episode ${ep.episode} reached a baseline reward of ${ep.reward.toFixed(2)}`,
              type: 'info',
              episode: ep.episode,
              reward: ep.reward,
            });
          } else {
            showToast({
              id: `record-${ep.episode}-${Date.now()}-${Math.random()}`,
              title: '🏆 New Reward Record Achieved!',
              message: `Episode ${ep.episode} reached a record reward of ${ep.reward.toFixed(2)} (Previous: ${previousRecord.toFixed(2)})`,
              type: 'success',
              episode: ep.episode,
              reward: ep.reward,
            });
          }
        }
      });
      processedCountRef.current = episodes.length;
    }
  }, [episodes]);

  // Load initial comparative simulations for standard configurations
  useEffect(() => {
    fetchComparisons();
  }, [config.bandwidth, config.delay, config.loss]);

  const fetchComparisons = async () => {
    setIsComparisonLoading(true);
    try {
      const response = await fetch('/api/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bandwidth: config.bandwidth,
          delay: config.delay,
          loss: config.loss,
        }),
      });
      if (response.ok) {
        const data = await response.json();
        setComparisonData(data);
      }
    } catch (err) {
      console.error('Error fetching dynamic benchmarks:', err);
    } finally {
      setIsComparisonLoading(false);
    }
  };

  const handleStartTraining = async () => {
    setIsTraining(true);
    setEpisodes([]);
    setLogs(['Contacting server sandbox orchestration layers...', 'Spawning Q-Learning agent threads...']);
    setTrainingStatus({
      runId: '',
      status: 'Queued',
      episodesCompleted: 0,
      latestMetrics: null,
    });

    try {
      const response = await fetch('/api/train', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bandwidth: config.bandwidth,
          delay: config.delay,
          loss: config.loss,
          episodes: config.episodes,
          maxSteps: config.maxSteps,
        }),
      });

      if (response.ok) {
        const { runId } = await response.json();
        setTrainingStatus((prev) => ({ ...prev, runId, status: 'Running' }));
        startPolling(runId);
      } else {
        setLogs((prev) => [...prev, 'Error: Server could not spawn simulation process constraints.']);
        setIsTraining(false);
      }
    } catch (err) {
      setLogs((prev) => [...prev, `Failure: Connection timeout (${err})`]);
      setIsTraining(false);
    }
  };

  const startPolling = (runId: string) => {
    const pollInterval = setInterval(async () => {
      try {
        const statusRes = await fetch(`/api/status/${runId}`);
        if (!statusRes.ok) return;
        const statusData = await statusRes.json();

        const metricsRes = await fetch(`/api/metrics/${runId}`);
        if (!metricsRes.ok) return;
        const metricsData = await metricsRes.json();

        // Map server response to frontend interface
        const formattedEpisodes: EpisodeInfo[] = metricsData.episodes.map((ep: any) => ({
          episode: ep.episode,
          reward: ep.reward,
          avgThroughput: ep.avgThroughput,
          avgRtt: ep.avgRtt,
          lossRate: ep.lossRate,
          cwnd: ep.cwnd,
          epsilon: ep.epsilon,
        }));

        setEpisodes(formattedEpisodes);
        setLogs(metricsData.logs);

        setTrainingStatus({
          runId,
          status: statusData.status,
          episodesCompleted: statusData.episodesCompleted,
          latestMetrics: formattedEpisodes[formattedEpisodes.length - 1] || null,
        });

        if (statusData.status === 'Completed' || statusData.status === 'Failed') {
          clearInterval(pollInterval);
          setIsTraining(false);
          // Refresh Reno vs CUBIC comparison graphs on completion
          fetchComparisons();
        }
      } catch (err) {
        console.error('Polling tick error:', err);
      }
    }, 400); // Poll metrics log every 400ms for highly responsive live graph updates
  };

  return (
    <div className="min-h-screen bg-[#0A0C10] text-[#E2E8F0] flex flex-col gap-6" id="app-root-container">
      {/* Sleek Header bar */}
      <header className="bg-[#0F1117] text-white py-4.5 px-6 md:px-8 border-b border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 text-blue-450 rounded-xl shadow-inner">
            <Network className="w-6 h-6 text-blue-450 animate-pulse" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight font-display flex items-center gap-2">
              <span>DeepTCP Control Console</span>
              <span className="ml-2 px-2 py-0.5 rounded border border-blue-500/30 text-[10px] text-blue-400 font-mono tracking-widest uppercase">Agent: Active</span>
            </h1>
            <p className="text-xs text-slate-400">
              High-Fidelity NS3 Neural Simulation & Training Interface • Senior Mentor Sandbox
            </p>
          </div>
        </div>

        {/* System parameters display */}
        <div className="flex items-center gap-4.5 text-xs font-mono bg-[#0A0C10] px-4 py-2 border border-white/10 rounded-xl divide-x divide-white/10 text-slate-400 select-none">
          <div className="flex items-center gap-1.5 pl-0">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-555" style={{ color: '#10B981' }} />
            <span>Target: NS3 v3.38</span>
          </div>
          <div className="flex items-center gap-1.5 pl-4">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse inline-block"></span>
            <span>Server: Active</span>
          </div>
        </div>
      </header>

      {/* Main Container Layout */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-6 lg:px-8 pb-12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (Inputs, Configurations and Live logs list) */}
        <section className="lg:col-span-4 flex flex-col gap-6 w-full">
          <NetworkConfig
            config={config}
            onChange={setConfig}
            onStartTraining={handleStartTraining}
            isTraining={isTraining}
          />
          <HistoryViewer logs={logs} status={trainingStatus.status} />
        </section>

        {/* Right Column (Live visualizers / Code blocks tab views) */}
        <section className="lg:col-span-8 flex flex-col gap-6 w-full">
          {/* Tab Navigation Menu */}
          <div className="flex items-center justify-between border-b border-white/10">
            <nav className="flex space-x-1" aria-label="Tabs">
              {(
                [
                  { id: 'live', label: 'Live Training', icon: Activity },
                  { id: 'compare', label: 'Performance Compare', icon: Brain },
                  { id: 'exporter', label: 'Export Codebase', icon: FileCode },
                  { id: 'guide', label: 'Theory Guide', icon: BookOpen },
                ] as const
              ).map((tab) => {
                const TabIcon = tab.icon;
                const isSelected = activeTab === tab.id;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-4 py-3 text-xs md:text-sm font-semibold border-b-2 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-blue-500 text-blue-400'
                        : 'border-transparent text-slate-400 hover:text-white hover:border-white/10'
                    }`}
                  >
                    <TabIcon className="w-4 h-4 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Dynamic Render Tab Containers */}
          <div className="min-h-96">
            {activeTab === 'live' && (
              <LiveCharts
                episodes={episodes}
                epsilon={
                  episodes.length > 0 ? episodes[episodes.length - 1].epsilon : 1.0
                }
                currentEpisode={trainingStatus.episodesCompleted}
                totalEpisodes={config.episodes}
              />
            )}

            {activeTab === 'compare' && (
              <ComparisonCharts data={comparisonData} isLoading={isComparisonLoading} />
            )}

            {activeTab === 'exporter' && <CodeExporter />}

            {activeTab === 'guide' && <MentorGuide />}
          </div>
        </section>
      </main>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  );
}
