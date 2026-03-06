import { useCallback, memo } from "react";
import { toast } from "sonner";
import { useGit } from "../../context/GitContext";
import { Button } from "@/components/shadcn-ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/shadcn-ui/tooltip";
import {
  GitBranch,
  GitCommit,
  RefreshCw,
  Loader2,
  Settings,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { mod, isMac } from "../../lib/platform";

interface FooterProps {
  onOpenSettings?: () => void;
}

export const Footer = memo(function Footer({ onOpenSettings }: FooterProps) {
  const {
    status,
    isLoading,
    isSyncing,
    isCommitting,
    gitAvailable,
    sync,
    initRepo,
    commit,
    lastError,
    clearError,
  } = useGit();

  const handleCommit = useCallback(async () => {
    if (isCommitting) return;
    try {
      const success = await commit("Quick commit from Scratch");
      if (success) {
        toast.success("Changes committed");
      } else {
        toast.error("Failed to commit");
      }
    } catch {
      toast.error("Failed to commit");
    }
  }, [commit, isCommitting]);

  const handleSync = useCallback(async () => {
    if (isSyncing) return;
    const result = await sync();
    if (result.ok) {
      toast.success(result.message);
    } else {
      toast.error(result.error);
    }
  }, [sync, isSyncing]);

  const handleEnableGit = useCallback(async () => {
    const success = await initRepo();
    if (success) {
      toast.success("Git repository initialized");
    } else {
      toast.error("Failed to initialize Git");
    }
  }, [initRepo]);

  // Git status section
  const renderGitStatus = () => {
    if (!gitAvailable) {
      return null;
    }

    // Not a git repo - show init option
    if (status && !status.isRepo) {
      return (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              onClick={handleEnableGit}
              variant="ghost"
              className="text-xs h-auto p-0 hover:bg-transparent"
            >
              Enable Git
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">Initialize Git repository</TooltipContent>
        </Tooltip>
      );
    }

    // Show spinner only when loading and no error to display
    if (isLoading && !lastError) {
      return <Loader2 className="w-3 h-3 text-muted-foreground animate-spin" />;
    }

    const hasChanges = status ? status.changedCount > 0 : false;

    return (
      <div className="flex items-center gap-1.5">
        {/* Branch icon with name on hover */}
        {status?.currentBranch ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="text-muted-foreground flex items-center">
                <GitBranch className="w-4.5 h-4.5 stroke-[1.5]" />
              </span>
            </TooltipTrigger>
            <TooltipContent side="top">
              {"Branch: " + status.currentBranch}
            </TooltipContent>
          </Tooltip>
        ) : status ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="text-muted-foreground flex items-center">
                <GitBranch className="w-4.5 h-4.5 stroke-[1.5] opacity-50" />
              </span>
            </TooltipTrigger>
            <TooltipContent side="top">
              No branch (set up git in settings)
            </TooltipContent>
          </Tooltip>
        ) : null}

        {/* Changes indicator */}
        {hasChanges && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="text-xs text-muted-foreground/70">
                Files changed
              </span>
            </TooltipTrigger>
            <TooltipContent side="top">
              You have uncommitted changes
            </TooltipContent>
          </Tooltip>
        )}

        {/* Error indicator */}
        {lastError && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={clearError}
                variant="link"
                className="text-xs h-auto p-0 text-orange-500 hover:text-orange-600 hover:no-underline"
              >
                An error occurred
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">{lastError}</TooltipContent>
          </Tooltip>
        )}
      </div>
    );
  };

  // Determine what buttons to show
  const hasChanges = (status?.changedCount ?? 0) > 0;
  const showCommitButton = gitAvailable && status?.isRepo && hasChanges;
  const behindCount = Math.max(status?.behindCount ?? 0, 0);
  const aheadCount = Math.max(status?.aheadCount ?? 0, 0);
  const syncCount = behindCount + aheadCount;
  const showSyncButton = status?.hasRemote && status?.hasUpstream;

  const syncTooltip = isSyncing
    ? "Syncing..."
    : behindCount > 0 && aheadCount > 0
      ? `${behindCount} to pull, ${aheadCount} to push`
      : behindCount > 0
        ? `${behindCount} commit${behindCount === 1 ? "" : "s"} to pull`
        : aheadCount > 0
          ? `${aheadCount} commit${aheadCount === 1 ? "" : "s"} to push`
          : "Synced with remote";

  return (
    <div className="shrink-0 border-t border-border">
      {/* Footer bar with git status and action buttons */}
      <div className="pl-4 pr-3 pt-2 pb-2.5 flex items-center justify-between">
        {renderGitStatus()}
        <div className="flex items-center gap-px">
          {/* Sync button — pulls then pushes, always visible when upstream is configured */}
          {showSyncButton && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  onClick={handleSync}
                  disabled={isSyncing}
                  aria-label="Sync"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                >
                  {isSyncing ? (
                    <Loader2 className="w-4.5 h-4.5 stroke-[1.5] animate-spin" />
                  ) : (
                    <span className="relative flex items-center">
                      <RefreshCw
                        className={cn(
                          "w-4.5 h-4.5 stroke-[1.5]",
                          syncCount === 0 && "opacity-50",
                        )}
                      />
                      {syncCount > 0 && (
                        <span className="absolute -top-1.25 -right-1.25 min-w-3.5 h-3.5 flex items-center justify-center rounded-full bg-accent text-white text-[9px] font-bold leading-none px-0.5">
                          {syncCount}
                        </span>
                      )}
                    </span>
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">{syncTooltip}</TooltipContent>
            </Tooltip>
          )}
          {showCommitButton && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  onClick={handleCommit}
                  disabled={isCommitting}
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                >
                  {isCommitting ? (
                    <Loader2 className="w-4.5 h-4.5 stroke-[1.5] animate-spin" />
                  ) : (
                    <GitCommit className="w-4.5 h-4.5 stroke-[1.5]" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">Quick commit</TooltipContent>
            </Tooltip>
          )}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={onOpenSettings}
                variant="ghost"
                size="icon"
                className="h-8 w-8"
              >
                <Settings className="w-4.5 h-4.5 stroke-[1.5]" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">
              {`Settings (${mod}${isMac ? "" : "+"}, to toggle)`}
            </TooltipContent>
          </Tooltip>
        </div>
      </div>
    </div>
  );
});
