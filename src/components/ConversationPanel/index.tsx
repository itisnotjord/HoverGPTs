import { useState, useEffect, useRef } from "react";
import ChatBubble from "./ChatBubble";
import { v4 as uuidv4 } from "uuid";
import { ConversationMessage } from "@/types/conversation";

// --- Configuration ---
const USER_ID = "local-user"; //
const MODEL = "GPT-4o"; // Fixed model selection  

// Helper to assert that window.electron exists
const getElectronAPI = () => {
  if (typeof window === "undefined" || !(window as any).electron) {
    return null;
  }
  return (window as any).electron;
};

export default function ConversationPanel() {
  // Component State
  const [text, setText] = useState<string>("");
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [conversationId, setConversationId] = useState<string>("");
  const [conversations, setConversations] = useState<any[]>([]);
  const [electron, setElectron] = useState<any>(null);
  const [isClient, setIsClient] = useState<boolean>(false);

  // UI/Status State
  const [showConversationList, setShowConversationList] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    setIsClient(true);
    setElectron(getElectronAPI());
  }, []);

  // --- Effects ---

  // Effect to initialize or load conversation ID from localStorage
  useEffect(() => {
    if (!isClient) return;
    
    const savedConversationId = localStorage.getItem("hoverGPT-conversationId");
    if (savedConversationId) {
      setConversationId(savedConversationId);
    } else {
      const newConversationId = uuidv4();
      setConversationId(newConversationId);
      localStorage.setItem("hoverGPT-conversationId", newConversationId);
    }
  }, [isClient]);

  // Effect to load message history when conversationId changes
  useEffect(() => {
    if (!conversationId || !electron || !isClient) return;

    const loadHistory = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const historyFromDb = await electron.getMessages(conversationId);
        const history = historyFromDb.map((item: any) => ({
          userId: USER_ID,
          conversationId: item.ConversationId,
          timestamp: new Date(item.Timestamp).getTime(),
          message: item.Content,
          messageType: item.Role === 'user' ? 'user' : 'ai',
          modelUsed: item.Model,
        }));
        setMessages(history || []);
      } catch (err) {
        console.error("Failed to load conversation history:", err);
        setError("Could not load messages. The backend may be offline.");
      } finally {
        setIsLoading(false);
      }
    };

    loadHistory();
  }, [conversationId, electron, isClient]);
  
  // Effect to scroll to the bottom of the message list
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // --- Data Functions ---

  const saveMessage = async (message: ConversationMessage) => {
    if (!electron) return;
    try {
       const messageToSave = {
        role: message.messageType,
        content: message.message,
        model: message.modelUsed,
      };
      await electron.saveMessage(message.conversationId, messageToSave);
    } catch (err) {
      console.error("Failed to save message:", err);
      setError("Failed to save message. Read-only mode.");
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || isLoading || !electron) return;

    setIsLoading(true);
    const userMessage: ConversationMessage = {
      userId: USER_ID,
      conversationId,
      timestamp: Date.now(),
      message: text,
      messageType: "user",
      modelUsed: MODEL,
    };
    
    setMessages((prev) => [...prev, userMessage]);
    await saveMessage(userMessage);
    setText("");

    try {
      const aiResponseText: string = await electron.runAiProcess(
        text,
        MODEL
      );

      // Parse the AI response - it comes in format: content||model##speed
      const lines = aiResponseText.trim().split('\n');
      let content = '';
      let modelUsed = MODEL;
      
      // Find the content (everything before the || line)
      const modelLineIndex = lines.findIndex(line => line.startsWith('||'));
      if (modelLineIndex > 0) {
        content = lines.slice(0, modelLineIndex).join('\n').trim();
        // Extract model from the || line
        const modelLine = lines[modelLineIndex];
        if (modelLine.startsWith('||')) {
          modelUsed = modelLine.substring(2);
        }
      } else {
        // Fallback if parsing fails
        content = aiResponseText.trim();
      }
      
      const aiMessage: ConversationMessage = {
        userId: USER_ID,
        conversationId,
        timestamp: Date.now(),
        message: content || "No response from AI.",
        messageType: "ai",
        modelUsed: modelUsed,
      };

      setMessages((prev) => [...prev, aiMessage]);
      await saveMessage(aiMessage);

    } catch (err) {
      console.error("Failed to get AI response:", err);
      setError("The AI processor failed to respond.");
    } finally {
      setIsLoading(false);
    }
  };

  // --- Conversation Management Functions ---

  const loadAndShowConversations = async () => {
    if (!electron) return;
    if (showConversationList) {
      setShowConversationList(false);
      return;
    }
    
    setIsLoading(true);
    setError(null);
    try {
      const convosFromDb = await electron.getConversations();
      const convos = convosFromDb.map((c: any) => ({
          id: c.conversationId,
          title: c.title,
          timestamp: new Date(c.lastMessageTimestamp).getTime(),
      }));
      setConversations(convos || []);
      setShowConversationList(true);
    } catch (err) {
      console.error("Failed to load conversations:", err);
      setError("Could not load conversation list.");
    } finally {
      setIsLoading(false);
    }
  };

  const startNewChat = () => {
    const newId = uuidv4();
    setConversationId(newId);
    localStorage.setItem("hoverGPT-conversationId", newId);
    setMessages([]);
    setShowConversationList(false);
  };
  
  const switchConversation = (id: string) => {
    setConversationId(id);
    localStorage.setItem("hoverGPT-conversationId", id);
    setShowConversationList(false);
  };

  // Show loading state during hydration
  if (!isClient) {
    return (
      <div className="h-screen bg-gray-50 flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <p className="text-gray-600 mt-2">Loading...</p>
      </div>
    );
  }

  // Show error if not in Electron environment
  if (!electron) {
    return (
      <div className="h-screen bg-gray-50 flex flex-col items-center justify-center">
        <h1 className="text-2xl font-bold text-red-600">Application Error</h1>
        <p className="text-gray-700 mt-2">This application must be run within Electron.</p>
        <p className="text-gray-500 mt-1">Direct browser access is not supported.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <h1 className="text-xl font-bold text-gray-900">HoverGPT</h1>
          <span className="text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
            {MODEL}
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={loadAndShowConversations}
            className="px-3 py-1 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            {showConversationList ? "Hide" : "History"}
          </button>
          <button
            onClick={startNewChat}
            className="px-3 py-1 text-sm bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
          >
            New Chat
          </button>
        </div>
      </div>

      {/* Conversation List */}
      {showConversationList && (
        <div className="bg-white border-b border-gray-200 max-h-64 overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="p-4 text-center text-gray-500">
              No previous conversations found.
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {conversations.map((convo) => (
                <button
                  key={convo.id}
                  onClick={() => switchConversation(convo.id)}
                  className="w-full p-3 text-left hover:bg-gray-50 transition-colors"
                >
                  <div className="font-medium text-gray-900 truncate">
                    {convo.title || "Untitled Conversation"}
                  </div>
                  <div className="text-sm text-gray-500">
                    {new Date(convo.timestamp).toLocaleDateString()}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 mt-8">
            <p className="text-lg font-medium">Welcome to HoverGPT!</p>
            <p className="text-sm mt-2">Start a conversation to see your screen context.</p>
          </div>
        ) : (
          messages.map((message, index) => (
            <ChatBubble key={index} message={message} type={message.messageType} />
          ))
        )}
        {isLoading && (
          <div className="flex items-center space-x-2 text-gray-500">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
            <span>AI is thinking...</span>
          </div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3">
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <div className="bg-white border-t border-gray-200 p-4">
        <form onSubmit={handleFormSubmit} className="flex space-x-3">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ask about what you see on your screen..."
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!text.trim() || isLoading}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
