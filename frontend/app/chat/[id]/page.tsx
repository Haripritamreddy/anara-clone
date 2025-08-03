"use client";

import { useChat } from "@ai-sdk/react";
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ArrowUp, Globe } from "lucide-react";
import {
  ChatContainerContent,
  ChatContainerRoot,
} from "@/components/ui/chat-container";
import { Markdown } from "@/components/ui/markdown";
import {
  Message,
  MessageAvatar,
  MessageContent,
} from "@/components/ui/message";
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
import { FolderCombobox } from "@/components/ui/folder-combobox";
import { ScrollButton } from "@/components/ui/scroll-button";
import { use, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { messageService, chatService, type Chat } from "@/lib/db";
import { useState } from "react";
import { useChats } from "@/contexts/ChatContext";
import { cn } from "@/lib/utils";

export default function ChatPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { open } = useSidebar();
  const { id } = use(params);
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const [chat, setChat] = useState<Chat | null>(null);
  const { refreshChats } = useChats();
  const [selectedFolder, setSelectedFolder] = useState("");
  const [webSearchEnabled, setWebSearchEnabled] = useState(false);
  const { messages, input, handleInputChange, handleSubmit, setMessages } = useChat({
    onFinish: async (message) => {
      // Save assistant message to IndexedDB
      if (session?.user?.email) {
        await messageService.addMessage({
          chatId: id,
          role: "assistant",
          content: message.content,
          createdAt: new Date().toISOString(),
          userId: session.user.email,
        });
        // Refresh chats to update updatedAt timestamp
        refreshChats();
      }
    },
  });

  // Load chat and existing messages from IndexedDB when component mounts
  useEffect(() => {
    const loadChatAndMessages = async () => {
      if (!session?.user?.email) return;
      
      try {
        // Load chat info
        const chatData = await chatService.getChat(id, session.user.email);
        setChat(chatData || null);
        
        // Load messages
        const chatMessages = await messageService.getMessages(id, session.user.email);
        // Convert IndexedDB messages to useChat format
        const formattedMessages = chatMessages.map(msg => ({
          id: msg.id,
          role: msg.role as "user" | "assistant",
          content: msg.content,
        }));
        setMessages(formattedMessages);
        
        // If there's only one user message and no assistant response, trigger AI response
        if (formattedMessages.length === 1 && formattedMessages[0].role === "user") {
          // Trigger AI response by calling the API directly
          setTimeout(async () => {
            try {
              const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  messages: formattedMessages,
                }),
              });
              
              if (response.ok && response.body) {
                const reader = response.body.getReader();
                const decoder = new TextDecoder();
                let aiResponse = '';
                
                while (true) {
                  const { done, value } = await reader.read();
                  if (done) break;
                  
                  const chunk = decoder.decode(value);
                  const lines = chunk.split('\n');
                  
                  for (const line of lines) {
                    if (line.startsWith('0:')) {
                      try {
                        const data = JSON.parse(line.slice(2));
                        if (data && typeof data === 'string') {
                          aiResponse += data;
                          // Update messages with streaming response
                          setMessages(prev => {
                            const lastMessage = prev[prev.length - 1];
                            if (lastMessage && lastMessage.role === 'assistant') {
                              return prev.map((msg, idx) => 
                                idx === prev.length - 1 
                                  ? { ...msg, content: aiResponse }
                                  : msg
                              );
                            } else {
                              return [...prev, {
                                id: `ai-${Date.now()}`,
                                role: 'assistant' as const,
                                content: aiResponse,
                              }];
                            }
                          });
                        }
                      } catch {
                        // Ignore parsing errors for streaming data
                      }
                    }
                  }
                }
                
                // Save the complete AI response to IndexedDB
                if (aiResponse.trim()) {
                  await messageService.addMessage({
                    chatId: id,
                    role: "assistant",
                    content: aiResponse,
                    createdAt: new Date().toISOString(),
                    userId: session.user!.email!,
                  });
                }
              }
            } catch {
                  }
          }, 100);
        }
      } catch {
      }
    };

    loadChatAndMessages();
  }, [id, session?.user?.email, session?.user, setMessages]);

  // Set folder from URL parameter
  useEffect(() => {
    const folderParam = searchParams.get('folder');
    if (folderParam) {
      setSelectedFolder(folderParam);
    }
  }, [searchParams]);

  const handleChatSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (!input.trim() || !session?.user?.email) return;
    
    // Save user message to IndexedDB
    await messageService.addMessage({
      chatId: id,
      role: "user",
      content: input,
      createdAt: new Date().toISOString(),
      userId: session.user.email,
    });
    
    // Refresh chats to update updatedAt timestamp
    refreshChats();
    
    // Handle the submission with AI
    handleSubmit(e);
  };

  if (!session) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div>Please sign in to access chat.</div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background">
      <div className="flex-1 flex flex-col">
        <header className="flex h-14 items-center gap-4 px-4 border-b flex-shrink-0">
          {!open && <SidebarTrigger />}
          <div className="flex-1">
            <h1 className="text-lg font-semibold">
              {chat?.title || "New Chat"}
            </h1>
          </div>
        </header>

        <ChatContainerRoot className="flex-1">
          <ChatContainerContent className="space-y-4 p-4">
            <div className="flex justify-center">
              <div className="w-full max-w-4xl space-y-4">
                {messages.length === 0 ? (
                  <div className="flex items-center justify-center h-32 text-muted-foreground">
                    <div>Start a conversation...</div>
                  </div>
                ) : (
                  messages.map((message) => {
                    const isAssistant = message.role === "assistant";

                    return (
                      <Message
                        key={message.id}
                        className={
                          message.role === "user" ? "justify-end" : "justify-start"
                        }
                      >
                        {isAssistant && (
                          <MessageAvatar
                            src="/avatars/ai.png"
                            alt="AI Assistant"
                            fallback="AI"
                          />
                        )}
                        <div className="max-w-[85%] flex-1 sm:max-w-[75%]">
                          {isAssistant ? (
                            <div className="bg-secondary text-foreground prose rounded-lg p-3">
                              <Markdown>{message.content}</Markdown>
                            </div>
                          ) : (
                            <MessageContent className="bg-primary text-primary-foreground">
                              {message.content}
                            </MessageContent>
                          )}
                        </div>
                      </Message>
                    );
                  })
                )}
              </div>
            </div>
          </ChatContainerContent>
          <ScrollButton className="absolute bottom-20 right-4" />
        </ChatContainerRoot>
        
        <div className="p-4 flex-shrink-0">
          <div className="flex justify-center">
            <div className="w-full max-w-4xl">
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
                    value={input}
                    onChange={handleInputChange}
                    placeholder="Ask a question..."
                  />
                  <PromptInputActions className="justify-between">
                    <div className="flex items-center gap-2">
                      <PromptInputAction tooltip="Set response length">
                        <Select defaultValue="250">
                          <SelectTrigger className="w-auto border-none shadow-none text-xs text-muted-foreground focus:ring-0">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="250">250 tokens</SelectItem>
                            <SelectItem value="500">500 tokens</SelectItem>
                            <SelectItem value="1000">1000 tokens</SelectItem>
                          </SelectContent>
                        </Select>
                      </PromptInputAction>
                      <PromptInputAction tooltip="Select folder to search">
                        <FolderCombobox
                          value={selectedFolder}
                          onValueChange={setSelectedFolder}
                          placeholder="Select folder..."
                          className="w-auto"
                        />
                      </PromptInputAction>
                      <PromptInputAction tooltip={webSearchEnabled ? "Disable web search" : "Enable web search"}>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setWebSearchEnabled(!webSearchEnabled)}
                          className={cn(
                            "h-auto p-1 text-xs",
                            webSearchEnabled 
                              ? "text-primary bg-primary/10" 
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          <Globe className="h-4 w-4" />
                        </Button>
                      </PromptInputAction>
                    </div>
                    <PromptInputAction tooltip="Send message">
                      <Button
                        type="submit"
                        size="icon"
                        variant="default"
                        className="size-8 rounded-full"
                        disabled={!input.trim()}
                      >
                        <ArrowUp className="size-5" />
                      </Button>
                    </PromptInputAction>
                  </PromptInputActions>
                </PromptInput>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}