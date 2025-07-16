"use client";

import { Folder, Plus, ChevronsLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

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

  return (
    <Sidebar className="group">
      <SidebarHeader className="h-14 flex-row items-center justify-between group-hover:pr-2 transition-all duration-200">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-lg px-2">AI LEARNING</span>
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
            <Collapsible defaultOpen className="group/collapsible">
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
                          // Handle create new chat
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
                  <div className="px-4 py-2 text-sm text-muted-foreground">
                    No chats available
                  </div>
                </SidebarGroupContent>
              </CollapsibleContent>
            </Collapsible>
          </SidebarGroup>

          <SidebarGroup className="p-0">
            <Collapsible defaultOpen className="group/collapsible">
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
                          // Handle create new folder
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
                  <div className="px-4 py-8 text-center">
                    <Folder className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground mb-4">
                      Use folders to organize and chat with groups of files
                    </p>
                    <Button variant="outline" size="sm">
                      New folder
                    </Button>
                  </div>
                </SidebarGroupContent>
              </CollapsibleContent>
            </Collapsible>
          </SidebarGroup>
        </TooltipProvider>
      </SidebarContent>

      <SidebarFooter></SidebarFooter>
    </Sidebar>
  );
}
