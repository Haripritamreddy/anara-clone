"use client";

import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { ModeToggle } from "@/components/mode-toggle";
import { Button } from "@/components/ui/button";
import { Link, File, Folder, MessageSquare, Upload, Trash } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { use, useState, useRef, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { documentService, type Document } from "@/lib/db";
import { getJWTToken } from "@/lib/auth";
import { toast } from "sonner";
import { useChats } from "@/contexts/ChatContext";

export default function FolderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { open } = useSidebar();
  const { id } = use(params);
  const { data: session } = useSession();
  const router = useRouter();
  const { createChat } = useChats();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [importUrls, setImportUrls] = useState([""]);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  // Removed isUploading state - using toast notifications instead
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (session?.user?.email) {
      loadDocuments();
    }
  }, [id, session, refreshTrigger]); // eslint-disable-line react-hooks/exhaustive-deps

  // Listen for folder document updates from other pages (like /new)
  useEffect(() => {
    const handleDocumentsUpdated = (event: CustomEvent) => {
      const { folderId } = event.detail;
      if (folderId === id) {
        console.log("🔄 Received document update event for folder:", id);
        setRefreshTrigger((prev) => prev + 1);
      }
    };

    window.addEventListener(
      "folderDocumentsUpdated",
      handleDocumentsUpdated as EventListener
    );

    return () => {
      window.removeEventListener(
        "folderDocumentsUpdated",
        handleDocumentsUpdated as EventListener
      );
    };
  }, [id]);

  const loadDocuments = async () => {
    if (!session?.user?.email) return;
    try {
      console.log("🔄 Loading documents for folder:", id);
      const docs = await documentService.getDocumentsInFolder(
        id,
        session.user.email
      );
      console.log("📄 Loaded documents:", docs.length);
      setDocuments(docs);
    } catch (error) {
      console.error("Failed to load documents:", error);
    }
  };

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
    if (!files || !session || !session.user?.email) return;

    try {
      // IMMEDIATE: Show processing toast
      const fileNames = Array.from(files)
        .map((f) => f.name)
        .join(", ");
      toast.loading(`Processing ${files.length} file(s): ${fileNames}`, {
        id: `upload-${id}`,
        duration: 30000, // 30 second timeout for loading
      });

      // BACKGROUND: Upload and process files
      const processFiles = async () => {
        try {
          // Get JWT token for backend authentication
          const jwtToken = await getJWTToken();
          if (!jwtToken) {
            throw new Error("Failed to get authentication token");
          }

          // Upload files to backend
          const formData = new FormData();
          formData.append("folder_id", id);
          for (let i = 0; i < files.length; i++) {
            formData.append("files", files[i]);
          }

          const uploadResponse = await fetch(
            "http://localhost:8000/ingest/file",
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${jwtToken}`,
              },
              body: formData,
            }
          );

          if (!uploadResponse.ok) throw new Error("Failed to upload files");

          // Store documents in IndexedDB
          const documentsToAdd = Array.from(files).map((file) => ({
            name: file.name,
            folderId: id,
            type: file.type || "Unknown",
            size: file.size,
            uploadedAt: new Date().toISOString(),
            userId: session.user?.email || "",
          }));

          await documentService.addDocuments(documentsToAdd);

          // Trigger UI refresh
          setRefreshTrigger((prev) => prev + 1);
          console.log("🔄 Triggered UI refresh for file upload");

          toast.success(`Successfully processed ${files.length} file(s)`, {
            id: `upload-${id}`,
            duration: 4000, // Auto-dismiss after 4 seconds
          });
        } catch (error) {
          console.error("Upload failed:", error);
          toast.error(
            `Failed to process files: ${
              error instanceof Error ? error.message : "Unknown error"
            }`,
            {
              id: `upload-${id}`,
              duration: 6000, // Keep errors visible longer
            }
          );
        }
      };

      // Fire and forget
      processFiles();
    } catch (error) {
      console.error("Upload failed:", error);
      toast.error(
        `Failed to upload files: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  };

  const handleImportUrls = async () => {
    if (!session || !session.user?.email) return;

    const validUrls = importUrls.filter((url) => url.trim() !== "");
    if (validUrls.length === 0) return;

    try {
      // IMMEDIATE: Close dialog first
      setIsImportDialogOpen(false);

      // IMMEDIATE: Show processing toast
      toast.loading(
        `Processing ${validUrls.length} URL(s): ${validUrls.join(", ")}`,
        {
          id: `import-${id}`,
          duration: 30000, // 30 second timeout for loading
        }
      );

      // BACKGROUND: Import URLs
      const processUrls = async () => {
        try {
          // Get JWT token for backend authentication
          const jwtToken = await getJWTToken();
          if (!jwtToken) {
            throw new Error("Failed to get authentication token");
          }

          // Import URLs to backend
          const importResponse = await fetch(
            "http://localhost:8000/ingest/url",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${jwtToken}`,
              },
              body: JSON.stringify({
                urls: validUrls,
                folder_id: id,
              }),
            }
          );

          if (!importResponse.ok) throw new Error("Failed to import URLs");

          // Store documents in IndexedDB
          const documentsToAdd = validUrls.map((url) => ({
            name: url,
            folderId: id,
            type: "URL",
            uploadedAt: new Date().toISOString(),
            userId: session.user?.email || "",
          }));

          await documentService.addDocuments(documentsToAdd);
          setImportUrls([""]); // Reset the form

          // Trigger UI refresh
          setRefreshTrigger((prev) => prev + 1);
          console.log("🔄 Triggered UI refresh for URL import");

          toast.success(`Successfully imported ${validUrls.length} URL(s)`, {
            id: `import-${id}`,
            duration: 4000, // Auto-dismiss after 4 seconds
          });
        } catch (error) {
          console.error("Import failed:", error);
          toast.error(
            `Failed to import URLs: ${
              error instanceof Error ? error.message : "Unknown error"
            }`,
            {
              id: `import-${id}`,
              duration: 6000, // Keep errors visible longer
            }
          );
        }
      };

      // Fire and forget
      processUrls();
    } catch (error) {
      console.error("Import failed:", error);
      toast.error(
        `Failed to import URLs: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  };

  const handleNewChat = async () => {
    if (!session?.user?.email) return;

    try {
      // Create new chat using context and use returned ID
      const chatId = await createChat("New Chat");

      // Navigate to chat page with folder parameter
      router.push(`/chat/${chatId}?folder=${id}`);
    } catch (error) {
      console.error("❌ Error creating chat:", error);
      toast.error("Failed to create chat");
    }
  };

  return (
    <div className="flex h-screen bg-background">
      <div className="flex-1 flex flex-col">
        <header className="flex h-14 items-center gap-4 px-4">
          {!open && <SidebarTrigger />}
          <div className="ml-auto">
            <ModeToggle />
          </div>
        </header>

        <main className="flex-1 p-8">
          <div className="max-w-6xl mx-auto space-y-8">
            <div className="space-y-4">
              <h1 className="text-3xl font-bold">Folder Contents - {id}</h1>

              <div className="flex gap-4">
                <Button
                  variant="outline"
                  className="flex items-center gap-2"
                  onClick={handleNewChat}
                >
                  <MessageSquare className="h-4 w-4" />
                  New Chat
                </Button>
                {/* Hidden file inputs */}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  className="hidden"
                  multiple
                  accept="*/*"
                />
                <input
                  type="file"
                  ref={folderInputRef}
                  onChange={handleFileChange}
                  className="hidden"
                  multiple
                  {...{ webkitdirectory: "true" }}
                />

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      className="flex items-center gap-2"
                    >
                      <Upload className="h-4 w-4" />
                      Upload
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56">
                    <DropdownMenuItem
                      onClick={(e) => {
                        e.preventDefault();
                        console.log("🖱️ File dropdown clicked");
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
                <Dialog
                  open={isImportDialogOpen}
                  onOpenChange={setIsImportDialogOpen}
                >
                  <DialogTrigger asChild>
                    <Button
                      variant="outline"
                      className="flex items-center gap-2"
                    >
                      <Link className="h-4 w-4" />
                      Import URL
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
                      <Button type="submit" onClick={handleImportUrls}>
                        Import
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Date Added</TableHead>
                    <TableHead>Type</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {documents.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={3}
                        className="text-center text-muted-foreground py-8"
                      >
                        No files uploaded yet
                      </TableCell>
                    </TableRow>
                  ) : (
                    documents.map((doc) => (
                      <TableRow key={doc.id}>
                        <TableCell className="font-medium">
                          {doc.name}
                        </TableCell>
                        <TableCell>
                          {new Date(doc.uploadedAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>{doc.type}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
