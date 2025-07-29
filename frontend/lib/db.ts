import Dexie, { type EntityTable } from 'dexie';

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

const db = new Dexie('AnaraCloneDB') as Dexie & {
  folders: EntityTable<Folder, 'id'>;
  documents: EntityTable<Document, 'id'>;
};

db.version(3).stores({
  folders: 'id, name, createdAt, userId, [id+userId]',
  documents: 'id, name, folderId, type, uploadedAt, userId, [folderId+userId]'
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
        userId
      });
      console.log("✅ Folder added to IndexedDB successfully");
      return folderId;
    } catch (error) {
      console.error("❌ Error creating folder:", error);
      throw error;
    }
  },

  async getFolders(userId: string): Promise<Folder[]> {
    return db.folders.where('userId').equals(userId).toArray();
  },

  async getFolder(id: string, userId: string): Promise<Folder | undefined> {
    return db.folders.where({ id, userId }).first();
  },

  async updateFolder(id: string, updates: Partial<Pick<Folder, 'name'>>): Promise<void> {
    await db.folders.where('id').equals(id).modify(updates);
  },

  async deleteFolder(id: string, userId: string): Promise<void> {
    // Delete folder and all its documents
    await db.transaction('rw', [db.folders, db.documents], async () => {
      await db.folders.where({ id, userId }).delete();
      await db.documents.where({ folderId: id, userId }).delete();
    });
  }
};

// Debug function to clear all data
export const debugService = {
  async clearAllData(): Promise<void> {
    console.log("🧹 Clearing all IndexedDB data...");
    await db.transaction('rw', [db.folders, db.documents], async () => {
      await db.folders.clear();
      await db.documents.clear();
    });
    console.log("✅ All data cleared");
  },

  async getAllData(): Promise<{ folders: Folder[], documents: Document[] }> {
    const folders = await db.folders.toArray();
    const documents = await db.documents.toArray();
    console.log("📊 Current data:", { folders, documents });
    return { folders, documents };
  }
};

export const documentService = {
  async addDocuments(documents: Omit<Document, 'id'>[]): Promise<void> {
    console.log("💾 Adding documents to IndexedDB:", documents.length);
    
    try {
      const docsWithIds = documents.map(doc => ({
        ...doc,
        id: crypto.randomUUID()
      }));
      await db.documents.bulkAdd(docsWithIds);
      console.log("✅ Documents added to IndexedDB successfully");
    } catch (error) {
      console.error("❌ Error adding documents:", error);
      throw error;
    }
  },

  async getDocumentsInFolder(folderId: string, userId: string): Promise<Document[]> {
    return db.documents.where({ folderId, userId }).toArray();
  },

  async deleteDocument(id: string): Promise<void> {
    await db.documents.delete(id);
  }
};