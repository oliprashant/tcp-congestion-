# TCP Congestion Control via Deep Q-Network (DQN)

A research and learning project that replaces traditional TCP congestion control algorithms (Reno, CUBIC) with a Deep Q-Network agent trained inside an NS-3 network simulation, with a Flask backend and a React dashboard for live monitoring.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Learning Roadmap](#learning-roadmap)
  - [Phase 1 — TCP & Congestion Control](#phase-1--tcp--congestion-control)
  - [Phase 2 — Reinforcement Learning & DQN](#phase-2--reinforcement-learning--dqn)
  - [Phase 3 — NS-3 Network Simulator](#phase-3--ns-3-network-simulator)
  - [Phase 4 — Backend (Flask + MySQL + SSE)](#phase-4--backend-flask--mysql--sse)
  - [Phase 5 — Frontend (React + Recharts)](#phase-5--frontend-react--recharts)
  - [Phase 6 — Code Deep-Dive: Follow the Data](#phase-6--code-deep-dive-follow-the-data)
  - [Phase 7 — Run the Whole System](#phase-7--run-the-whole-system)
  - [Phase 8 — Make a Small Change (Mastery Check)](#phase-8--make-a-small-change-mastery-check)
- [Project Structure](#project-structure)
- [Quick Start](#quick-start)

---

## Project Overview

This project teaches and demonstrates how a reinforcement learning agent can learn to control TCP's congestion window (`cwnd`) in a simulated network environment — and how that compares to classical algorithms like Reno and CUBIC.

**Stack at a glance:**

| Layer | Technology |
|---|---|
| Network simulation | NS-3 (C++) |
| RL agent | PyTorch (DQN) |
| Backend API | Flask + MySQL + SSE |
| Frontend dashboard | React + Recharts |
| IPC bridge | File/socket between NS-3 and Python |

---

## Learning Roadmap

Work through the phases in order. Each builds directly on the last.

---

### Phase 1 — TCP & Congestion Control

**Estimated time:** ~2 days

**Objective:** Understand what TCP congestion control does, and how the traditional algorithms Reno and CUBIC behave.

**Key concepts:**

- TCP connections, ACKs, and the congestion window (`cwnd`)
- Packet loss as a congestion signal
- **Reno:** AIMD — Additive Increase, Multiplicative Decrease
- **CUBIC:** high-speed algorithm using a cubic function for window growth

**Suggested resources:**

- Search: *"TCP congestion control explained"* — short YouTube video
- Search: *"Reno vs CUBIC congestion control"* — any clear blog post or article

**Self-check:** In one sentence — why do we need to dynamically change the congestion window?

---

### Phase 2 — Reinforcement Learning & DQN

**Estimated time:** ~5 days

**Objective:** Grasp the core RL loop and understand how a Deep Q-Network learns to make decisions.

**Key concepts:**

- **Agent, Environment, State, Action, Reward** — the five pillars of RL
- **Q-learning** — a lookup table storing estimates of future reward
- **Deep Q-Network (DQN)** — a neural network that replaces the Q-table
- **Experience replay** — storing past transitions to break temporal correlation
- **Double DQN** — two networks (online + target) to stabilise training
- **Welford running average** — normalising rewards on the fly without storing all values

**Suggested resources:**

- Search: *"Reinforcement learning explained simply"* (e.g. "Schooling a robot")
- Search: *"DQN intuition – playing Atari"* (DeepMind or simplified versions)
- Search: *"Experience replay and target network – why?"* (short article)

**Project files to glance at (don't dive deep yet):**

- `python/dqn_agent.py` — contains `ReplayBuffer` and `DQNAgent` class
- `python/tcp_env.py` — the Gym-style environment

**Optional hands-on:** Run a tiny OpenAI Gym example (e.g. CartPole) to see `env.step(action)` working before you read the project's own environment.

---

### Phase 3 — NS-3 Network Simulator

**Estimated time:** ~2 days

**Objective:** Understand what NS-3 does and how this project uses it as a virtual lab.

**Key concepts:**

- Simulating networks with nodes, links, and configurable error models
- The `scratch/` directory — where user-written simulations live
- IPC bridge — how the C++ simulation talks to the Python agent (file or socket based)

**Suggested resources:**

- Search: *"NS-3 tutorial for beginners"* — first 20–30 minutes is enough
- Read (comments only): `ns3/scratch/tcp-dqn-sim.cc`

**Self-check:** Why don't we just train the agent directly on the real internet?

---

### Phase 4 — Backend (Flask + MySQL + SSE)

**Estimated time:** ~3 days

**Objective:** Learn how the project serves data and stores training results.

**Key concepts:**

- **Flask** — Python micro-framework: routes, `request`, `response`
- **REST API** — endpoints such as `/start_training` and `/history`
- **SSE (Server-Sent Events)** — one-way streaming of live data to the browser
- **MySQL** — basic CRUD: tables, `INSERT`, `SELECT`

**Suggested resources:**

- Search: *"Flask REST API tutorial"* — first 30 minutes
- Search: *"Server-Sent Events explained"* — any brief conceptual article
- Search: *"MySQL basics – create database, table, insert data"* — 10 min read

**Project files to read:**

- `backend/app.py` — scan all `@app.route` definitions
- `backend/schema.sql` — the table structure

---

### Phase 5 — Frontend (React + Recharts)

**Estimated time:** ~3 days

**Objective:** Understand how the dashboard is built and how it connects to the backend.

**Key concepts:**

- **React** — components, props, state, hooks (`useState`, `useEffect`)
- **Axios** — making HTTP requests to the API
- **EventSource** — receiving SSE streams in JavaScript
- **Recharts** — rendering line and bar charts from data arrays

**Suggested resources:**

- Search: *"React crash course"* — build any small app
- Search: *"How to use EventSource in React"* — short example
- Search: *"Recharts line chart example"*

**Project files to browse:**

- `frontend/src/App.js` — tab navigation structure
- `frontend/src/components/LiveMonitor.js` — SSE connection + live charts
- `frontend/src/services/api.js` — all backend call definitions

---

### Phase 6 — Code Deep-Dive: Follow the Data

**Estimated time:** ~1 week

**Objective:** Read every line of the core Python code in the exact order of execution.

**Execution flow:**

```
1. backend/app.py
   └─ User clicks "Start" → triggers train.py

2. python/train.py
   └─ Creates environment + agent, runs training episodes

3. python/tcp_env.py
   └─ step() calls NS-3 (or stub), returns next state + reward

4. python/dqn_agent.py
   └─ act()  →  remember()  →  replay()

5. python/evaluate.py
   └─ Tests trained model vs Reno/CUBIC, writes results to DB

6. backend/app.py (routes)
   └─ Serves evaluation results and history to frontend

7. frontend/src/components/
   └─ Displays everything, sends user actions back
```

**Suggested note:** Create a "Code Flow Diagram" in Notion (or wherever you keep notes) with arrows connecting each file to the next.

---

### Phase 7 — Run the Whole System

**Estimated time:** ~1–2 days

1. Run `setup.sh` to install all dependencies (requires Ubuntu 22.04)
2. Build NS-3 if not already built
3. Launch backend and frontend together with `run_all.sh`
4. Open the dashboard in your browser
5. Start a short training session and watch the live charts update
6. Compare DQN vs Reno vs CUBIC in the evaluation bar charts

---

### Phase 8 — Make a Small Change (Mastery Check)

The moment you can change the code and explain *why the result changed*, you truly own the project.

**Suggested experiments:**

- **Reward function** — edit `tcp_env.py` to penalise packet loss more heavily; observe how the agent's behaviour shifts
- **New metric** — add queue delay to the live monitor dashboard
- **Network architecture** — add another hidden layer to the DQN in `dqn_agent.py` and compare convergence speed
- **Pause button** — add a `/pause_training` Flask route and wire it to a new button in the frontend

---

## Project Structure

```
.
├── ns3/
│   └── scratch/
│       └── tcp-dqn-sim.cc       # NS-3 simulation (C++)
├── python/
│   ├── tcp_env.py               # Gym-style RL environment
│   ├── dqn_agent.py             # ReplayBuffer + DQNAgent
│   ├── train.py                 # Training loop
│   └── evaluate.py              # Benchmark vs Reno/CUBIC
├── backend/
│   ├── app.py                   # Flask API + SSE routes
│   └── schema.sql               # MySQL table definitions
├── frontend/
│   └── src/
│       ├── App.js               # Tab navigation
│       ├── components/
│       │   └── LiveMonitor.js   # SSE + live charts
│       └── services/
│           └── api.js           # All backend calls
├── setup.sh                     # Dependency installer (Ubuntu 22.04)
└── run_all.sh                   # Launch backend + frontend
```

---

## Quick Start

```bash
# 1. Install dependencies
bash setup.sh

# 2. Launch the full system
bash run_all.sh

# 3. Open the dashboard
# → http://localhost:3000
```

> **Requirements:** Ubuntu 22.04, Python 3.10+, Node.js 18+, MySQL 8+, NS-3 (built from source)



# TCP Congestion Control with Deep Q-Learning: Senior Mentor Guide

Welcome! This repository provides a complete, working implementation of a Reinforcement Learning (RL) based Congestion Control engine modeled to replace standard reactive TCP algorithms (like TCP Reno and CUBIC) with a Deep Q-Network (DQN) agent.

---

## 1. Directory Structure

```text
/
├── ns3/
│   └── tcp-dqn-sim.cc      <- NS-3 C++ point-to-point network architecture simulation
├── python/
│   ├── dqn_agent.py        <- Double target DQN Network in PyTorch (state dim 7, action dim 6)
│   ├── gym_env.py          <- OpenAI Gym Environment Wrapper around NS-3 executable
│   ├── train.py            <- Complete training agent simulation loop (episodes = 500)
│   ├── evaluate.py         <- Greedy validation suite comparing DQN vs Reno vs CUBIC
│   ├── app.py              <- Flask REST endpoint serving model predictions and logging
│   └── schema.sql          <- MySQL/PostgreSQL schema tracking simulations tables
├── src/
│   ├── App.tsx             <- React dashboard workspace rendering live charts
│   ├── index.css           <- Tailwind and typographic pairings
│   ├── types.ts            <- Shared TS interfaces
│   └── components/         <- Reusable visual components (Charts, Consoles, Exporter)
├── server.ts               <- Live high-fidelity TypeScript mockup and Express Vite router
└── package.json            <- Run scripts and dependencies mapping
```

---

## 2. Environment Setup & Native Local Run

To copy, build, and run the native NS-3 + PyTorch simulation system in your local machine (e.g. Ubuntu 22.04 LTS), execute the following stages:

### Step A: Install Ubuntu Prerequisites
```bash
sudo apt update && sudo apt upgrade -y
# Install C++ development system
sudo apt install -y g++ cmake python3 python3-pip python3-dev sqlite3

# Install Node.js & Node Package Manager
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs
```

### Step B: Build NS-3 (version 3.38)
1. Download and extract NS-3-38:
   ```bash
   wget https://www.nsnam.org/release/ns-allinone-3.38.tar.bz2
   tar xfj ns-allinone-3.38.tar.bz2
   cd ns-allinone-3.38/ns-3.38
   ```
2. Place our custom simulator script `tcp-dqn-sim.cc` inside `scratch/` folder:
   ```bash
   cp /path/to/ns3/tcp-dqn-sim.cc ./scratch/
   ```
3. Compile NS-3 and configure compiler targets:
   ```bash
   ./ns3 configure --build-profile=optimized --enable-examples --enable-tests
   ./ns3 build
   ```
4. Test running simulated executable:
   ```bash
   ./ns3 run scratch/tcp-dqn-sim
   ```

### Step C: Set Up Python RL Agent Environment
1. Use virtual environments to manage external packages safely:
   ```bash
   cd /path/to/python_directory
   python3 -m venv venv
   source venv/bin/activate
   ```
2. Install Python dependencies:
   ```bash
   pip install torch torchvision torchaudio numpy matplotlib flask flask-socketio requests
   ```
3. Boot up DQN simulation training:
   ```bash
   python train.py
   ```
   *Logs will print episode performance metrics while saving training curves plots to `./results/training_curves.png`.*

4. Evaluate trained model vs standard algorithms:
   ```bash
   python evaluate.py
   ```
   *Plots congestion window comparisons directly inside `./results/cwnd_comparison.png`.*

### Step D: Boot Up Flask API Server & Database logging
1. Initialize local schema logs:
   ```bash
   sqlite3 ./results/simulations.db < schema.sql
   ```
2. Run micro-service backend:
   ```bash
   python app.py
   ```

---

## 3. Web UI Sandbox Dashboard

This directory is pre-configured with a full-stack Node.js / Vite / React UI. It simulates high-fidelity TCP congestion flows and interactive DQN parameters directly in the browser, meaning **you can train and compare DQN vs Reno vs CUBIC without compiling standard C++ NS-3 first!**

### Run the Web Dashboard:
```bash
# 1. Install workspace dependencies
npm install

# 2. Boot up full-stack express dev engine on localhost:3000
npm run dev
```

---

## 4. Mentor Notes: How DQN Outperforms Reno & CUBIC

Why does traditional TCP fall short, and how does Q-learning solve it?

### A. The Classic TCP Sawtooth Problem
Classic algorithms (Reno, CUBIC) are **reactive loss-based control laws**. They increase window sizes assuming a link is clear until a packet drop drops the link, halving the window size. This creates the typical **sawtooth oscillation**. This means **packet loss is structural and required** for Reno/CUBIC to search for the bottleneck threshold. On BDP (High Bandwidth-Delay Product, e.g. Satellite links) and wireless networks with noisy loss, Reno collapses cwnd incorrectly, cutting throughput by up to 80%.

### B. Proactive Q-Learning Knees
The DQN agent treats CWND size as a continuously searchable state-value representation. By receiving real-time RTT queue growth statistics *before* packet level drops happen, DQN detects when queues are starting to delay, and adjusts actions:
- Slower increase (`+0.5 MSS`) when entering the buffer threshold
- Fast recovery (`x0.7`) instead of devastating halving (`x0.5`) on minor interference drops
- Maintaining optimal window size, keeping throughput utilization near 95% while keeping latency flat.

---

## 5. Troubleshooting Q&A

1. **NS-3 build fails with compiler error?**
   - *Fix:* Ensure GCC / G++ packages are upgraded fully. NS-3 3.38 requires C++17 compatibility.
2. **File bridge timeout or process lock?**
   - *Fix:* Check `/tmp/ns3_action.txt` permissions. If using standard ZMQ instead of file-based, install `pyzmq` on Python and integrate `cppzmq` on C++ to leverage high-speed sockets instead of file system I/O.
3. **Loss curve oscillates severely during training?**
   - *Fix:* Adjust alpha parameters inside `evaluate.py` or reward function calculations. Standard `alpha=0.5` is balanced; increase alpha (e.g. `0.7`) if your link bandwidth is prioritized, or decrease it (e.g. `0.3`) if RTT queue delay is a critical bottleneck.
