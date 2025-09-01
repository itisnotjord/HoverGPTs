export interface ConversationMessage {
  userId: string;
  conversationId: string;
  timestamp: number;
  message: string;
  modelUsed?: string;
  messageType: 'user' | 'ai';
} 