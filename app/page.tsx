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
import { useState } from "react";

export default function Home() {
  const { open } = useSidebar();
  const [importUrls, setImportUrls] = useState([""]);

  const handleUrlChange = (idx: number, value: string) => {
    setImportUrls((prev) => prev.map((url, i) => (i === idx ? value : url)));
  };

  const handleAddUrl = () => {
    setImportUrls((prev) => [...prev, ""]);
  };

  const handleRemoveUrl = (idx: number) => {
    setImportUrls((prev) => prev.filter((_, i) => i !== idx));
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
              <PromptInput className="h-auto">
                <PromptInputTextarea placeholder="Ask your library a question..." />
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
                      size="icon"
                      variant="default"
                      className="size-8 rounded-full"
                    >
                      <ArrowUp className="size-5" />
                    </Button>
                  </PromptInputAction>
                </PromptInputActions>
              </PromptInput>

              <div className="flex justify-center gap-4">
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
                    <DropdownMenuItem>
                      <File className="mr-2 h-4 w-4" />
                      <span>File</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <Folder className="mr-2 h-4 w-4" />
                      <span>Folder</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Dialog>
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
                      <Button type="submit">Import</Button>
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
