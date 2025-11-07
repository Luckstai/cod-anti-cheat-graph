import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppLayout from "./components/Layout/AppLayout";
import Dashboard from "./pages/Dashboard";
import HistoricalConfig from "./pages/HistoricalConfig";
import RealtimeSimulation from "./pages/RealtimeSimulation";
import QueryLibrary from "./pages/QueryLibrary";
import EntityMonitor from "./pages/EntityMonitor";
import LogsMetrics from "./pages/LogsMetrics";
import NotFound from "./pages/NotFound";
import Modeling from "./pages/Modeling";
import Agents from "./pages/Agents";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AppLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="config" element={<HistoricalConfig />} />
            <Route path="modeling" element={<Modeling />} />
            <Route path="simulation" element={<RealtimeSimulation />} />
            <Route path="queries" element={<QueryLibrary />} />
            <Route path="entities" element={<EntityMonitor />} />
            <Route path="logs" element={<LogsMetrics />} />
            <Route path="agents" element={<Agents />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
