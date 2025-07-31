"use client";

import { Button } from "@/components/ui/button";
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { Upload, Link, ArrowUp, File, Folder, Trash } from "lucide-react";
import {
  PromptInput,
  PromptInputActions,
  PromptInputTextarea,
  PromptInputAction,
} from "@/components/ui/prompt-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useState, useRef } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { documentService, debugService, chatService, messageService } from "@/lib/db";
import { getJWTToken } from "@/lib/auth";
import { useFolders } from "@/contexts/FolderContext";
import { toast } from "sonner";

export default function Home() {
  const { open } = useSidebar();
  const [importUrls, setImportUrls] = useState([""]);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const { data: session } = useSession();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { createFolder } = useFolders();
  const [chatMessage, setChatMessage] = useState("");

  const handleUrlChange = (idx: number, value: string) => {
    setImportUrls((prev) => prev.map((url, i) => (i === idx ? value : url)));
  };

  const handleAddUrl = () => {
    setImportUrls((prev) => [...prev, ""]);
  };

  const handleRemoveUrl = (idx: number) => {
    setImportUrls((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = event.target.files;
    console.log("📁 handleFileChange called", { files: files?.length, session: !!session, userEmail: session?.user?.email });
    
    if (!files || !session || !session.user?.email) {
      console.log("❌ Early return: missing files, session, or email");
      return;
    }

    try {
      console.log("🗂️ Creating folder in IndexedDB...");
      // 1. IMMEDIATE: Create folder and redirect
      const folderId = await createFolder("Untitled");
      console.log("✅ Folder created with ID:", folderId);
      
      // 2. IMMEDIATE: Redirect to folder page
      router.push(`/folder/${folderId}`);
      
      // 3. IMMEDIATE: Show processing toast
      const fileNames = Array.from(files).map(f => f.name).join(", ");
      toast.loading(`Processing ${files.length} file(s): ${fileNames}`, {
        id: `upload-${folderId}`,
        duration: 30000 // 30 second timeout for loading
      });
      
      // 4. BACKGROUND: Upload and process files
      const processFiles = async () => {
        try {
          console.log("🚀 Uploading to backend...");
          const jwtToken = await getJWTToken();
          if (!jwtToken) {
            throw new Error("Failed to get authentication token");
          }

          const formData = new FormData();
          formData.append("folder_id", folderId);
          for (let i = 0; i < files.length; i++) {
            formData.append("files", files[i]);
          }

          const uploadResponse = await fetch("http://localhost:8000/ingest/file", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${jwtToken}`,
            },
            body: formData,
          });

          console.log("📡 Backend response:", uploadResponse.status, uploadResponse.statusText);
          if (!uploadResponse.ok) throw new Error("Failed to upload files");

          // Store documents in IndexedDB
          console.log("💾 Storing documents in IndexedDB...");
          const documentsToAdd = Array.from(files).map(file => ({
            name: file.name,
            folderId,
            type: file.type || "Unknown",
            size: file.size,
            uploadedAt: new Date().toISOString(),
            userId: session.user?.email || ""
          }));

          await documentService.addDocuments(documentsToAdd);
          console.log("✅ Documents stored in IndexedDB");
          
          // Emit custom event to notify folder page to refresh
          window.dispatchEvent(new CustomEvent('folderDocumentsUpdated', {
            detail: { folderId }
          }));
          
          // Update toast with success
          toast.success(`Successfully processed ${files.length} file(s)`, {
            id: `upload-${folderId}`,
            duration: 4000 // Auto-dismiss after 4 seconds
          });
          
        } catch (error) {
          console.error("Upload failed:", error);
          toast.error(`Failed to process files: ${error instanceof Error ? error.message : 'Unknown error'}`, {
            id: `upload-${folderId}`,
            duration: 6000 // Keep errors visible longer
          });
        }
      };
      
      // Fire and forget - don't block UI
      processFiles();
      
    } catch (error) {
      console.error("Upload failed:", error);
      toast.error(`Failed to create folder: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleImportUrls = async () => {
    if (!session || !session.user?.email) return;
    
    const validUrls = importUrls.filter((url) => url.trim() !== "");
    if (validUrls.length === 0) return;

    try {
      // IMMEDIATE: Close dialog first
      setIsImportDialogOpen(false);
      
      // 1. IMMEDIATE: Create folder and redirect
      const folderId = await createFolder("Untitled");
      
      // 2. IMMEDIATE: Redirect to folder page
      router.push(`/folder/${folderId}`);
      
      // 3. IMMEDIATE: Show processing toast
      toast.loading(`Processing ${validUrls.length} URL(s): ${validUrls.join(", ")}`, {
        id: `import-${folderId}`,
        duration: 30000 // 30 second timeout for loading
      });
      
      // 4. BACKGROUND: Import URLs
      const processUrls = async () => {
        try {
          const jwtToken = await getJWTToken();
          if (!jwtToken) {
            throw new Error("Failed to get authentication token");
          }

          const importResponse = await fetch("http://localhost:8000/ingest/url", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${jwtToken}`,
            },
            body: JSON.stringify({
              urls: validUrls,
              folder_id: folderId,
            }),
          });

          if (!importResponse.ok) throw new Error("Failed to import URLs");

          // Store documents in IndexedDB
          const documentsToAdd = validUrls.map(url => ({
            name: url,
            folderId,
            type: "URL",
            uploadedAt: new Date().toISOString(),
            userId: session.user?.email || ""
          }));

          await documentService.addDocuments(documentsToAdd);
          
          // Emit custom event to notify folder page to refresh
          window.dispatchEvent(new CustomEvent('folderDocumentsUpdated', {
            detail: { folderId }
          }));
          
          toast.success(`Successfully imported ${validUrls.length} URL(s)`, {
            id: `import-${folderId}`,
            duration: 4000 // Auto-dismiss after 4 seconds
          });
          
          setImportUrls([""]); // Reset the form
          
        } catch (error) {
          console.error("Import failed:", error);
          toast.error(`Failed to import URLs: ${error instanceof Error ? error.message : 'Unknown error'}`, {
            id: `import-${folderId}`,
            duration: 6000 // Keep errors visible longer
          });
        }
      };
      
      // Fire and forget
      processUrls();
      
    } catch (error) {
      console.error("Import failed:", error);
      toast.error(`Failed to create folder: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!chatMessage.trim() || !session?.user?.email) return;
    
    try {
      // 1. Create new chat
      const chatTitle = chatMessage.slice(0, 50) + (chatMessage.length > 50 ? "..." : "");
      const chatId = await chatService.createChat(chatTitle, session.user.email);
      
      // 2. Add user message to chat
      await messageService.addMessage({
        chatId,
        role: "user",
        content: chatMessage,
        createdAt: new Date().toISOString(),
        userId: session.user.email,
      });
      
      // 3. Redirect to chat page
      router.push(`/chat/${chatId}`);
      
    } catch (error) {
      console.error("Failed to create chat:", error);
      toast.error("Failed to start chat");
    }
  };

  return (
    <div className="flex h-screen bg-background">
      <div className="flex-1 flex flex-col">
        <header className="flex h-14 items-center gap-4 px-4">
          {!open && <SidebarTrigger />}
        </header>

        <main className="flex-1 flex flex-col items-center justify-center p-8">
          <div className="relative max-w-2xl w-full">
            <div className="absolute bottom-full mb-8 w-full text-center space-y-4">
              <h1 className="text-4xl font-bold">Welcome AI LEARNING</h1>
              <p className="text-xl text-muted-foreground">
                What will you discover today?
              </p>
            </div>
            <div className="space-y-8">
              <form onSubmit={handleChatSubmit}>
                <PromptInput 
                  className="h-auto"
                  onSubmit={() => {
                    const form = document.querySelector('form') as HTMLFormElement;
                    if (form) {
                      const event = new Event('submit', { bubbles: true, cancelable: true });
                      form.dispatchEvent(event);
                    }
                  }}
                >
                  <PromptInputTextarea 
                    placeholder="Ask your library a question..." 
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                  />
                  <PromptInputActions className="justify-between">
                  <div className="flex items-center gap-2">
                    <PromptInputAction tooltip="Select a model">
                      <Select defaultValue="flash">
                        <SelectTrigger className="w-auto border-none shadow-none text-xs text-muted-foreground focus:ring-0">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="flash">
                            Gemini 2.5 Flash
                          </SelectItem>
                          <SelectItem value="pro">Gemini 2.5 Pro</SelectItem>
                        </SelectContent>
                      </Select>
                    </PromptInputAction>
                    <PromptInputAction tooltip="Set response length">
                      <Select defaultValue="250">
                        <SelectTrigger className="w-auto border-none shadow-none text-xs text-muted-foreground focus:ring-0">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="250">250 words</SelectItem>
                          <SelectItem value="500">500 words</SelectItem>
                          <SelectItem value="1000">1000 words</SelectItem>
                        </SelectContent>
                      </Select>
                    </PromptInputAction>
                    <PromptInputAction tooltip="Select a source">
                      <Select defaultValue="library">
                        <SelectTrigger className="w-auto border-none shadow-none text-xs text-muted-foreground focus:ring-0">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="library">Library</SelectItem>
                          <SelectItem value="web">Web</SelectItem>
                        </SelectContent>
                      </Select>
                    </PromptInputAction>
                  </div>
                  <PromptInputAction tooltip="Submit prompt">
                    <Button
                      type="submit"
                      size="icon"
                      variant="default"
                      className="size-8 rounded-full"
                      disabled={!chatMessage.trim()}
                    >
                      <ArrowUp className="size-5" />
                    </Button>
                  </PromptInputAction>
                </PromptInputActions>
              </PromptInput>
              </form>

              {/* Hidden file inputs */}
              <input
                type="file"
                ref={fileInputRef}
                onChange={(e) => {
                  console.log("📁 File input onChange triggered", e.target.files);
                  handleFileChange(e);
                }}
                className="hidden"
                multiple
                accept="*/*"
              />
              <input
                type="file"
                ref={folderInputRef}
                onChange={(e) => {
                  console.log("📁 Folder input onChange triggered", e.target.files);
                  handleFileChange(e);
                }}
                className="hidden"
                multiple
                {...{ webkitdirectory: "true" }}
              />

              <div className="flex justify-center gap-4">
                {/* Debug button */}
                <Button 
                  onClick={async () => {
                    console.log("🔍 Debug - Session:", session);
                    console.log("🔍 Debug - User:", session?.user);
                    console.log("🔍 Debug - Access Token:", session?.accessToken);
                    await debugService.getAllData();
                  }}
                  variant="outline"
                  size="sm"
                >
                  Debug Session
                </Button>
                
                <Button 
                  onClick={async () => {
                    await debugService.clearAllData();
                  }}
                  variant="outline"
                  size="sm"
                >
                  Clear DB
                </Button>
                
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      className="h-16 w-40 flex-col gap-2"
                    >
                      <Upload className="h-5 w-5" />
                      Upload
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56">
                    <DropdownMenuItem
                      onClick={(e) => {
                        e.preventDefault();
                        console.log("🖱️ File dropdown clicked");
                        console.log("📁 File input ref:", fileInputRef.current);
                        // Small delay to ensure dropdown closes
                        setTimeout(() => {
                          fileInputRef.current?.click();
                          console.log("✅ File input click triggered");
                        }, 100);
                      }}
                    >
                      <File className="mr-2 h-4 w-4" />
                      <span>File</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={(e) => {
                        e.preventDefault();
                        console.log("🖱️ Folder dropdown clicked");
                        // Small delay to ensure dropdown closes
                        setTimeout(() => {
                          folderInputRef.current?.click();
                          console.log("✅ Folder input click triggered");
                        }, 100);
                      }}
                    >
                      <Folder className="mr-2 h-4 w-4" />
                      <span>Folder</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
                  <DialogTrigger asChild>
                    <Button
                      variant="outline"
                      className="h-16 w-40 flex-col gap-2"
                    >
                      <Link className="h-5 w-5" />
                      Import
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle>Import from URL</DialogTitle>
                      <DialogDescription>
                        Paste one or more URLs to import files from the web.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      {importUrls.map((url, idx) => (
                        <div className="flex items-center gap-2" key={idx}>
                          <Input
                            value={url}
                            onChange={(e) =>
                              handleUrlChange(idx, e.target.value)
                            }
                            placeholder="https://example.com/file.pdf"
                            className="flex-1"
                          />
                          {importUrls.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveUrl(idx)}
                              className="ml-2 text-red-600 hover:text-red-800"
                              aria-label="Delete URL"
                            >
                              <Trash className="w-5 h-5" />
                            </button>
                          )}
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleAddUrl}
                      >
                        + Add another URL
                      </Button>
                    </div>
                    <DialogFooter>
                      <DialogClose asChild>
                        <Button type="button" variant="secondary">
                          Cancel
                        </Button>
                      </DialogClose>
                      <Button 
                        type="submit" 
                        onClick={handleImportUrls}
                      >
                        Import
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </div>
        </main>
        {/* Utility section removed as per requirements */}
      </div>
    </div>
  );
}
