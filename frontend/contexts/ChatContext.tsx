"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { chatService, type Chat } from "@/lib/db";

interface ChatContextType {
  chats: Chat[];
  createChat: (title: string) => Promise<string>;
  updateChatTitle: (id: string, title: string) => Promise<void>;
  deleteChat: (id: string) => Promise<void>;
  getChat: (id: string) => Promise<Chat | undefined>;
  loading: boolean;
  refreshChats: () => Promise<void>;
}

const ChatContext = createContext<ChatContextType | null>(null);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const { data: session } = useSession();

  const loadChats = useCallback(async () => {
    if (!session?.user?.email) {
      setChats([]);
      setLoading(false);
      return;
    }

    try {
      const userChats = await chatService.getChats(session.user.email);
      setChats(userChats);
    } catch (error) {
      console.error("Error loading chats:", error);
      setChats([]);
    } finally {
      setLoading(false);
    }
  }, [session?.user?.email]);

  const refreshChats = async () => {
    await loadChats();
  };

  useEffect(() => {
    if (session?.user?.email) {
      loadChats();
    } else {
      setChats([]);
      setLoading(false);
    }
  }, [session?.user?.email, loadChats]);

  const createChat = async (title: string): Promise<string> => {
    if (!session?.user?.email) throw new Error("User not authenticated");

    const chatId = await chatService.createChat(title, session.user.email);
    await loadChats(); // Refresh the list
    return chatId;
  };

  const updateChatTitle = async (id: string, title: string): Promise<void> => {
    if (!session?.user?.email) throw new Error("User not authenticated");

    await chatService.updateChatTitle(id, title);
    await loadChats(); // Refresh the list
  };

  const deleteChat = async (id: string): Promise<void> => {
    if (!session?.user?.email) throw new Error("User not authenticated");

    await chatService.deleteChat(id, session.user.email);
    await loadChats(); // Refresh the list
  };

  const getChat = async (id: string): Promise<Chat | undefined> => {
    if (!session?.user?.email) return undefined;
    return await chatService.getChat(id, session.user.email);
  };

  return (
    <ChatContext.Provider
      value={{
        chats,
        createChat,
        updateChatTitle,
        deleteChat,
        getChat,
        loading,
        refreshChats,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChats() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error("useChats must be used within a ChatProvider");
  }
  return context;
}