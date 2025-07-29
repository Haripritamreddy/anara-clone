"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useSession } from 'next-auth/react';
import { folderService, type Folder } from '@/lib/db';
import { getJWTToken } from '@/lib/auth';

interface FolderContextType {
  folders: Folder[];
  loading: boolean;
  refreshFolders: () => Promise<void>;
  createFolder: (name: string) => Promise<string>;
  updateFolder: (id: string, name: string) => Promise<void>;
  deleteFolder: (id: string) => Promise<void>;
}

const FolderContext = createContext<FolderContextType | undefined>(undefined);

export function FolderProvider({ children }: { children: ReactNode }) {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(false);
  const { data: session } = useSession();

  const refreshFolders = async () => {
    if (!session?.user?.email) {
      setFolders([]);
      return;
    }

    try {
      setLoading(true);
      const userFolders = await folderService.getFolders(session.user.email);
      setFolders(userFolders);
    } catch (error) {
      console.error("❌ Error loading folders:", error);
    } finally {
      setLoading(false);
    }
  };

  const createFolder = async (name: string): Promise<string> => {
    if (!session?.user?.email) {
      throw new Error("User not authenticated");
    }

    try {
      const folderId = await folderService.createFolder(name, session.user.email);
      await refreshFolders(); // Refresh the folder list
      return folderId;
    } catch (error) {
      console.error("❌ Error creating folder:", error);
      throw error;
    }
  };

  const updateFolder = async (id: string, name: string): Promise<void> => {
    if (!session?.user?.email) {
      throw new Error("User not authenticated");
    }

    try {
      await folderService.updateFolder(id, { name });
      await refreshFolders(); // Refresh the folder list
    } catch (error) {
      console.error("❌ Error updating folder:", error);
      throw error;
    }
  };

  const deleteFolder = async (id: string): Promise<void> => {
    if (!session?.user?.email) {
      throw new Error("User not authenticated");
    }

    try {
      // 1. IMMEDIATE: Delete from IndexedDB for instant UI update
      await folderService.deleteFolder(id, session.user.email);
      console.log("⚡ Folder deleted from IndexedDB (immediate)");

      // 2. IMMEDIATE: Update UI state
      await refreshFolders();
      console.log("⚡ UI updated immediately");

      // 3. BACKGROUND: Delete from Pinecone (don't await - fire and forget)
      const cleanupPinecone = async () => {
        try {
          const jwtToken = await getJWTToken();
          if (!jwtToken) {
            console.error("❌ Failed to get authentication token for Pinecone cleanup");
            return;
          }

          const response = await fetch(`http://localhost:8000/folders/${id}`, {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${jwtToken}`,
            },
          });

          if (!response.ok) {
            console.error("❌ Failed to delete folder from Pinecone backend");
            return;
          }

          console.log("✅ Folder vectors deleted from Pinecone (background)");
        } catch (error) {
          console.error("❌ Background Pinecone cleanup failed:", error);
          // In production, you might want to queue this for retry
        }
      };

      // Fire and forget - don't block UI
      cleanupPinecone();

    } catch (error) {
      console.error("❌ Error deleting folder:", error);
      throw error;
    }
  };

  // Load folders when session changes
  useEffect(() => {
    refreshFolders();
  }, [session?.user?.email]); // eslint-disable-line react-hooks/exhaustive-deps

  const value = {
    folders,
    loading,
    refreshFolders,
    createFolder,
    updateFolder,
    deleteFolder,
  };

  return (
    <FolderContext.Provider value={value}>
      {children}
    </FolderContext.Provider>
  );
}

export function useFolders() {
  const context = useContext(FolderContext);
  if (context === undefined) {
    throw new Error('useFolders must be used within a FolderProvider');
  }
  return context;
}