// runs when createWindow is called, exposes IPC  to renderer via contextBridge
// renderer process
// bridge between frontend and electron 
const { contextBridge, ipcRenderer } = require("electron"); // safely exposes api from main to renderer

contextBridge.exposeInMainWorld("electron", {
  runAiProcess: (query, model) => ipcRenderer.invoke('run-ai-process', query, model),
  getConversations: () => ipcRenderer.invoke('get-conversations'),
  getMessages: (conversationId) => ipcRenderer.invoke('get-messages', conversationId),
  saveMessage: (conversationId, message) => ipcRenderer.invoke('save-message', { conversationId, message }),
  on: (channel, callback) => {
    // Whitelist channels 
    const validChannels = ["streamResponse", "endTokens", "receiveCpuUsage"];
    if (validChannels.includes(channel)) {  
      const newCallback = (_, data) => callback(data);
      ipcRenderer.on(channel, newCallback);
      return () => {
        ipcRenderer.removeListener(channel, newCallback);
      };  
    }
  },
  removeAllListeners: (channel) => {
    ipcRenderer.removeAllListeners(channel);
  }
});
