// =============================================================================
// PREDICT0 TWIN v3 — Agent Log Table
// Phase 2: Dashboard
// =============================================================================
// Real-time audit trail of all 7 agents' actions.
// =============================================================================

"use client";

interface AgentLogEntry {
  id: string;
  agentName: string;
  action: string;
  details: string;
  createdAt: string;
}

interface AgentLogTableProps {
  logs: AgentLogEntry[];
}

const AGENT_COLORS: Record<string, string> = {
  ArbitrageAgent: "text-blue-400",
  MomentumAgent: "text-green-400",
  CopyWhaleAgent: "text-purple-400",
  NewMarketAgent: "text-cyan-400",
  ResearchAgent: "text-yellow-400",
  LongshotEventAgent: "text-orange-400",
  ExecutionAgent: "text-red-400",
  Orchestrator: "text-predict-accent",
};

export default function AgentLogTable({ logs }: AgentLogTableProps) {
  return (
    <div className="glass-card overflow-hidden">
      <div className="px-6 py-4 border-b border-predict-border">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <span className="text-yellow-400">🤖</span>
          Agent Activity Log
        </h2>
      </div>

      <div className="max-h-[400px] overflow-y-auto">
        {logs.length === 0 ? (
          <div className="px-6 py-8 text-center text-slate-500 text-sm">
            No agent activity yet. Waiting for Simulation Turbine cron...
          </div>
        ) : (
          <div className="divide-y divide-predict-border/50">
            {logs.map((log) => (
              <div key={log.id} className="px-6 py-3 table-row-hover flex items-start gap-4">
                <span className="text-xs text-slate-500 font-mono min-w-[70px] mt-0.5">
                  {new Date(log.createdAt).toLocaleTimeString()}
                </span>
                <span className={`text-xs font-bold min-w-[140px] ${AGENT_COLORS[log.agentName] ?? "text-slate-400"}`}>
                  {log.agentName}
                </span>
                <span className="text-xs text-slate-300 font-medium min-w-[100px]">
                  {log.action}
                </span>
                <span className="text-xs text-slate-500 flex-1 truncate">
                  {log.details}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
