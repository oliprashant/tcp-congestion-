import torch
import torch.nn as nn
import torch.optim as optim
import random
import numpy as np
from collections import deque

class QNetwork(nn.Module):
    """Deep Q-Network with 2 hidden layers of 128 neurons each."""
    def __init__(self, state_dim, action_dim):
        super(QNetwork, self).__init__()
        self.fc1 = nn.Linear(state_dim, 128)
        self.fc2 = nn.Linear(128, 128)
        self.out = nn.Linear(128, action_dim)
        
    def forward(self, x):
        x = torch.relu(self.fc1(x))
        x = torch.relu(self.fc2(x))
        return self.out(x)

class DQNAgent:
    def __init__(self, state_dim=7, action_dim=6, lr=0.001, gamma=0.99, 
                 epsilon_start=1.0, epsilon_min=0.01, epsilon_decay=0.995):
        self.state_dim = state_dim
        self.action_dim = action_dim
        self.gamma = gamma
        self.epsilon = epsilon_start
        self.epsilon_min = epsilon_min
        self.epsilon_decay = epsilon_decay
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        
        # Policy & Target Networks
        self.policy_net = QNetwork(state_dim, action_dim).to(self.device)
        self.target_net = QNetwork(state_dim, action_dim).to(self.device)
        self.target_net.load_state_dict(self.policy_net.state_dict())
        self.target_net.eval()
        
        self.optimizer = optim.Adam(self.policy_net.parameters(), lr=lr)
        self.memory = deque(maxlen=100000)
        self.loss_fn = nn.MSELoss()
        
        # Running statistics for normalizing throughput and RTT dynamically
        self.throughput_history = []
        self.rtt_history = []
        
    def select_action(self, state, evaluate=False):
        """Select action using Epsilon-Greedy policy."""
        if not evaluate and random.random() < self.epsilon:
            return random.randint(0, self.action_dim - 1)
        
        state_t = torch.FloatTensor(state).unsqueeze(0).to(self.device)
        with torch.no_grad():
            q_values = self.policy_net(state_t)
            return torch.argmax(q_values).item()
            
    def store_transition(self, state, action, reward, next_state, done):
        """Append replay buffer."""
        self.memory.append((state, action, reward, next_state, done))
        
    def update_epsilon(self):
        """Decay exploration rate."""
        self.epsilon = max(self.epsilon_min, self.epsilon * self.epsilon_decay)
        
    def normalize_reward(self, throughput, rtt, alpha=0.5):
        """
        Calculates normalized reward: r = alpha * throughput_norm - (1 - alpha) * rtt_norm.
        Uses expanding running mean/std normalization dynamically over samples.
        """
        self.throughput_history.append(throughput)
        self.rtt_history.append(rtt)
        
        # Keep histories bounded for memory efficiency
        if len(self.throughput_history) > 10000:
            self.throughput_history.pop(0)
            self.rtt_history.pop(0)
            
        t_mean = np.mean(self.throughput_history)
        t_std = np.std(self.throughput_history) + 1e-5
        r_mean = np.mean(self.rtt_history)
        r_std = np.std(self.rtt_history) + 1e-5
        
        t_norm = (throughput - t_mean) / t_std
        r_norm = (rtt - r_mean) / r_std
        
        # Re-scale to [0,1] or simple bounded ranges using sigmoid representation
        t_score = 1.0 / (1.0 + np.exp(-t_norm))
        r_score = 1.0 / (1.0 + np.exp(-r_norm))
        
        reward = alpha * t_score - (1.0 - alpha) * r_score
        return float(reward)

    def replay(self, batch_size=64):
        """Train Policy Network using a sampled batch from replay experiences."""
        if len(self.memory) < batch_size:
            return 0.0
            
        batch = random.sample(self.memory, batch_size)
        states, actions, rewards, next_states, dones = zip(*batch)
        
        states_t = torch.FloatTensor(np.array(states)).to(self.device)
        actions_t = torch.LongTensor(actions).unsqueeze(1).to(self.device)
        rewards_t = torch.FloatTensor(rewards).unsqueeze(1).to(self.device)
        next_states_t = torch.FloatTensor(np.array(next_states)).to(self.device)
        dones_t = torch.FloatTensor(dones).unsqueeze(1).to(self.device)
        
        # Current Q value estimates
        current_q = self.policy_net(states_t).gather(1, actions_t)
        
        # Double / Target DQN next step Q values
        with torch.no_grad():
            next_q = self.target_net(next_states_t).max(1)[0].unsqueeze(1)
            target_q = rewards_t + (1 - dones_t) * self.gamma * next_q
            
        loss = self.loss_fn(current_q, target_q)
        
        self.optimizer.zero_grad()
        loss.backward()
        # Gradient clipping for network stability
        nn.utils.clip_grad_norm_(self.policy_net.parameters(), max_norm=1.0)
        self.optimizer.step()
        
        return loss.item()
        
    def update_target_network(self):
        """Hard update to synchronize target networks."""
        self.target_net.load_state_dict(self.policy_net.state_dict())

    def save(self, filepath):
        """Save network checkpoint weights."""
        torch.save({
            'policy_state_dict': self.policy_net.state_dict(),
            'target_state_dict': self.target_net.state_dict(),
            'optimizer_state_dict': self.optimizer.state_dict(),
            'epsilon': self.epsilon,
            'throughput_history': self.throughput_history,
            'rtt_history': self.rtt_history
        }, filepath)

    def load(self, filepath):
        """Load network checkpoint weights."""
        checkpoint = torch.load(filepath, map_location=self.device)
        self.policy_net.load_state_dict(checkpoint['policy_state_dict'])
        self.target_net.load_state_dict(checkpoint['target_state_dict'])
        self.optimizer.load_state_dict(checkpoint['optimizer_state_dict'])
        self.epsilon = checkpoint['epsilon']
        self.throughput_history = checkpoint.get('throughput_history', [])
        self.rtt_history = checkpoint.get('rtt_history', [])
