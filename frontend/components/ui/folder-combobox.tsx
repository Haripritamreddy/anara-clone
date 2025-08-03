"use client"

import * as React from "react"
import { CheckIcon, ChevronsUpDownIcon, Folder } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { useFolders } from "@/contexts/FolderContext"

interface FolderComboboxProps {
  value?: string
  onValueChange?: (value: string) => void
  placeholder?: string
  className?: string
}

export function FolderCombobox({
  value,
  onValueChange,
  placeholder = "Select folder...",
  className
}: FolderComboboxProps) {
  const [open, setOpen] = React.useState(false)
  const { folders } = useFolders()

  const selectedFolder = value 
    ? folders.find((folder) => folder.id === value)
    : null

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn("w-[200px] justify-between border-none shadow-none text-xs text-muted-foreground focus:ring-0", className)}
        >
          {selectedFolder ? (
            <div className="flex items-center gap-2">
              <Folder className="h-3 w-3" />
              <span className="truncate">{selectedFolder.name}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Folder className="h-3 w-3" />
              <span>{placeholder}</span>
            </div>
          )}
          <ChevronsUpDownIcon className="ml-2 h-3 w-3 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-0">
        <Command>
          <CommandInput placeholder="Search folders..." />
          <CommandList>
            <CommandEmpty>No folders found.</CommandEmpty>
            <CommandGroup>
              {folders.map((folder) => (
                <CommandItem
                  key={folder.id}
                  value={folder.id}
                  onSelect={(currentValue) => {
                    onValueChange?.(currentValue === value ? "" : currentValue)
                    setOpen(false)
                  }}
                >
                  <CheckIcon
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === folder.id ? "opacity-100" : "opacity-0"
                    )}
                  />
                  <Folder className="mr-2 h-4 w-4" />
                  {folder.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}