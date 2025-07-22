"use client";

import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Link, File, Folder, MessageSquare } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { use } from "react";

export default function FolderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { open } = useSidebar();
  const { id } = use(params);

  const sampleData = [
    { name: "Document.pdf", dateAdded: "2024-01-15", type: "PDF" },
    { name: "Presentation.pptx", dateAdded: "2024-01-14", type: "PowerPoint" },
    { name: "Spreadsheet.xlsx", dateAdded: "2024-01-13", type: "Excel" },
  ];

  return (
    <div className="flex h-screen bg-background">
      <div className="flex-1 flex flex-col">
        <header className="flex h-14 items-center gap-4 px-4">
          {!open && <SidebarTrigger />}
        </header>

        <main className="flex-1 p-8">
          <div className="max-w-6xl mx-auto space-y-8">
            <div className="space-y-4">
              <h1 className="text-3xl font-bold">Folder Contents - {id}</h1>

              <div className="flex gap-4">
                <Button variant="outline" className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" />
                  New Chat
                </Button>
                <Button variant="outline" className="flex items-center gap-2">
                  <File className="h-4 w-4" />
                  Upload File
                </Button>
                <Button variant="outline" className="flex items-center gap-2">
                  <Folder className="h-4 w-4" />
                  Upload Folder
                </Button>
                <Button variant="outline" className="flex items-center gap-2">
                  <Link className="h-4 w-4" />
                  Import URL
                </Button>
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
                  {sampleData.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={3}
                        className="text-center text-muted-foreground py-8"
                      >
                        No files uploaded yet
                      </TableCell>
                    </TableRow>
                  ) : (
                    sampleData.map((item, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">
                          {item.name}
                        </TableCell>
                        <TableCell>{item.dateAdded}</TableCell>
                        <TableCell>{item.type}</TableCell>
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
