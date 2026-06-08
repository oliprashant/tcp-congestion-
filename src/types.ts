export interface SimulationConfig {
  bandwidth: number; // in Mbps
  delay: number; // in ms
  loss: number; // in fraction (e.g. 0.001)
  episodes: number; // number of episodes to train
  maxSteps: number; // max control intervals per episode
}

export interface EpisodeInfo {
  episode: number;
  reward: number;
  avgThroughput: number; // in Mbps
  avgRtt: number; // in seconds
  lossRate: number; // fraction of packets dropped
  cwnd: number; // final window size (bytes)
  epsilon: number; // state exploration rate
}

export interface ComparisonResult {
  algorithm: string; // 'DQN (Proposed)', 'TCP Reno', 'TCP CUBIC'
  scenario: string;
  avg_throughput: number; // Mbps
  avg_rtt: number; // seconds
  packet_loss_rate: number; // fraction
  bandwidth_utilization: number; // percentage
}

export interface TrainingStatus {
  runId: string;
  status: 'Queued' | 'Running' | 'Completed' | 'Failed' | 'Idle';
  episodesCompleted: number;
  latestMetrics: EpisodeInfo | null;
}

export interface RealtimeDataPoint {
  episode: number;
  DQN_Reward: number;
  DQN_Throughput: number;
  DQN_RTT: number;
  DQN_Loss: number;
}

export interface Toast {
  id: string | number;
  title: string;
  message: string;
  type: 'success' | 'info' | 'warning';
  episode?: number;
  reward?: number;
}
