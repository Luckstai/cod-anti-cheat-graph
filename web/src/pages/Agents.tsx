import { useMemo, useState } from "react";
import { agentChatHistory, agentCronJobs, agentProfiles, agentRuns } from "@/data/mockData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { CalendarClock, PauseCircle, PlayCircle, Send, Settings2, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

type ChatMessage = {
  id: string;
  agentId: string;
  sender: "agent" | "user";
  content: string;
  timestamp: string;
};

const statusBadgeVariant: Record<string, "secondary" | "default" | "destructive" | "outline"> = {
  idle: "secondary",
  running: "default",
  scheduled: "outline",
  error: "destructive",
};

const Agents = () => {
  const [selectedAgents, setSelectedAgents] = useState<string[]>(agentProfiles.map((agent) => agent.id));
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState<ChatMessage[]>(agentChatHistory);
  const [cronFilter, setCronFilter] = useState("");

  const filteredCronJobs = useMemo(() => {
    if (!cronFilter) return agentCronJobs;
    return agentCronJobs.filter((job) =>
      job.agentId.toLowerCase().includes(cronFilter.toLowerCase()) ||
      job.cadence.toLowerCase().includes(cronFilter.toLowerCase()),
    );
  }, [cronFilter]);

  const handleToggleAgent = (agentId: string) => {
    setSelectedAgents((prev) => (prev.includes(agentId) ? prev.filter((id) => id !== agentId) : [...prev, agentId]));
  };

  const handleRunAgent = (agentId: string) => {
    const agent = agentProfiles.find((profile) => profile.id === agentId);
    toast.success("Agent triggered", { description: `${agent?.name ?? "Agent"} started with priority high.` });
  };

  const handleCronAction = (jobId: string, action: "pause" | "resume") => {
    toast.info(`Cron ${action}`, { description: `Cron job ${jobId} marked to ${action}` });
  };

  const handleSendMessage = () => {
    if (!message.trim() || selectedAgents.length === 0) {
      toast.error("Select agents and enter a prompt first");
      return;
    }

    const timestamp = new Date().toISOString().slice(0, 16).replace("T", " ");
    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      agentId: "user",
      sender: "user",
      content: message.trim(),
      timestamp,
    };

    const agentReplies: ChatMessage[] = selectedAgents.map((agentId) => {
      const agent = agentProfiles.find((profile) => profile.id === agentId);
      return {
        id: `msg-${agentId}-${Date.now()}`,
        agentId,
        sender: "agent",
        content: `${agent?.name ?? "Agent"} acknowledged the request and will respond with findings shortly.`,
        timestamp,
      };
    });

    setChat((prev) => [...prev, userMessage, ...agentReplies]);
    setMessage("");
  };

  const selectedAgentNames = selectedAgents
    .map((id) => agentProfiles.find((agent) => agent.id === id)?.name ?? id)
    .join(", ");

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-foreground">Agents Control Center</h1>
        <p className="text-muted-foreground">
          Trigger heuristic/GDS/Ricochet agents, monitor schedules, and collaborate through the multi-agent console.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {agentProfiles.map((agent) => (
          <Card key={agent.id} className="relative overflow-hidden border-border/60 bg-muted/20">
            <CardHeader className="space-y-1">
              <div className="flex items-center gap-2">
                <CardTitle>{agent.name}</CardTitle>
                <Badge variant={statusBadgeVariant[agent.status] ?? "secondary"} className="capitalize">
                  {agent.status}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">{agent.description}</p>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Engine</span>
                <span className="font-medium capitalize">{agent.type.replace("-", " ")}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Coverage</span>
                <span className="font-medium">{agent.coverage}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Last run</span>
                <span className="font-medium">{agent.lastRun}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Next run</span>
                <span className="font-medium">{agent.nextRun}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Avg duration</span>
                <span className="font-medium">{agent.avgDuration}</span>
              </div>
              <div className="flex gap-2 pt-2">
                <Button size="sm" className="gap-2" onClick={() => handleRunAgent(agent.id)}>
                  <PlayCircle className="h-4 w-4" />
                  Run now
                </Button>
                <Button size="sm" variant="outline" className="gap-2">
                  <Settings2 className="h-4 w-4" />
                  Configure cron
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Execution history</CardTitle>
              <p className="text-sm text-muted-foreground">Recent runs across all agents</p>
            </div>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button size="sm" variant="ghost" className="gap-2 text-muted-foreground hover:text-foreground">
                    <Zap className="h-4 w-4" />
                    Export
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Export history as CSV</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[260px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Agent</TableHead>
                    <TableHead>Started at</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Findings</TableHead>
                    <TableHead>Mode</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {agentRuns.map((run) => (
                    <TableRow key={run.id}>
                      <TableCell className="font-medium">{run.agentName}</TableCell>
                      <TableCell>{run.startedAt}</TableCell>
                      <TableCell>{run.duration}</TableCell>
                      <TableCell>{run.findings}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {run.mode}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="space-y-1">
            <CardTitle>Schedules</CardTitle>
            <p className="text-sm text-muted-foreground">Manage cron jobs per agent</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              placeholder="Filter by agent or cadence"
              value={cronFilter}
              onChange={(event) => setCronFilter(event.target.value)}
              className="bg-background/80"
            />
            <ScrollArea className="h-[220px]">
              <div className="space-y-3">
                {filteredCronJobs.map((job) => {
                  const agent = agentProfiles.find((profile) => profile.id === job.agentId);
                  return (
                    <div key={job.id} className="rounded-lg border border-border/60 p-3 text-sm">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold">{agent?.name ?? job.agentId}</p>
                          <p className="text-xs text-muted-foreground">{job.cadence} · {job.timezone}</p>
                        </div>
                        <Badge variant={job.status === "active" ? "secondary" : "outline"} className="capitalize">
                          {job.status}
                        </Badge>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                        <span>Window: {job.window}</span>
                        <div className="flex gap-2">
                          {job.status === "active" ? (
                            <Button
                              size="xs"
                              variant="ghost"
                              className="gap-1 text-foreground"
                              onClick={() => handleCronAction(job.id, "pause")}
                            >
                              <PauseCircle className="h-3.5 w-3.5" />
                              Pause
                            </Button>
                          ) : (
                            <Button
                              size="xs"
                              variant="ghost"
                              className="gap-1 text-foreground"
                              onClick={() => handleCronAction(job.id, "resume")}
                            >
                              <PlayCircle className="h-3.5 w-3.5" />
                              Resume
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {!filteredCronJobs.length && (
                  <p className="text-center text-sm text-muted-foreground">No schedules found.</p>
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
        <Card>
          <CardHeader>
            <CardTitle>Agent selection</CardTitle>
            <p className="text-sm text-muted-foreground">Choose which agents should respond in the chat.</p>
          </CardHeader>
          <CardContent className="space-y-3">
            {agentProfiles.map((agent) => (
              <label
                key={agent.id}
                className="flex cursor-pointer items-center justify-between rounded-lg border border-border/60 px-3 py-2 text-sm"
              >
                <div>
                  <p className="font-medium">{agent.name}</p>
                  <p className="text-xs text-muted-foreground">{agent.type.toUpperCase()}</p>
                </div>
                <Checkbox
                  checked={selectedAgents.includes(agent.id)}
                  onCheckedChange={() => handleToggleAgent(agent.id)}
                />
              </label>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Multi-agent console</CardTitle>
              <p className="text-sm text-muted-foreground">
                {selectedAgentNames ? `Selected: ${selectedAgentNames}` : "Select at least one agent to begin."}
              </p>
            </div>
            <Badge variant="outline" className="gap-1 text-xs">
              <CalendarClock className="h-3 w-3" />
              {chat.length} messages
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <ScrollArea className="h-[260px] rounded-md border border-border/60 p-3">
              <div className="space-y-3">
                {chat.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      "rounded-lg border border-border/40 p-3 text-sm",
                      message.sender === "user"
                        ? "bg-primary/10 text-primary-foreground"
                        : "bg-muted/40 text-foreground",
                    )}
                  >
                    <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                      <span className="capitalize">
                        {message.sender === "user"
                          ? "You"
                          : agentProfiles.find((agent) => agent.id === message.agentId)?.name ?? message.agentId}
                      </span>
                      <span>{message.timestamp}</span>
                    </div>
                    <p className="text-sm">{message.content}</p>
                  </div>
                ))}
              </div>
            </ScrollArea>

            <div className="flex flex-col gap-2">
              <Textarea
                placeholder="Ask anything about suspects, bans, or graph insights..."
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                className="min-h-[90px]"
              />
              <div className="flex justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                  Responses will be attributed to each selected agent.
                </p>
                <Button size="sm" className="gap-2" onClick={handleSendMessage}>
                  <Send className="h-4 w-4" />
                  Send
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Agents;
