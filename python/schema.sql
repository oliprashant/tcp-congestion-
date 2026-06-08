-- =====================================================================
-- Database Schema for TCP DQN Congestion Control Simulator Logs
-- Compatible with MySQL and PostgreSQL
-- =====================================================================

-- 1. Create Simulations metadata Table
CREATE TABLE IF NOT EXISTS simulations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    bandwidth REAL NOT NULL, -- in Mbps
    delay REAL NOT NULL,     -- in ms
    loss_rate REAL NOT NULL,  -- in fraction (e.g. 0.001)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Create Episodes details log table
CREATE TABLE IF NOT EXISTS episodes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    simulation_id INT NOT NULL,
    episode_num INT NOT NULL,
    total_reward REAL NOT NULL,
    avg_throughput REAL NOT NULL, -- in Mbps
    avg_rtt REAL NOT NULL,       -- in seconds
    packet_loss_rate REAL NOT NULL,
    final_cwnd INT NOT NULL,      -- in bytes
    duration_seconds REAL NOT NULL,
    FOREIGN KEY (simulation_id) REFERENCES simulations(id) ON DELETE CASCADE
);

-- 3. Create Model Checkpoints tracker Table
CREATE TABLE IF NOT EXISTS model_checkpoints (
    id INT AUTO_INCREMENT PRIMARY KEY,
    episode_num INT NOT NULL,
    file_path VARCHAR(512) NOT NULL,
    validation_reward REAL NOT NULL,
    saved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Create Comparison results Table
CREATE TABLE IF NOT EXISTS comparison_results (
    id INT AUTO_INCREMENT PRIMARY KEY,
    algorithm VARCHAR(50) NOT NULL, -- 'DQN', 'Reno', 'CUBIC'
    scenario VARCHAR(100) NOT NULL, -- e.g. 'Bw_10_Dly_50_Loss_0.001'
    avg_throughput REAL NOT NULL,
    avg_rtt REAL NOT NULL,
    packet_loss_rate REAL NOT NULL,
    bandwidth_utilization REAL NOT NULL,
    logged_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================================
-- Sample Troubleshooting and Progress Analytical Queries
-- =====================================================================

-- Query A: Retrieve learning speed (moving throughput convergence speed)
-- SELECT 
--     simulation_id,
--     episode_num,
--     total_reward,
--     avg_throughput,
--     avg_rtt,
--     packet_loss_rate
-- FROM episodes
-- WHERE simulation_id = 1
-- ORDER BY episode_num ASC;

-- Query B: Find best model checkpoints across episodes
-- SELECT * FROM model_checkpoints
-- ORDER BY validation_reward DESC
-- LIMIT 5;

-- Query C: Calculate average percentage performance improvement of DQN vs TCP Reno
-- SELECT 
--     dqn.scenario,
--     dqn.avg_throughput AS dqn_tput,
--     reno.avg_throughput AS reno_tput,
--     ((dqn.avg_throughput - reno.avg_throughput) / reno.avg_throughput) * 100.0 AS throughput_gain_pct
-- FROM comparison_results dqn
-- JOIN comparison_results reno 
--     ON dqn.scenario = reno.scenario 
--     AND reno.algorithm = 'Reno'
-- WHERE dqn.algorithm = 'DQN'
-- ORDER BY throughput_gain_pct DESC;
