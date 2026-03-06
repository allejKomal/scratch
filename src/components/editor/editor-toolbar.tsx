"use client";

import { useEffect, useState } from "react";
import {
  PanelLeft,
  RefreshCw,
  Loader2,
  CircleCheck,
  Pin,
  Search,
  FileCode,
  FileText,
  Share,
  Copy,
  Download,
  FolderPlus,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/shadcn-ui/tooltip";
import { Button } from "@/components/shadcn-ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/shadcn-ui/dropdown-menu";
import { cn } from "../../lib/utils";
import { mod, shift, isMac } from "../../lib/platform";

function formatDateTime(timestamp: number): string {
  const date = new Date(timestamp * 1000);
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

interface EditorToolbarProps {
  onToggleSidebar?: () => void;
  sidebarVisible?: boolean;
  focusMode?: boolean;
  currentNote: {
    id: string;
    title: string;
    modified: number;
  } | null;
  hasExternalChanges: boolean;
  reloadCurrentNote: () => void;
  isSaving: boolean;
  isPinned: boolean;
  onPin: () => void;
  onOpenSearch: () => void;
  onToggleSourceMode: () => void;
  sourceMode: boolean;
  onCopyMarkdown: () => void;
  onCopyPlainText: () => void;
  onCopyHtml: () => void;
  onDownloadPdf: () => void;
  onDownloadMarkdown: () => void;
  onSaveToFolder?: () => void;
  saveToFolderDisabled?: boolean;
}

export function EditorToolbar({
  onToggleSidebar,
  sidebarVisible,
  focusMode,
  currentNote,
  hasExternalChanges,
  reloadCurrentNote,
  isSaving,
  isPinned,
  onPin,
  onOpenSearch,
  onToggleSourceMode,
  sourceMode,
  onCopyMarkdown,
  onCopyPlainText,
  onCopyHtml,
  onDownloadPdf,
  onDownloadMarkdown,
  onSaveToFolder,
  saveToFolderDisabled,
}: EditorToolbarProps) {
  const [copyMenuOpen, setCopyMenuOpen] = useState(false);

  // Keyboard shortcut for Cmd+Shift+C to open copy menu
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === "c") {
        e.preventDefault();
        setCopyMenuOpen(true);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  if (!currentNote) return null;

  return (
    <div
      className={cn(
        "h-11 shrink-0 flex items-center justify-between px-3",
        !sidebarVisible && "pl-22",
        focusMode && "pl-22",
      )}
      data-tauri-drag-region
    >
      <div
        className={cn(
          "flex items-center gap-1 min-w-0 transition-opacity duration-1000 delay-500",
          focusMode ? "opacity-0 pointer-events-none" : "opacity-100",
        )}
      >
        {onToggleSidebar && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={onToggleSidebar}
              >
                <PanelLeft className="w-4 h-4 stroke-[1.5]" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={10}>
              <p className="text-xs">
                {sidebarVisible
                  ? `Hide sidebar (${mod}${isMac ? "" : "+"}\\)`
                  : `Show sidebar (${mod}${isMac ? "" : "+"}\\)`}
              </p>
            </TooltipContent>
          </Tooltip>
        )}
        <span className="text-xs text-muted-foreground truncate tabular-nums">
          {formatDateTime(currentNote.modified)}
        </span>
      </div>

      <div
        className={cn(
          "flex items-center gap-px shrink-0 transition-opacity duration-1000 delay-500",
          focusMode ? "opacity-0 pointer-events-none" : "opacity-100",
        )}
      >
        {hasExternalChanges ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 flex items-center gap-1 text-xs text-muted-foreground hover:bg-muted font-medium"
                onClick={reloadCurrentNote}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={10}>
              <p className="text-xs">{`External changes detected (${mod}${isMac ? "" : "+"}R to refresh)`}</p>
            </TooltipContent>
          </Tooltip>
        ) : isSaving ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="h-7 w-7 flex items-center justify-center">
                <Loader2 className="w-4 h-4 text-muted-foreground/40 animate-spin" />
              </div>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={10}>
              <p className="text-xs">Saving...</p>
            </TooltipContent>
          </Tooltip>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="h-7 w-7 flex items-center justify-center">
                <CircleCheck className="w-4 h-4 text-muted-foreground/40" />
              </div>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={10}>
              <p className="text-xs">All changes saved</p>
            </TooltipContent>
          </Tooltip>
        )}

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={onPin}
            >
              <Pin
                className={cn(
                  "w-4 h-4",
                  isPinned && "fill-current text-primary",
                )}
              />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={10}>
            <p className="text-xs">{isPinned ? "Unpin note" : "Pin note"}</p>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={onOpenSearch}
            >
              <Search className="w-4 h-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={10}>
            <p className="text-xs">{`Find in note (${mod}${isMac ? "" : "+"}F)`}</p>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={onToggleSourceMode}
            >
              {sourceMode ? (
                <FileText className="w-4 h-4" />
              ) : (
                <FileCode className="w-4 h-4" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={10}>
            <p className="text-xs">
              {sourceMode
                ? `View Formatted (${mod}${isMac ? "" : "+"}${shift}${isMac ? "" : "+"}M)`
                : `View Markdown Source (${mod}${isMac ? "" : "+"}${shift}${isMac ? "" : "+"}M)`}
            </p>
          </TooltipContent>
        </Tooltip>

        <DropdownMenu open={copyMenuOpen} onOpenChange={setCopyMenuOpen}>
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <Share className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={10}>
              <p className="text-xs">{`Export (${mod}${isMac ? "" : "+"}${shift}${isMac ? "" : "+"}C)`}</p>
            </TooltipContent>
          </Tooltip>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={onCopyMarkdown}>
              <Copy className="mr-2 h-4 w-4" />
              <span>Copy Markdown</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onCopyPlainText}>
              <Copy className="mr-2 h-4 w-4" />
              <span>Copy Plain Text</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onCopyHtml}>
              <Copy className="mr-2 h-4 w-4" />
              <span>Copy HTML</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onDownloadPdf}>
              <Download className="mr-2 h-4 w-4" />
              <span>Print as PDF</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onDownloadMarkdown}>
              <Download className="mr-2 h-4 w-4" />
              <span>Export Markdown</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {onSaveToFolder && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={onSaveToFolder}
                disabled={saveToFolderDisabled}
              >
                {saveToFolderDisabled ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FolderPlus className="w-4 h-4" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={10}>
              <p className="text-xs">Save in Folder</p>
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </div>
  );
}
