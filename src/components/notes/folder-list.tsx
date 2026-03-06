import { useCallback, useMemo, memo, useState, useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Menu, MenuItem, PredefinedMenuItem } from "@tauri-apps/api/menu";
import { useNotes } from "../../context/NotesContext";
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
import { Input } from "@/components/shadcn-ui/input";
import {
  Folder,
  FolderOpen,
  ChevronDown,
  ChevronRight,
  Pin,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { cleanTitle } from "../../lib/utils";
import * as notesService from "../../services/notes";
import type { Settings } from "../../types/note";

// Get start of today, yesterday, etc. (midnight local time)
function formatDate(timestamp: number): string {
  const date = new Date(timestamp * 1000);
  const now = new Date();

  // Get start of today, yesterday, etc. (midnight local time)
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const startOfYesterday = new Date(startOfToday.getTime() - 86400000);

  // Today: show time
  if (date >= startOfToday) {
    return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }

  // Yesterday
  if (date >= startOfYesterday) {
    return "Yesterday";
  }

  // Calculate days ago
  const daysAgo =
    Math.floor((startOfToday.getTime() - date.getTime()) / 86400000) + 1;

  // 2-6 days ago: show "X days ago"
  if (daysAgo <= 6) {
    return `${daysAgo} days ago`;
  }

  // This year: show month and day
  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString([], { month: "short", day: "numeric" });
  }

  // Different year: show full date
  return date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// Memoized note item component
interface NoteItemProps {
  id: string;
  title: string;
  preview?: string;
  modified: number;
  isSelected: boolean;
  isPinned: boolean;
  onSelect: (id: string) => void;
  onContextMenu: (e: React.MouseEvent, id: string) => void;
}

const NoteItem = memo(function NoteItem({
  id,
  title,
  preview,
  modified,
  isSelected,
  isPinned,
  onSelect,
  onContextMenu,
}: NoteItemProps) {
  const handleClick = useCallback(() => onSelect(id), [onSelect, id]);
  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => onContextMenu(e, id),
    [onContextMenu, id],
  );

  return (
    <div
      onClick={handleClick}
      onContextMenu={handleContextMenu}
      role="button"
      tabIndex={-1}
      className={cn(
        "w-full text-left px-2.5 py-1.5 transition-colors cursor-pointer select-none rounded-md group",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
        isSelected
          ? "bg-muted text-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {isPinned && (
            <Pin className="w-3 h-3 stroke-[1.6] fill-current text-muted-foreground shrink-0" />
          )}
          <span
            className={cn(
              "text-sm font-medium truncate",
              isSelected
                ? "text-foreground"
                : "text-foreground/90 group-hover:text-foreground",
            )}
          >
            {cleanTitle(title)}
          </span>
        </div>
        <div className="text-[10px] whitespace-nowrap text-muted-foreground/60 tabular-nums">
          {formatDate(modified)}
        </div>
      </div>
      <p
        className={cn(
          "text-[11px] line-clamp-1 mt-0.5 transition-opacity",
          isSelected
            ? "text-muted-foreground"
            : "text-muted-foreground/50 group-hover:text-muted-foreground/70",
        )}
      >
        {preview || "\u00A0"}
      </p>
    </div>
  );
});

interface FolderItemProps {
  id: string;
  title: string;
  count: number;
  notes: any[];
  selectedNoteId: string | null;
  pinnedIds: Set<string>;
  isExpanded: boolean;
  onToggle: (id: string) => void;
  onSelectNote: (id: string) => void;
  onNoteContextMenu: (e: React.MouseEvent, id: string) => void;
  onFolderContextMenu: (
    e: React.MouseEvent,
    folderId: string,
    title: string,
  ) => void;
}

const FolderItem = memo(function FolderItem({
  id,
  title,
  count,
  notes,
  selectedNoteId,
  pinnedIds,
  isExpanded,
  onToggle,
  onSelectNote,
  onNoteContextMenu,
  onFolderContextMenu,
}: FolderItemProps) {
  const handleToggle = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onToggle(id);
    },
    [onToggle, id],
  );

  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      onFolderContextMenu(e, id, title);
    },
    [onFolderContextMenu, id, title],
  );

  const hasSelectedNote = useMemo(
    () => notes.some((n) => n.id === selectedNoteId),
    [notes, selectedNoteId],
  );

  return (
    <div className="flex flex-col gap-0.5">
      <div
        onClick={handleToggle}
        onContextMenu={handleContextMenu}
        className={cn(
          "flex items-center gap-2 px-2.5 py-1.5 hover:bg-muted rounded-md cursor-pointer transition-colors group",
          hasSelectedNote && !isExpanded && "bg-muted/50",
        )}
      >
        <div className="text-muted-foreground group-hover:text-foreground transition-colors">
          {isExpanded ? (
            <ChevronDown className="w-3.5 h-3.5" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" />
          )}
        </div>
        <div className="text-muted-foreground group-hover:text-foreground shrink-0">
          {isExpanded ? (
            <FolderOpen className="w-4 h-4" />
          ) : (
            <Folder className="w-4 h-4" />
          )}
        </div>
        <span className="text-sm font-medium truncate flex-1 text-foreground/90 group-hover:text-foreground">
          {title}
        </span>
        <span className="text-[10px] text-muted-foreground font-medium bg-muted px-1.5 py-0.5 rounded-full min-w-[1.25rem] text-center shrink-0 tabular-nums">
          {count}
        </span>
      </div>

      {isExpanded && (
        <div className="flex flex-col gap-1 pl-4 mt-0.5 border-l border-border/50 ml-4.5">
          {notes.map((note) => (
            <NoteItem
              key={note.id}
              id={note.id}
              title={note.title}
              preview={note.preview}
              modified={note.modified}
              isSelected={selectedNoteId === note.id}
              isPinned={pinnedIds.has(note.id)}
              onSelect={onSelectNote}
              onContextMenu={onNoteContextMenu}
            />
          ))}
        </div>
      )}
    </div>
  );
});

export function FolderList() {
  const {
    folders,
    selectedNoteId,
    searchQuery,
    selectNote,
    deleteNote,
    duplicateNote,
    pinNote,
    unpinNote,
    createNoteInFolder,
    createFolder,
    renameFolder,
    deleteFolder,
    expandedFolders,
    toggleFolder,
    isLoading,
  } = useNotes();

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [noteToDelete, setNoteToDelete] = useState<string | null>(null);

  const [folderDeleteDialogOpen, setFolderDeleteDialogOpen] = useState(false);
  const [folderToDelete, setFolderToDelete] = useState<string | null>(null);

  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [folderToRename, setFolderToRename] = useState<{
    id: string;
    title: string;
  } | null>(null);

  const [subfolderDialogOpen, setSubfolderDialogOpen] = useState(false);
  const [parentFolderId, setParentFolderId] = useState<string | null>(null);

  const [newFolderName, setNewFolderName] = useState("");

  const [settings, setSettings] = useState<Settings | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Listen for focus request from editor (when Escape is pressed)
  useEffect(() => {
    const handleFocusNoteList = () => {
      containerRef.current?.focus();
    };

    window.addEventListener("focus-note-list", handleFocusNoteList);
    return () =>
      window.removeEventListener("focus-note-list", handleFocusNoteList);
  }, []);

  // Load settings
  useEffect(() => {
    notesService
      .getSettings()
      .then(setSettings)
      .catch((error) => {
        console.error("Failed to load settings:", error);
      });
  }, [folders]);

  // Calculate pinned IDs set for efficient lookup
  const pinnedIds = useMemo(
    () => new Set(settings?.pinnedNoteIds || []),
    [settings],
  );

  // Filter folders based on search query
  const filteredFolders = useMemo(() => {
    if (!searchQuery.trim()) return folders;

    const query = searchQuery.toLowerCase();
    return folders
      .map((folder) => {
        const titleMatches = folder.title.toLowerCase().includes(query);
        const matchingNotes = folder.notes.filter(
          (note) =>
            note.title.toLowerCase().includes(query) ||
            (note.preview && note.preview.toLowerCase().includes(query)),
        );

        if (titleMatches || matchingNotes.length > 0) {
          return {
            ...folder,
            notes: matchingNotes.length > 0 ? matchingNotes : folder.notes,
            count:
              matchingNotes.length > 0 ? matchingNotes.length : folder.count,
          };
        }
        return null;
      })
      .filter((folder) => folder !== null) as typeof folders;
  }, [folders, searchQuery]);

  const handleDeleteConfirm = useCallback(async () => {
    if (noteToDelete) {
      try {
        await deleteNote(noteToDelete);
        setNoteToDelete(null);
        setDeleteDialogOpen(false);
      } catch (error) {
        console.error("Failed to delete note:", error);
      }
    }
  }, [noteToDelete, deleteNote]);

  const handleFolderDeleteConfirm = useCallback(async () => {
    if (folderToDelete) {
      try {
        await deleteFolder(folderToDelete);
        setFolderToDelete(null);
        setFolderDeleteDialogOpen(false);
      } catch (error) {
        console.error("Failed to delete folder:", error);
      }
    }
  }, [folderToDelete, deleteFolder]);

  const handleRenameConfirm = useCallback(async () => {
    if (folderToRename && newFolderName.trim()) {
      try {
        const parent = folderToRename.id.includes("/")
          ? folderToRename.id.substring(0, folderToRename.id.lastIndexOf("/"))
          : "";
        const newPath = parent
          ? `${parent}/${newFolderName.trim()}`
          : newFolderName.trim();
        await renameFolder(folderToRename.id, newPath);
        setFolderToRename(null);
        setNewFolderName("");
        setRenameDialogOpen(false);
      } catch (error) {
        console.error("Failed to rename folder:", error);
      }
    }
  }, [folderToRename, newFolderName, renameFolder]);

  const handleSubfolderConfirm = useCallback(async () => {
    if (parentFolderId && newFolderName.trim()) {
      try {
        await createFolder(`${parentFolderId}/${newFolderName.trim()}`);
        setParentFolderId(null);
        setNewFolderName("");
        setSubfolderDialogOpen(false);
      } catch (error) {
        console.error("Failed to create subfolder:", error);
      }
    }
  }, [parentFolderId, newFolderName, createFolder]);

  const handleNoteContextMenu = useCallback(
    async (e: React.MouseEvent, noteId: string) => {
      e.preventDefault();
      const isPinned = pinnedIds.has(noteId);

      const menu = await Menu.new({
        items: [
          await MenuItem.new({
            text: isPinned ? "Unpin" : "Pin",
            action: async () => {
              try {
                await (isPinned ? unpinNote(noteId) : pinNote(noteId));
                const newSettings = await notesService.getSettings();
                setSettings(newSettings);
              } catch (error) {
                console.error("Failed to pin/unpin note:", error);
              }
            },
          }),
          await MenuItem.new({
            text: "Duplicate",
            action: () => duplicateNote(noteId),
          }),
          await MenuItem.new({
            text: "Copy Filepath",
            action: async () => {
              try {
                const folder = await notesService.getNotesFolder();
                if (folder) {
                  const filepath = `${folder}/${noteId}.md`;
                  await invoke("copy_to_clipboard", { text: filepath });
                }
              } catch (error) {
                console.error("Failed to copy filepath:", error);
              }
            },
          }),
          await PredefinedMenuItem.new({ item: "Separator" }),
          await MenuItem.new({
            text: "Delete",
            action: () => {
              setNoteToDelete(noteId);
              setDeleteDialogOpen(true);
            },
          }),
        ],
      });

      await menu.popup();
    },
    [pinnedIds, pinNote, unpinNote, duplicateNote],
  );

  const handleFolderContextMenu = useCallback(
    async (e: React.MouseEvent, folderId: string, title: string) => {
      e.preventDefault();

      const menu = await Menu.new({
        items: [
          await MenuItem.new({
            text: "New Note here",
            action: () => createNoteInFolder(folderId),
          }),
          await MenuItem.new({
            text: "New Subfolder",
            action: () => {
              setParentFolderId(folderId);
              setNewFolderName("");
              setSubfolderDialogOpen(true);
            },
          }),
          await PredefinedMenuItem.new({ item: "Separator" }),
          await MenuItem.new({
            text: "Rename Folder",
            action: () => {
              setFolderToRename({ id: folderId, title });
              setNewFolderName(title);
              setRenameDialogOpen(true);
            },
          }),
          await MenuItem.new({
            text: "Copy Path",
            action: async () => {
              const base = await notesService.getNotesFolder();
              if (base) {
                await invoke("copy_to_clipboard", {
                  text: `${base}/${folderId}`,
                });
              }
            },
          }),
          await PredefinedMenuItem.new({ item: "Separator" }),
          await MenuItem.new({
            text: "Delete Folder",
            action: () => {
              setFolderToDelete(folderId);
              setFolderDeleteDialogOpen(true);
            },
          }),
        ],
      });

      await menu.popup();
    },
    [createNoteInFolder, createFolder],
  );

  if (isLoading && folders.length === 0) {
    return (
      <div className="p-4 text-center text-muted-foreground select-none text-xs">
        Loading folders...
      </div>
    );
  }

  if (folders.length === 0) {
    return (
      <div className="p-4 text-center text-xs text-muted-foreground select-none">
        No folders yet
      </div>
    );
  }

  return (
    <>
      <div
        ref={containerRef}
        tabIndex={0}
        className="flex flex-col gap-2 p-1.5 outline-none"
      >
        {filteredFolders.map((folder) => (
          <FolderItem
            key={folder.id}
            id={folder.id}
            title={folder.title}
            count={folder.count}
            notes={folder.notes}
            selectedNoteId={selectedNoteId}
            pinnedIds={pinnedIds}
            isExpanded={expandedFolders[folder.id] || !!searchQuery.trim()}
            onToggle={toggleFolder}
            onSelectNote={selectNote}
            onNoteContextMenu={handleNoteContextMenu}
            onFolderContextMenu={handleFolderContextMenu}
          />
        ))}

        {searchQuery.trim() && filteredFolders.length === 0 && (
          <div className="p-4 text-center text-sm text-text-muted select-none">
            No matching folders or notes
          </div>
        )}
      </div>

      {/* Note Delete confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete note?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the note and all its content. This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Folder Delete confirmation */}
      <AlertDialog
        open={folderDeleteDialogOpen}
        onOpenChange={setFolderDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete folder?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the folder and ALL notes inside it.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleFolderDeleteConfirm}
              className="bg-red-500 hover:bg-red-600"
            >
              Delete Everything
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Rename Folder Dialog */}
      <AlertDialog open={renameDialogOpen} onOpenChange={setRenameDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Rename Folder</AlertDialogTitle>
            <AlertDialogDescription>
              Enter a new name for the folder "{folderToRename?.title}".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <Input
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Folder name"
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && handleRenameConfirm()}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setFolderToRename(null);
                setNewFolderName("");
              }}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleRenameConfirm}>
              Rename
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* New Subfolder Dialog */}
      <AlertDialog
        open={subfolderDialogOpen}
        onOpenChange={setSubfolderDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>New Subfolder</AlertDialogTitle>
            <AlertDialogDescription>
              Create a new folder inside "{parentFolderId}".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <Input
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Folder name"
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && handleSubfolderConfirm()}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setParentFolderId(null);
                setNewFolderName("");
              }}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleSubfolderConfirm}>
              Create
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
