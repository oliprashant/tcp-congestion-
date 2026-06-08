import os
import csv
import numpy as np
import matplotlib.pyplot as plt
from dqn_agent import DQNAgent
from gym_env import TCPCongestionEnv

def run_training(bandwidth=10.0, delay=50.0, loss=0.001, episodes=100, max_steps=100):
    print(f"==========================================================")
    print(f"Starting DQN TCP Congestion Control Training")
    print(f"Bandwidth: {bandwidth} Mbps | Delay: {delay} ms | Loss: {loss}%")
    print(f"Episodes: {episodes} | Steps per episode: {max_steps}")
    print(f"==========================================================")
    
    # Create clean directories for outputs
    os.makedirs("./checkpoints", exist_ok=True)
    os.makedirs("./results", exist_ok=True)
    
    env = TCPCongestionEnv(bandwidth=bandwidth, delay=delay, loss=loss, max_steps=max_steps)
    agent = DQNAgent(state_dim=env.state_dim, action_dim=env.action_dim)
    
    # Logger
    csv_file = "./results/training_metrics.csv"
    with open(csv_file, mode='w', newline='') as f:
        writer = csv.writer(f)
        writer.writerow(["Episode", "Total_Reward", "Avg_Throughput", "Avg_RTT", "Packet_Loss", "Final_Cwnd", "Loss_History"])
        
    history_rewards = []
    history_loss = []
    best_avg_reward = -float('inf')
    
    total_steps = 0
    target_update_interval = 1000 # target updates every 1000 steps
    
    for ep in range(1, episodes + 1):
        state = env.reset()
        episode_reward = 0
        episode_throughputs = []
        episode_rtts = []
        episode_losses = []
        episode_errors = []
        
        for step in range(max_steps):
            action = agent.select_action(state)
            next_state, throughput, rtt, done, info = env.step(action)
            
            # Compute dynamic reward using running normalization
            reward = agent.normalize_reward(throughput, rtt, alpha=0.5)
            
            # Save step history
            agent.store_transition(state, action, reward, next_state, done)
            episode_errors.append(agent.replay(batch_size=64))
            
            state = next_state
            episode_reward += reward
            episode_throughputs.append(throughput)
            episode_rtts.append(rtt)
            episode_losses.append(next_state[6])
            
            total_steps += 1
            if total_steps % target_update_interval == 0:
                agent.update_target_network()
                
            if done:
                break
                
        agent.update_epsilon()
        
        # Calculate metric summaries
        avg_throughput = np.mean(episode_throughputs)
        avg_rtt = np.mean(episode_rtts)
        avg_loss = np.mean(episode_losses)
        avg_training_loss = np.mean([l for l in episode_errors if l > 0]) if any(l > 0 for l in episode_errors) else 0.0
        final_cwnd = state[1]
        
        history_rewards.append(episode_reward)
        history_loss.append(avg_training_loss)
        
        print(f"Ep {ep:3d}/{episodes:3d} | Reward: {episode_reward:7.2f} | Avg Tput: {avg_throughput:5.2f} Mbps | RTT: {avg_rtt:5.3f}s | Loss: {avg_loss*100:4.2f}% | Epsilon: {agent.epsilon:4.2f}")
        
        # Save metrics to CSV
        with open(csv_file, mode='a', newline='') as f:
            writer = csv.writer(f)
            writer.writerow([ep, episode_reward, avg_throughput, avg_rtt, avg_loss, final_cwnd, avg_training_loss])
            
        # Periodic model checkpoints
        if ep % 10 == 0 or episode_reward > best_avg_reward:
            suffix = "best" if episode_reward > best_avg_reward else f"ep_{ep}"
            checkpoint_path = f"./checkpoints/dqn_model_{suffix}.pt"
            agent.save(checkpoint_path)
            if episode_reward > best_avg_reward:
                best_avg_reward = episode_reward
                
    # Close active env processes
    env.close()
    
    # Save training trajectory charts
    plot_training_results(history_rewards, history_loss)
    print(f"==========================================================")
    print(f"Training completed successfully. Models saved to ./checkpoints")
    print(f"Metrics plot generated at ./results/training_curves.png")
    print(f"==========================================================")

def plot_training_results(rewards, losses):
    fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(10, 8))
    
    ax1.plot(rewards, color='navy', label='Episode Reward')
    # Running average reward
    if len(rewards) >= 10:
        running_avg = np.convolve(rewards, np.ones(10)/10, mode='valid')
        ax1.plot(range(9, len(rewards)), running_avg, color='orange', linestyle='--', label='10-Ep Simple Moving Avg')
    ax1.set_title('DQN Convergence Curves')
    ax1.set_ylabel('Cumulative Reward')
    ax1.grid(True, linestyle=':')
    ax1.legend()
    
    ax2.plot(losses, color='darkred', label='MSE Training Loss')
    ax2.set_xlabel('Episodes')
    ax2.set_ylabel('TD Loss')
    ax2.grid(True, linestyle=':')
    ax2.legend()
    
    plt.tight_layout()
    plt.savefig("./results/training_curves.png", dpi=150)
    plt.close()

if __name__ == "__main__":
    # Standard training hyperparameters
    run_training(bandwidth=10.0, delay=50.0, loss=0.001, episodes=50, max_steps=100)
