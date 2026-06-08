#include "ns3/core-module.h"
#include "ns3/network-module.h"
#include "ns3/internet-module.h"
#include "ns3/point-to-point-module.h"
#include "ns3/applications-module.h"
#include "ns3/error-model.h"
#include <iostream>
#include <fstream>
#include <string>
#include <unistd.h>

using namespace ns3;

NS_LOG_COMPONENT_DEFINE ("TcpDqnSimulation");

// Global states tracking for reporting
uint32_t g_cwnd = 0;
uint32_t g_unackedBytes = 0;
uint32_t g_totalAckPackets = 0;
double g_throughputMbps = 0.0;
double g_rttSeconds = 0.0;
uint32_t g_packetsDropped = 0;
uint32_t g_packetsSent = 0;

// Callbacks for socket tracing
void
CwndTracer (uint32_t oldCwnd, uint32_t newCwnd)
{
  g_cwnd = newCwnd;
}

void
UnackedBytesTracer (uint32_t oldUnacked, uint32_t newUnacked)
{
  g_unackedBytes = newUnacked;
}

void
RxTracer (Ptr<const Packet> packet, const Address &address)
{
  g_totalAckPackets++;
}

void
TxTracer (Ptr<const Packet> packet)
{
  g_packetsSent++;
}

void
DropTracer (Ptr<const Packet> packet)
{
  g_packetsDropped++;
}

// Function to read the action written by Python agent
int
ReadActionFromBridge ()
{
  std::ifstream actionFile ("/tmp/ns3_action.txt");
  int action = 2; // Default to 'Maintain' (action 2)
  if (actionFile.is_open ())
    {
      actionFile >> action;
      actionFile.close ();
    }
  return action;
}

// Function to write modern state JSON to bridge
void
WriteStateToBridge (double relativeTime)
{
  std::ofstream stateFile ("/tmp/ns3_state.json");
  if (stateFile.is_open ())
    {
      double lossRate = g_packetsSent > 0 ? (double)g_packetsDropped / g_packetsSent : 0.0;
      stateFile << "{\n"
                << "  \"relative_time\": " << relativeTime << ",\n"
                << "  \"cwnd\": " << g_cwnd << ",\n"
                << "  \"unacked_bytes\": " << g_unackedBytes << ",\n"
                << "  \"ack_packets_received\": " << g_totalAckPackets << ",\n"
                << "  \"throughput_mbps\": " << g_throughputMbps << ",\n"
                << "  \"rtt_seconds\": " << g_rttSeconds << ",\n"
                << "  \"packet_loss_rate\": " << lossRate << "\n"
                << "}";
      stateFile.close ();
    }
}

// Socket hooker to trace connections
void
TraceSocket (Ptr<Socket> socket)
{
  socket->TraceConnectWithoutContext ("CongestionWindow", MakeCallback (&CwndTracer));
  // Note: For specific TCP implementations, tracing unacked depends on Socket configuration
}

int
main (int argc, char *argv[])
{
  double bandwidthMbps = 10.0;
  double delayMs = 50.0;
  double errorRate = 0.001; // 0.1% loss
  double simDurationSec = 30.0;
  double controlIntervalMs = 100.0;

  CommandLine cmd (__FILE__);
  cmd.AddValue ("bandwidth", "Link bandwidth in Mbps", bandwidthMbps);
  cmd.AddValue ("delay", "Link propagation delay in milliseconds", delayMs);
  cmd.AddValue ("loss", "Packet error rate (fraction)", errorRate);
  cmd.AddValue ("duration", "Simulation duration in seconds", simDurationSec);
  cmd.Parse (argc, argv);

  Time::SetResolution (Time::NS);

  NodeContainer nodes;
  nodes.Create (2);

  PointToPointHelper pointToPoint;
  pointToPoint.SetDeviceAttribute ("DataRate", StringValue (std::to_string (bandwidthMbps) + "Mbps"));
  pointToPoint.SetChannelAttribute ("Delay", StringValue (std::to_string (delayMs) + "ms"));

  NetDeviceContainer devices;
  devices = pointToPoint.Install (nodes);

  // Apply error model for packet loss
  Ptr<RateErrorModel> em = CreateObject<RateErrorModel> ();
  em->SetAttribute ("ErrorRate", DoubleValue (errorRate));
  em->SetAttribute ("ErrorUnit", StringValue ("ERROR_UNIT_PACKET"));
  devices.Get (1)->SetAttribute ("ReceiveErrorModel", PointerValue (em));

  InternetStackHelper stack;
  stack.Install (nodes);

  Ipv4AddressHelper address;
  address.SetBase ("10.1.1.0", "255.255.255.0");

  Ipv4InterfaceContainer interfaces = address.Assign (devices);

  // Install BulkSend application
  uint16_t port = 9;
  BulkSendHelper source ("ns3::TcpSocketFactory",
                         InetSocketAddress (interfaces.GetAddress (1), port));
  source.SetAttribute ("MaxBytes", UintegerValue (0)); // Unlimited
  ApplicationContainer sourceApp = source.Install (nodes.Get (0));
  sourceApp.Start (Seconds (0.0));
  sourceApp.Stop (Seconds (simDurationSec));

  // Install PacketSink receiver
  PacketSinkHelper sink ("ns3::TcpSocketFactory",
                         InetSocketAddress (Ipv4Address::GetAny (), port));
  ApplicationContainer sinkApp = sink.Install (nodes.Get (1));
  sinkApp.Start (Seconds (0.0));
  sinkApp.Stop (Seconds (simDurationSec));

  // Tracing drop behavior
  devices.Get (0)->TraceConnectWithoutContext ("MacTxDrop", MakeCallback (&DropTracer));
  devices.Get (1)->TraceConnectWithoutContext ("PhyRxDrop", MakeCallback (&DropTracer));

  // Run stepping control loop
  double currentTime = 0.0;
  uint32_t mss = 1460;
  uint32_t maxCwnd = 65535;

  while (currentTime < simDurationSec)
    {
      // 1. Calculate metrics for the last interval
      double relativeTime = currentTime / simDurationSec;
      g_throughputMbps = (g_totalAckPackets * mss * 8.0) / (controlIntervalMs * 1000.0);
      g_rttSeconds = delayMs * 2.0 / 1000.0 + (g_unackedBytes / (bandwidthMbps * 125000.0)); // simple queue estimate

      // Write state and trigger action read
      WriteStateToBridge (relativeTime);
      
      // Wait for python action (polling block or quick delay)
      // For simple file bridge synchronization:
      usleep (5000); // 5ms sleep to prevent CPU spin while Python process reacts
      int action = ReadActionFromBridge ();

      // 2. Adjust Congestion Window based on Action Input
      // Action mapping:
      // 0: Increase by 1 MSS
      // 1: Decrease by half (multiplicative decrease)
      // 2: Maintain
      // 3: Exponential increase (double cwnd)
      // 4: Linear growth (+0.5 MSS)
      // 5: Congestion recovery (multiply by 0.7)
      uint32_t nextCwnd = g_cwnd;
      switch (action)
        {
        case 0:
          nextCwnd += mss;
          break;
        case 1:
          nextCwnd = std::max (mss, g_cwnd / 2);
          break;
        case 2:
          // Keep same
          break;
        case 3:
          nextCwnd = std::min (maxCwnd, g_cwnd * 2);
          break;
        case 4:
          nextCwnd += (mss / 2);
          break;
        case 5:
          nextCwnd = std::max (mss, (uint32_t)(g_cwnd * 0.7));
          break;
        }
      g_cwnd = std::min (maxCwnd, std::max (mss, nextCwnd));

      // Reset total metrics that are interval-specific
      g_totalAckPackets = 0;
      g_packetsSent = 0;
      g_packetsDropped = 0;

      // Increment clock simulation
      currentTime += (controlIntervalMs / 1000.0);
      Simulator::Stop (Seconds (currentTime));
      Simulator::Run ();
    }

  Simulator::Destroy ();
  return 0;
}
