import os
import sqlite3
import numpy as np
import matplotlib.pyplot as plt
from dqn_agent import DQNAgent
from gym_env import TCPCongestionEnv

def run_classic_tcp(algorithm="Reno", bandwidth=10.0, delay=50.0, loss=0.001, max_steps=100):
    """
    Simulates standard classic TCP Congestion algorithms (Reno, CUBIC)
    using classic closed-loop congestion window controls.
    """
    # Reno uses: additive increase (+1 mss/RTT) and multiplicative decrease (halve) on drop.
    # CUBIC uses a cubic root formula relative to time elapsed since last drop event.
    mss = 1460.0
    cwnd = mss * 10
    ssthresh = 65535.0
    rtt_sec = delay * 2.0 / 1000.0
    
    throughputs = []
    rtts = []
    losses = []
    cwnd_history = []
    
    time_since_last_drop = 0.0
    w_max = ssthresh
    
    for step in range(1, max_steps + 1):
        rel_time = float(step) / max_steps
        
        # Determine congestion triggers
        # Random Loss + Queue exceeding drop rate
        is_packet_lost = np.random.rand() < loss
        if cwnd > (bandwidth * 1000000.0 * rtt_sec / 8.0):
            # link capacity exceeded -> increase queuing delay and loss
            is_packet_lost = is_packet_lost or (np.random.rand() < 0.2)
            queue_delay = (cwnd - (bandwidth * 1000000.0 * rtt_sec / 8.0)) / (bandwidth * 125000.0)
            step_rtt = rtt_sec + queue_delay
        else:
            step_rtt = rtt_sec
            
        if is_packet_lost:
            losses.append(1.0)
            if algorithm == "Reno":
                ssthresh = max(mss * 2, cwnd / 2)
                cwnd = ssthresh
            else: # CUBIC
                w_max = cwnd
                cwnd = max(mss * 2, cwnd * 0.7)
                time_since_last_drop = 0.0
        else:
            losses.append(0.0)
            if algorithm == "Reno":
                if cwnd < ssthresh:
                    cwnd = min(65535.0, cwnd + mss) # Slow start
                else:
                    cwnd = min(65535.0, cwnd + (mss * mss / cwnd)) # Congestion Avoidance
            else: # CUBIC approximation
                time_since_last_drop += 0.1
                # W(t) = C * (t - K)^3 + W_max
                C = 0.4
                K = (w_max * 0.3 / C) ** (1.0/3.0) if w_max > 0 else 1.0
                cube_cwnd = C * ((time_since_last_drop - K) ** 3) + w_max
                cwnd = min(65535.0, max(mss * 2, cube_cwnd))
                
        # Derive performance stats
        step_throughput = min(bandwidth, (cwnd / mss) * 0.4)
        throughputs.append(step_throughput)
        rtts.append(step_rtt)
        cwnd_history.append(cwnd)
        
    avg_throughput = np.mean(throughputs)
    rtt_95 = np.percentile(rtts, 95)
    loss_rate = np.mean(losses)
    utilization = (avg_throughput / bandwidth) * 100.0
    
    return {
        "avg_throughput": float(avg_throughput),
        "rtt_95": float(rtt_95),
        "packet_loss_rate": float(loss_rate),
        "bandwidth_utilization": float(utilization),
        "cwnd_history": [float(c) for c in cwnd_history]
    }

def evaluate_and_compare(bandwidth=10.0, delay=50.0, loss=0.001, steps=100):
    print(f"\n==========================================================")
    print(f"Evaluating DQN vs Reno vs CUBIC")
    print(f"==========================================================")
    
    # Evaluate DQN Agent (No exploration)
    env = TCPCongestionEnv(bandwidth=bandwidth, delay=delay, loss=loss, max_steps=steps)
    agent = DQNAgent(state_dim=env.state_dim, action_dim=env.action_dim)
    
    # Try loading trained weights if available
    checkpoint_file = "./checkpoints/dqn_model_best.pt"
    if os.path.exists(checkpoint_file):
        try:
            agent.load(checkpoint_file)
            print("Loaded trained DQN checkpoint weights from disk successfully.")
        except Exception as e:
            print(f"Could not load DQN model from best checkpoint ({e}). Using random policy fallback.")
    else:
        print("No active DQN model checkpoints found. Using random initialized policy.")
        
    state = env.reset()
    dqn_throughputs = []
    dqn_rtts = []
    dqn_losses = []
    dqn_cwnd = []
    
    for _ in range(steps):
        # Epsilon = 0 means greedy exploitation evaluations
        action = agent.select_action(state, evaluate=True)
        next_state, throughput, rtt, done, info = env.step(action)
        state = next_state
        
        dqn_throughputs.append(throughput)
        dqn_rtts.append(rtt)
        dqn_losses.append(state[6])
        dqn_cwnd.append(state[1])
        if done:
            break
            
    env.close()
    
    dqn_res = {
        "avg_throughput": float(np.mean(dqn_throughputs)),
        "rtt_95": float(np.percentile(dqn_rtts, 95)),
        "packet_loss_rate": float(np.mean(dqn_losses)),
        "bandwidth_utilization": float((np.mean(dqn_throughputs) / bandwidth) * 100.0),
        "cwnd_history": [float(c) for c in dqn_cwnd]
    }
    
    # Evaluate classic TCP Congestion Control
    reno_res = run_classic_tcp("Reno", bandwidth, delay, loss, steps)
    cubic_res = run_classic_tcp("CUBIC", bandwidth, delay, loss, steps)
    
    # Print clean results table
    print(f"{'Protocol':<15} | {'Throughput':<15} | {'95% RTT':<12} | {'Loss Rate':<10} | {'Utilization':<12}")
    print("-" * 75)
    print(f"{'DQN (Proposed)':<15} | {dqn_res['avg_throughput']:8.2f} Mbps | {dqn_res['rtt_95']:8.4f}s | {dqn_res['packet_loss_rate']*100:6.2f}% | {dqn_res['bandwidth_utilization']:8.2f}%")
    print(f"{'TCP Reno':<15} | {reno_res['avg_throughput']:8.2f} Mbps | {reno_res['rtt_95']:8.4f}s | {reno_res['packet_loss_rate']*100:6.2f}% | {reno_res['bandwidth_utilization']:8.2f}%")
    print(f"{'TCP CUBIC':<15} | {cubic_res['avg_throughput']:8.2f} Mbps | {cubic_res['rtt_95']:8.4f}s | {cubic_res['packet_loss_rate']*100:6.2f}% | {cubic_res['bandwidth_utilization']:8.2f}%")
    
    # Plot Evaluation cwnd history curves
    plot_evaluation_comparisons(dqn_res, reno_res, cubic_res)
    
    # Save to local SQLite comparison tables directly
    db_path = "./results/simulations.db"
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS comparison_results (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            algorithm TEXT,
            scenario TEXT,
            avg_throughput REAL,
            avg_rtt REAL,
            packet_loss_rate REAL,
            bandwidth_utilization REAL
        )
    """)
    
    scenario_str = f"Bw_{bandwidth}_Dly_{delay}_Loss_{loss}"
    for alg, res in [("DQN", dqn_res), ("Reno", reno_res), ("CUBIC", cubic_res)]:
        cursor.execute("""
            INSERT INTO comparison_results (algorithm, scenario, avg_throughput, avg_rtt, packet_loss_rate, bandwidth_utilization)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (alg, scenario_str, res["avg_throughput"], res["rtt_95"], res["packet_loss_rate"], res["bandwidth_utilization"]))
    conn.commit()
    conn.close()
    
    print("\nEvaluations complete. Benchmarks committed to database and comparison graphs exported to ./results/comparison_curves.png")
    
    return {
        "DQN": dqn_res,
        "Reno": reno_res,
        "CUBIC": cubic_res
    }

def plot_evaluation_comparisons(dqn, reno, cubic):
    plt.figure(figsize=(10, 5))
    plt.plot(dqn["cwnd_history"], label="Proposed DQN Agent", color="navy", linewidth=2)
    plt.plot(reno["cwnd_history"], label="TCP Reno (Classic)", color="orange", linewidth=1.5, linestyle="--")
    plt.plot(cubic["cwnd_history"], label="TCP CUBIC (Classic)", color="darkgreen", linewidth=1.5, linestyle="-.")
    plt.title("TCP Congestion Windows (cwnd) Dynamic Profiles Comparison")
    plt.xlabel("Control Interval Steps")
    plt.ylabel("Window Size (bytes)")
    plt.grid(True, linestyle=":")
    plt.legend()
    plt.tight_layout()
    plt.savefig("./results/cwnd_comparison.png", dpi=150)
    plt.close()

if __name__ == "__main__":
    evaluate_and_compare(bandwidth=10.0, delay=50.0, loss=0.001)
