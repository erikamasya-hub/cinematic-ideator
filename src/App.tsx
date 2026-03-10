import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { AuthGuard } from "@/components/AuthGuard";
import Dashboard from "./pages/Dashboard";
import PromptBuilder from "./pages/PromptBuilder";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";
import Characters from "./pages/Characters";
import CharacterCreate from "./pages/CharacterCreate";
import CharacterDetail from "./pages/CharacterDetail";
import Templates from "./pages/Templates";
import TemplateDetail from "./pages/TemplateDetail";
import TemplateForm from "./pages/TemplateForm";
import DropdownManager from "./pages/DropdownManager";
import SettingsPage from "./pages/Settings";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
      retry: 1,
      refetchOnMount: false,
      refetchOnWindowFocus: false,
    },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            element={
              <AuthGuard>
                <AppLayout />
              </AuthGuard>
            }
          >
            <Route path="/" element={<Dashboard />} />
            <Route path="/prompt-builder" element={<PromptBuilder />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:id" element={<ProjectDetail />} />
            <Route path="/characters" element={<Characters />} />
            <Route path="/characters/new" element={<CharacterCreate />} />
            <Route path="/characters/:id" element={<CharacterDetail />} />
            <Route path="/characters/:id/edit" element={<CharacterCreate />} />
            <Route path="/templates" element={<Templates />} />
            <Route path="/templates/new" element={<TemplateForm />} />
            <Route path="/templates/:id" element={<TemplateDetail />} />
            <Route path="/templates/:id/edit" element={<TemplateForm />} />
            <Route path="/dropdowns" element={<DropdownManager />} />
            <Route path="/ai-providers" element={<Navigate to="/settings" replace />} />
            <Route path="/api-keys" element={<Navigate to="/settings" replace />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;