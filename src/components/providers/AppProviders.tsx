import { ReactNode } from "react";
import { ThemeProvider } from "@/context/ThemeContext";
import { NotesProvider } from "@/context/NotesContext";
import { GitProvider } from "@/context/GitContext";
import { TooltipProvider, Toaster } from "@/components/ui";


/**
 * AppProviders combines all global context providers into a single wrapper.
 * This keeps the main App structure clean and manageable.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <Toaster />
      <TooltipProvider>
        <NotesProvider>
          <GitProvider>{children}</GitProvider>
        </NotesProvider>
      </TooltipProvider>
    </ThemeProvider>
  );
}
