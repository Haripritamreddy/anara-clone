"use client";

import {
  Folder,
  Plus,
  ChevronsLeft,
  ChevronRight,
  Trash,
  LogOut,
  MessageSquare,
} from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { useRouter, usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useFolders } from "@/contexts/FolderContext";
import { useChats } from "@/contexts/ChatContext";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

export function AppSidebar() {
  const { toggleSidebar } = useSidebar();
  const [hoveredSection, setHoveredSection] = useState<string | null>(null);

  const { data: session } = useSession();
  const { folders, createFolder: contextCreateFolder, updateFolder: contextUpdateFolder, deleteFolder: contextDeleteFolder } = useFolders();
  const { chats, createChat, deleteChat, updateChatTitle } = useChats();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [foldersOpen, setFoldersOpen] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  // Folders are now managed by FolderContext - no need for local loading

  const createFolder = async () => {
    if (!session?.user?.email) return;
    
    setFoldersOpen(true);
    try {
      const folderId = await contextCreateFolder("Untitled");
      router.push(`/folder/${folderId}`);
    } catch (error) {
      console.error("❌ Error creating folder:", error);
    }
  };

  const createNewChat = async () => {
    if (!session?.user?.email) return;
    
    setChatsOpen(true);
    try {
      const chatId = crypto.randomUUID();
      await createChat(chatId); // Title will be the UUID
      
      // Check if we're on a folder page to maintain folder context
      const currentFolderId = pathname.startsWith("/folder/")
        ? pathname.split("/folder/")[1]
        : null;
      
      const redirectUrl = currentFolderId 
        ? `/chat/${chatId}?folder=${currentFolderId}`
        : `/chat/${chatId}`;
      
      router.push(redirectUrl);
    } catch (error) {
      console.error("❌ Error creating chat:", error);
    }
  };

  const updateFolderName = async (id: string, name: string) => {
    if (!session?.user?.email) return;
    
    try {
      await contextUpdateFolder(id, name);
    } catch (error) {
      console.error("❌ Error updating folder:", error);
    }
  };

  const updateChatName = async (id: string, title: string) => {
    if (!session?.user?.email) return;
    
    try {
      await updateChatTitle(id, title);
    } catch (error) {
      console.error("❌ Error updating chat:", error);
    }
  };

  // removed toggle function (no subfolder view)

  const deleteFolder = async (id: string) => {
    if (!session?.user?.email) return;
    
    // Check if we're currently viewing the folder being deleted
    const currentFolderId = pathname.startsWith("/folder/")
      ? pathname.split("/folder/")[1]
      : null;

    try {
      // IMMEDIATE: Redirect if we're viewing this folder (before deletion for instant feel)
      if (currentFolderId === id) {
        router.push("/");
        console.log("⚡ Redirected to home immediately");
      }
      
      // Then delete (UI will update instantly, Pinecone cleanup happens in background)
      await contextDeleteFolder(id);
      
    } catch (error) {
      console.error("❌ Error deleting folder:", error);
    }
  };

  const deleteChatHandler = async (id: string) => {
    if (!session?.user?.email) return;
    
    // Check if we're currently viewing the chat being deleted
    const currentChatId = pathname.startsWith("/chat/")
      ? pathname.split("/chat/")[1]
      : null;

    try {
      // IMMEDIATE: Redirect if we're viewing this chat (before deletion for instant feel)
      if (currentChatId === id) {
        router.push("/new");
      }
      
      // Then delete
      await deleteChat(id);
      
    } catch (error) {
      console.error("❌ Error deleting chat:", error);
    }
  };

  const renderChats = () => (
    <div className="space-y-1">
      {chats.map((chat) => (
        <div
          key={chat.id}
          className="group flex items-center gap-1 p-2 rounded-md hover:bg-sidebar-accent cursor-pointer"
          onClick={() => router.push(`/chat/${chat.id}`)}
        >
          <MessageSquare className="h-4 w-4" />
          {editingId === chat.id ? (
            <Input
              value={chat.title}
              onChange={(e) => updateChatName(chat.id, e.target.value)}
              onBlur={() => setEditingId(null)}
              onKeyDown={(e) => {
                if (e.key === "Enter") setEditingId(null);
              }}
              autoFocus
              className="h-6 px-1 text-sm bg-transparent"
            />
          ) : (
            <span
              className="ml-1 text-sm flex-1 truncate"
              onDoubleClick={(e) => {
                e.stopPropagation();
                setEditingId(chat.id);
              }}
            >
              {chat.title}
            </span>
          )}
          {/* Delete icon */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              deleteChatHandler(chat.id);
            }}
            className="opacity-0 group-hover:opacity-100 text-red-600 hover:text-red-800 transition-opacity duration-150"
          >
            <Trash className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );

  const renderFolders = () => (
    <div className="space-y-1">
      {folders.map((folder) => (
        <div
          key={folder.id}
          className="group flex items-center gap-1 p-2 rounded-md hover:bg-sidebar-accent cursor-pointer"
          onClick={() => router.push(`/folder/${folder.id}`)}
        >
          <Folder className="h-4 w-4" />
          {editingId === folder.id ? (
            <Input
              value={folder.name}
              onChange={(e) => updateFolderName(folder.id, e.target.value)}
              onBlur={() => setEditingId(null)}
              onKeyDown={(e) => {
                if (e.key === "Enter") setEditingId(null);
              }}
              autoFocus
              className="h-6 px-1 text-sm bg-transparent"
            />
          ) : (
            <span
              className="ml-1 text-sm flex-1 truncate"
              onDoubleClick={(e) => {
                e.stopPropagation();
                setEditingId(folder.id);
              }}
            >
              {folder.name || "Untitled"}
            </span>
          )}
          {/* Delete icon */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              deleteFolder(folder.id);
            }}
            className="opacity-0 group-hover:opacity-100 text-red-600 hover:text-red-800 transition-opacity duration-150"
          >
            <Trash className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );

  return (
    <Sidebar className="group">
      <SidebarHeader className="h-14 flex-row items-center justify-between group-hover:pr-2 transition-all duration-200">
        <div className="flex items-center gap-2">
          <button
            onClick={() => router.push("/")}
            className="font-semibold text-lg px-2 hover:text-foreground/80 transition-colors"
          >
            Home
          </button>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="size-7 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
            onClick={toggleSidebar}
          >
            <ChevronsLeft className="h-[15px] w-[15px]" />
          </Button>
          <Button variant="ghost" size="icon" className="size-7 shrink-0">
            <Plus className="h-[15px] w-[15px]" />
          </Button>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <TooltipProvider>
          <SidebarGroup className="p-0">
            <Collapsible
              open={chatsOpen}
              onOpenChange={setChatsOpen}
              className="group/collapsible"
            >
              <div
                className="relative flex items-center justify-between mx-2 mb-1"
                onMouseEnter={() => setHoveredSection("chats")}
                onMouseLeave={() => setHoveredSection(null)}
              >
                <CollapsibleTrigger
                  className={`flex items-center gap-2 flex-1 p-2 rounded-md transition-colors duration-200 ${
                    hoveredSection === "chats" ? "bg-sidebar-accent" : ""
                  }`}
                >
                  <ChevronRight className="h-4 w-4 transition-transform group-data-[state=open]/collapsible:rotate-90" />
                  <span className="text-xs font-medium text-sidebar-foreground/70">
                    Chats
                  </span>
                </CollapsibleTrigger>
                {hoveredSection === "chats" && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 opacity-100 transition-opacity duration-200 absolute right-0 p-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          createNewChat();
                        }}
                      >
                        <Plus className="h-[15px] w-[15px]" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="right">
                      Create a new chat
                    </TooltipContent>
                  </Tooltip>
                )}
              </div>
              <CollapsibleContent>
                <SidebarGroupContent>
                  {chats.length === 0 ? (
                    <div className="px-4 py-8 text-center">
                      <MessageSquare className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground mb-4">
                        Start a conversation with AI
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => createNewChat()}
                      >
                        New chat
                      </Button>
                    </div>
                  ) : (
                    renderChats()
                  )}
                </SidebarGroupContent>
              </CollapsibleContent>
            </Collapsible>
          </SidebarGroup>

          <SidebarGroup className="p-0">
            <Collapsible
              open={foldersOpen}
              onOpenChange={setFoldersOpen}
              className="group/collapsible"
            >
              <div
                className="relative flex items-center justify-between mx-2 mb-1"
                onMouseEnter={() => setHoveredSection("folders")}
                onMouseLeave={() => setHoveredSection(null)}
              >
                <CollapsibleTrigger
                  className={`flex items-center gap-2 flex-1 p-2 rounded-md transition-colors duration-200 ${
                    hoveredSection === "folders" ? "bg-sidebar-accent" : ""
                  }`}
                >
                  <ChevronRight className="h-4 w-4 transition-transform group-data-[state=open]/collapsible:rotate-90" />
                  <span className="text-xs font-medium text-sidebar-foreground/70">
                    Folders
                  </span>
                </CollapsibleTrigger>
                {hoveredSection === "folders" && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 opacity-100 transition-opacity duration-200 absolute right-0 p-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          createFolder();
                        }}
                      >
                        <Plus className="h-[15px] w-[15px]" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="right">
                      Create a new folder
                    </TooltipContent>
                  </Tooltip>
                )}
              </div>
              <CollapsibleContent>
                <SidebarGroupContent>
                  {folders.length === 0 ? (
                    <div className="px-4 py-8 text-center">
                      <Folder className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground mb-4">
                        Use folders to organize and chat with groups of files
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => createFolder()}
                      >
                        New folder
                      </Button>
                    </div>
                  ) : (
                    renderFolders()
                  )}
                </SidebarGroupContent>
              </CollapsibleContent>
            </Collapsible>
          </SidebarGroup>
        </TooltipProvider>
      </SidebarContent>

      <SidebarFooter>
        <Button
          variant="ghost"
          className="w-full justify-start text-red-500 hover:text-red-600"
          onClick={() => signOut({ callbackUrl: "/" })}
        >
          <LogOut className="mr-2 h-4 w-4" />
          Logout
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
