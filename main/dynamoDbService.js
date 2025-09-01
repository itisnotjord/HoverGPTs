const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, PutCommand, QueryCommand, ScanCommand } = require("@aws-sdk/lib-dynamodb");

const REGION = "ap-southeast-1"; 
const TABLE_NAME = "HoverGPT-Conversations";

let docClient;

try {
  const ddbClient = new DynamoDBClient({ region: REGION });
  docClient = DynamoDBDocumentClient.from(ddbClient);
  console.log("DynamoDB client initialized successfully.");
} catch (error) {
  console.error("Failed to initialize DynamoDB client:", error);
  docClient = null;
}

const getConversations = async () => {
  if (!docClient) {
    console.error("DynamoDB client not available.");
    return [];
  }
  try {
    const command = new ScanCommand({
      TableName: TABLE_NAME,
      ProjectionExpression: "ConversationId, #ts, Content, #role",
      ExpressionAttributeNames: {
        "#ts": "Timestamp",
        "#role": "Role"
      }
    });
    const response = await docClient.send(command);
    const items = response.Items || [];

    const conversationsMap = new Map();
    items.forEach(item => {
      if (!conversationsMap.has(item.ConversationId)) {
        conversationsMap.set(item.ConversationId, {
          conversationId: item.ConversationId,
          messages: []
        });
      }
      conversationsMap.get(item.ConversationId).messages.push(item);
    });

    const conversationSummaries = Array.from(conversationsMap.values()).map(convo => {
      convo.messages.sort((a, b) => new Date(a.Timestamp) - new Date(b.Timestamp));
      const firstUserMessage = convo.messages.find(m => m.Role === 'user');
      const lastMessageTimestamp = convo.messages.length > 0 ? convo.messages[convo.messages.length - 1].Timestamp : new Date().toISOString();

      return {
        conversationId: convo.conversationId,
        title: firstUserMessage ? firstUserMessage.Content.substring(0, 40) + '...' : 'New Chat',
        lastMessageTimestamp: lastMessageTimestamp
      };
    });

    conversationSummaries.sort((a, b) => new Date(b.lastMessageTimestamp) - new Date(a.lastMessageTimestamp));

    return conversationSummaries;
  } catch (error) {
    console.error("Error getting conversations from DynamoDB:", error);
    return [];
  }
};

const getMessagesForConversation = async (conversationId) => {
  if (!docClient) {
    console.error("DynamoDB client not available.");
    return [];
  }
  if (!conversationId) {
    console.log("No conversationId provided, returning empty array.");
    return [];
  }
  try {
    const command = new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: "ConversationId = :conversationId",
      ExpressionAttributeValues: {
        ":conversationId": conversationId,
      },
    });
    const response = await docClient.send(command);
    console.log(`Retrieved ${response.Items.length} messages from DynamoDB for conversation ${conversationId}.`);
    return response.Items.sort((a, b) => new Date(a.Timestamp) - new Date(b.Timestamp));
  } catch (error) {
    console.error(`Error getting messages for conversation ${conversationId}:`, error);
    return [];
  }
};

const saveMessage = async (conversationId, message) => {
  if (!docClient) {
    console.error("DynamoDB client not available.");
    return;
  }
  const { role, content, model } = message;
  const timestamp = new Date().toISOString();

  const command = new PutCommand({
    TableName: TABLE_NAME,
    Item: {
      ConversationId: conversationId,
      Timestamp: timestamp,
      Role: role,
      Content: content,
      Model: model,
    },
  });

  try {
    await docClient.send(command);
  } catch (error) {
    console.error("Error saving message to DynamoDB:", error);
  }
};

module.exports = {
  saveMessage,
  getMessagesForConversation,
  getConversations,
}; 
