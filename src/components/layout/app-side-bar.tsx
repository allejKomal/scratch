"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useNotes } from "../../context/NotesContext";
import { NoteList } from "../notes/NoteList";
import { FolderList } from "../notes/folder-list";
import { Footer } from "./Footer";
import { Plus, X, Folder, List, FolderPlus } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInput,
  SidebarGroup,
  SidebarGroupContent,
} from "@/components/shadcn-ui/sidebar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/shadcn-ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/shadcn-ui/tooltip";
import { Button } from "@/components/shadcn-ui/button";
import { mod, isMac } from "../../lib/platform";
import { cn } from "../../lib/utils";

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  onOpenSettings?: () => void;
}

export function AppSidebar({ onOpenSettings, ...props }: AppSidebarProps) {
  const {
    createNote,
    createFolder,
    notes,
    search,
    searchQuery,
    clearSearch,
    toggleAllFolders,
  } = useNotes();
  const [view, setView] = useState<"notes" | "folders">("notes");
  const [searchOpen, setSearchOpen] = useState(false);
  const [inputValue, setInputValue] = useState(searchQuery);
  const [newFolderDialogOpen, setNewFolderDialogOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const debounceRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Sync input with search query
  useEffect(() => {
    setInputValue(searchQuery);
  }, [searchQuery]);

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      setInputValue(value);

      // Debounce search
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }

      debounceRef.current = window.setTimeout(() => {
        search(value);
      }, 220);
    },
    [search],
  );

  const toggleSearch = useCallback(() => {
    setSearchOpen((prev) => !prev);
  }, []);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    setInputValue("");
    clearSearch();
  }, [clearSearch]);

  // Auto-focus search input when opened
  useEffect(() => {
    if (searchOpen) {
      // Small delay to ensure the input is rendered
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    }
  }, [searchOpen]);

  // Global shortcut hook: open and focus sidebar search
  useEffect(() => {
    const handleOpenSidebarSearch = () => {
      setSearchOpen(true);
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    };

    window.addEventListener("open-sidebar-search", handleOpenSidebarSearch);
    return () =>
      window.removeEventListener(
        "open-sidebar-search",
        handleOpenSidebarSearch,
      );
  }, []);

  const handleCreateFolder = useCallback(async () => {
    if (newFolderName.trim()) {
      try {
        await createFolder(newFolderName.trim());
        setNewFolderName("");
        setNewFolderDialogOpen(false);
      } catch (error) {
        console.error("Failed to create folder:", error);
      }
    }
  }, [newFolderName, createFolder]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Mod+F to open search
      if (e.key === "f" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }

      // Mod+N to create note or folder (depending on view)
      if (e.key === "n" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (view === "folders") {
          setNewFolderDialogOpen(true);
        } else {
          createNote();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [view, createNote]);

  const handleSearchKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (inputValue) {
          // First escape: clear search
          setInputValue("");
          clearSearch();
        } else {
          // Second escape: close search
          closeSearch();
        }
      }
    },
    [inputValue, clearSearch, closeSearch],
  );

  const handleClearSearch = useCallback(() => {
    setInputValue("");
    clearSearch();
  }, [clearSearch]);

  return (
    <>
      <Sidebar className="border-r border-border bg-sidebar" {...props}>
        {/* Drag region for Tauri */}
        <div className="h-11 shrink-0" data-tauri-drag-region></div>

        <SidebarHeader className="border-b border-border pb-2">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2">
              <div className="flex bg-muted p-0.5 rounded-md">
                <button
                  onClick={() => setView("notes")}
                  className={cn(
                    "px-3 py-1 text-xs font-medium rounded transition-all flex items-center gap-1.5",
                    view === "notes"
                      ? "bg-background shadow-sm text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                  title="Notes View"
                >
                  <List className="w-3.5 h-3.5" />
                  Notes
                </button>
                <button
                  onClick={() => setView("folders")}
                  onDoubleClick={(e) => {
                    e.preventDefault();
                    toggleAllFolders();
                  }}
                  className={cn(
                    "px-3 py-1 text-xs font-medium rounded transition-all flex items-center gap-1.5",
                    view === "folders"
                      ? "bg-background shadow-sm text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                  title="Folder View (Double-click to toggle all)"
                >
                  <Folder className="w-3.5 h-3.5" />
                  Folders
                </button>
              </div>
              <div className="text-muted-foreground font-medium text-[10px] min-w-[18px] h-[18px] flex items-center justify-center px-1 bg-muted rounded-full tabular-nums">
                {notes.length}
              </div>
            </div>

            <div className="flex items-center gap-1">
              {view === "notes" ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      onClick={createNote}
                      variant="secondary"
                      size="icon"
                      className="h-8 w-8"
                    >
                      <Plus className="w-4.5 h-4.5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" sideOffset={10}>
                    {`New Note (${mod}${isMac ? "" : "+"}N)`}
                  </TooltipContent>
                </Tooltip>
              ) : (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      onClick={() => setNewFolderDialogOpen(true)}
                      variant="secondary"
                      size="icon"
                      className="h-8 w-8"
                    >
                      <FolderPlus className="w-4.5 h-4.5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" sideOffset={10}>
                    {`New Folder (${mod}${isMac ? "" : "+"}N)`}
                  </TooltipContent>
                </Tooltip>
              )}
            </div>
          </div>
        </SidebarHeader>

        <SidebarContent>
          <div className="sticky top-0 z-10 px-3 py-2 bg-sidebar/80 backdrop-blur-sm">
            <div className="relative">
              <SidebarInput
                ref={searchInputRef}
                type="text"
                value={inputValue}
                onChange={handleSearchChange}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search notes..."
                className="pr-8 h-9"
              />
              {inputValue && (
                <button
                  onClick={handleClearSearch}
                  tabIndex={-1}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <SidebarGroup className="p-0">
            <SidebarGroupContent>
              {view === "notes" ? <NoteList /> : <FolderList />}
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="p-0">
          <Footer onOpenSettings={onOpenSettings} />
        </SidebarFooter>
      </Sidebar>

      <AlertDialog
        open={newFolderDialogOpen}
        onOpenChange={setNewFolderDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>New Folder</AlertDialogTitle>
            <AlertDialogDescription>
              Enter a name for the new folder.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <SidebarInput
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Folder name"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleCreateFolder();
                }
              }}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setNewFolderName("");
              }}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleCreateFolder}>
              Create
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
