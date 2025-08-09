import Dexie, { type EntityTable } from "dexie";

export interface Folder {
  id: string;
  name: string;
  createdAt: string; // ISO string instead of Date
  userId: string;
}

export interface Document {
  id: string;
  name: string;
  folderId: string;
  type: string;
  size?: number;
  uploadedAt: string; // ISO string instead of Date
  userId: string;
}

export interface Chat {
  id: string;
  title: string;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
  userId: string;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string; // ISO string
  userId: string;
}

export interface ChatSettings {
  id: string;
  chatId: string;
  userId: string;
  responseLength: string; // "250" | "500" | "1000"
  webSearchEnabled: boolean;
  selectedFolder: string;
  updatedAt: string; // ISO string
}

const db = new Dexie("AnaraCloneDB") as Dexie & {
  folders: EntityTable<Folder, "id">;
  documents: EntityTable<Document, "id">;
  chats: EntityTable<Chat, "id">;
  chatMessages: EntityTable<ChatMessage, "id">;
  chatSettings: EntityTable<ChatSettings, "id">;
};

db.version(5).stores({
  folders: "id, name, createdAt, userId, [id+userId]",
  documents: "id, name, folderId, type, uploadedAt, userId, [folderId+userId]",
  chats: "id, title, createdAt, updatedAt, userId, [userId+createdAt]",
  chatMessages: "id, chatId, role, createdAt, userId, [chatId+createdAt]",
  chatSettings: "id, chatId, userId, [chatId+userId]",
});

export { db };

// Helper functions
export const folderService = {
  async createFolder(name: string, userId: string): Promise<string> {
    const folderId = crypto.randomUUID();
    console.log("🗂️ Creating folder in DB:", { folderId, name, userId });

    try {
      await db.folders.add({
        id: folderId,
        name,
        createdAt: new Date().toISOString(),
        userId,
      });
      console.log("✅ Folder added to IndexedDB successfully");
      return folderId;
    } catch (error) {
      console.error("❌ Error creating folder:", error);
      throw error;
    }
  },

  async getFolders(userId: string): Promise<Folder[]> {
    return db.folders.where("userId").equals(userId).toArray();
  },

  async getFolder(id: string, userId: string): Promise<Folder | undefined> {
    return db.folders.where({ id, userId }).first();
  },

  async updateFolder(
    id: string,
    updates: Partial<Pick<Folder, "name">>
  ): Promise<void> {
    await db.folders.where("id").equals(id).modify(updates);
  },

  async deleteFolder(id: string, userId: string): Promise<void> {
    // Delete folder and all its documents
    await db.transaction("rw", [db.folders, db.documents], async () => {
      await db.folders.where({ id, userId }).delete();
      await db.documents.where({ folderId: id, userId }).delete();
    });
  },
};

// Debug function to clear all data
export const debugService = {
  async clearAllData(): Promise<void> {
    console.log("🧹 Clearing all IndexedDB data...");
    await db.transaction("rw", [db.folders, db.documents], async () => {
      await db.folders.clear();
      await db.documents.clear();
    });
    console.log("✅ All data cleared");
  },

  async getAllData(): Promise<{ folders: Folder[]; documents: Document[] }> {
    const folders = await db.folders.toArray();
    const documents = await db.documents.toArray();
    console.log("📊 Current data:", { folders, documents });
    return { folders, documents };
  },
};

export const documentService = {
  async addDocuments(documents: Omit<Document, "id">[]): Promise<void> {
    console.log("💾 Adding documents to IndexedDB:", documents.length);

    try {
      const docsWithIds = documents.map((doc) => ({
        ...doc,
        id: crypto.randomUUID(),
      }));
      await db.documents.bulkAdd(docsWithIds);
      console.log("✅ Documents added to IndexedDB successfully");
    } catch (error) {
      console.error("❌ Error adding documents:", error);
      throw error;
    }
  },

  async getDocumentsInFolder(
    folderId: string,
    userId: string
  ): Promise<Document[]> {
    return db.documents.where({ folderId, userId }).toArray();
  },

  async deleteDocument(id: string): Promise<void> {
    await db.documents.delete(id);
  },
};

export const chatService = {
  async createChat(title: string | undefined, userId: string): Promise<string> {
    const chatId = crypto.randomUUID();
    const now = new Date().toISOString();
    const finalTitle = chatId; // Title equals the chat ID

    console.log("💬 Creating chat in DB:", {
      chatId,
      title: finalTitle,
      userId,
    });

    try {
      await db.chats.add({
        id: chatId,
        title: finalTitle,
        createdAt: now,
        updatedAt: now,
        userId,
      });
      console.log("✅ Chat created in IndexedDB successfully");
      return chatId;
    } catch (error) {
      console.error("❌ Error creating chat:", error);
      throw error;
    }
  },

  async getChats(userId: string): Promise<Chat[]> {
    return db.chats
      .where("userId")
      .equals(userId)
      .reverse()
      .sortBy("updatedAt");
  },

  async getChat(id: string, userId: string): Promise<Chat | undefined> {
    return db.chats.where({ id, userId }).first();
  },

  async updateChatTitle(id: string, title: string): Promise<void> {
    await db.chats.where("id").equals(id).modify({
      title,
      updatedAt: new Date().toISOString(),
    });
  },

  async deleteChat(id: string, userId: string): Promise<void> {
    await db.transaction("rw", [db.chats, db.chatMessages], async () => {
      await db.chats.where({ id, userId }).delete();
      await db.chatMessages.where({ chatId: id, userId }).delete();
    });
  },
};

export const messageService = {
  async addMessage(message: Omit<ChatMessage, "id">): Promise<string> {
    const messageId = crypto.randomUUID();
    const messageWithId = {
      ...message,
      id: messageId,
    };

    try {
      await db.chatMessages.add(messageWithId);

      // Update chat's updatedAt timestamp
      await db.chats.where("id").equals(message.chatId).modify({
        updatedAt: message.createdAt,
      });

      return messageId;
    } catch (error) {
      console.error("❌ Error adding message:", error);
      throw error;
    }
  },

  async getMessages(chatId: string, userId: string): Promise<ChatMessage[]> {
    return db.chatMessages.where({ chatId, userId }).sortBy("createdAt");
  },

  async updateMessage(id: string, content: string): Promise<void> {
    await db.chatMessages.where("id").equals(id).modify({ content });
  },

  async deleteMessage(id: string): Promise<void> {
    await db.chatMessages.delete(id);
  },
};

export const chatSettingsService = {
  async getSettings(chatId: string, userId: string): Promise<ChatSettings> {
    const existing = await db.chatSettings.where({ chatId, userId }).first();
    if (existing) return existing;
    const id = crypto.randomUUID();
    const defaults: ChatSettings = {
      id,
      chatId,
      userId,
      responseLength: "250",
      webSearchEnabled: false,
      selectedFolder: "",
      updatedAt: new Date().toISOString(),
    };
    await db.chatSettings.add(defaults);
    return defaults;
  },

  async updateSettings(
    chatId: string,
    userId: string,
    updates: Partial<
      Pick<
        ChatSettings,
        "responseLength" | "webSearchEnabled" | "selectedFolder"
      >
    >
  ): Promise<void> {
    const current = await db.chatSettings.where({ chatId, userId }).first();
    if (!current) {
      await this.getSettings(chatId, userId);
    }
    await db.chatSettings
      .where({ chatId, userId })
      .modify({ ...updates, updatedAt: new Date().toISOString() });
  },
};
