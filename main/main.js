// boots up electron app
// creates main browser app
// loads react 

const { app, BrowserWindow, process, globalShortcut, ipcMain, screen } = require("electron"); // ipc -> ipcMain to listen for events from renderer  (ipcrenderer)
const serve = require("electron-serve");
var os = require("os");
const path = require("path");
const { desktopCapturer } = require("electron");
const screenshot = require("screenshot-desktop");
const { saveMessage, getMessagesForConversation, getConversations } = require("./dynamoDbService");
const { spawn } = require("node:child_process");

// take screenshot of user's entire desktop
async function getScreenContext() { 
  try {
    const imgPath = path.join(os.tmpdir(), "context_image.png"); // Save in the OS's temporary directory [node.js function]
    await screenshot({ filename: imgPath }); // awaits for imgPath
    return imgPath; // Return the file path
  } catch (error) {
    console.error("Error capturing the screen: ", error);
    return null;
  }
}

const appServe = app.isPackaged
  ? serve({
      directory: path.join(__dirname, "../out"),
    })
  : null;

const createWindow = () => {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  
  let devServerPort = 3000;
  let retryCount = 0;
  const maxRetries = 20;
  const retryDelay = 1000; 

  const win = new BrowserWindow({
    width: 400,
    height: 600,
    x: 0,
    y: height, 
    frame: false,
    transparent: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: true,
    },
  });

  const loadDevURL = () => {
    win.loadURL(`http://localhost:${devServerPort}`); 
  };

  if (app.isPackaged) {
    appServe(win).then(() => {
      win.loadURL("app://-");
    });
  } else {
    // Wait for Next.js to be ready before trying to connect
    const tryConnect = () => {
      if (retryCount >= maxRetries) {
        console.error("Failed to connect to development server after maximum retries");
        return;
      }

      loadDevURL();
      retryCount++;
    };

    // Start trying to connect after a short delay
    setTimeout(tryConnect, 2000);

    win.webContents.on("did-fail-load", (e, code, desc) => {
      console.log(`Failed to load URL: ${code} - ${desc}`);
      
      if (code === -6 && retryCount < maxRetries) { // ERR_CONNECTION_REFUSED
        console.log(`Port ${devServerPort} unreachable, retrying in ${retryDelay}ms... (attempt ${retryCount + 1}/${maxRetries})`);
        setTimeout(() => {
          tryConnect();
        }, retryDelay);
      } else if (retryCount >= maxRetries) {
        console.error("Maximum retry attempts reached. Please ensure Next.js is running.");
      }
    });

    // Handle successful load
    win.webContents.on("did-finish-load", () => {
      console.log(`Successfully connected to development server on port ${devServerPort}`);
      retryCount = 0; // Reset retry count on success
    });
  }
};

app.on("ready", async () => {
  createWindow();
  isWindowOpen = true;
});

app.on("ready", () => {
  globalShortcut.register("Alt+X", () => {
    if (isWindowOpen) {
      BrowserWindow.getFocusedWindow().close();
      isWindowOpen = false;
    } else {
      createWindow();
      isWindowOpen = true;
    }
  });
});

app.on("window-all-closed", () => {
  if (process?.platform !== "darwin") {
    // app.quit();
  }
});

// IPC handlers for DynamoDB
ipcMain.handle("get-conversations", async (event) => {
  return await getConversations();
});

ipcMain.handle("get-messages", async (event, conversationId) => {
  return await getMessagesForConversation(conversationId);
});

ipcMain.handle("save-message", async (event, { conversationId, message }) => {
  await saveMessage(conversationId, message);
});

const pythonPath = "/opt/anaconda3/envs/myenv/bin/python3";

ipcMain.on("processQuery", async (event, args) => {
  console.log("Received message: ", args);
  const imagePath = await getScreenContext();
  const childPython = spawn(pythonPath, ["ai_processor.py", args, imagePath]); // send image context as an additional argument

  childPython.stdout.on("data", (data) => {
    console.log("Received data from python: ", data.toString());
    event.reply("streamResponse", String(data));
  });

  childPython.stdout.on("end", (data) => {
    console.log("Finished executing python script");
    event.reply("endTokens");
    childPython.kill();
  });

  childPython.stderr.on("data", (data) => {
    console.error("Error from python: ", data.toString());
  });
});

ipcMain.on("getCpuUsage", (event, args) => {
  const result = {
    cpus: os.cpus(),
    total_mem: os.totalmem(),
    free_mem: os.freemem(),
    used_mem: os.totalmem() - os.freemem(),
    cpu_usage: (os.loadavg()[0] / os.cpus().length) * 100,
  };
  event.reply("receiveCpuUsage", JSON.stringify(result));
});

ipcMain.handle('run-ai-process', async (event, query, model) => {
  console.log(`run-ai-process called with query: "${query}", model: "${model}"`);
  return new Promise(async (resolve, reject) => {
    try {
      console.log("Capturing screen...");
      const imagePath = await getScreenContext(); // Fix: await the async function
      console.log("Screen captured at:", imagePath);
      
      if (!imagePath) {
        console.error("Failed to capture screen");
        reject("Failed to capture screen");
        return;
      }
      
      const command = `${model}||${query}`;
      console.log("Spawning Python process with command:", command);
      console.log("Image path:", imagePath);
      
      const childPython = spawn(pythonPath, ["ai_processor.py", command, imagePath]);

      let fullResponse = "";
      
      childPython.stdout.on("data", (data) => {
        console.log("Python stdout:", data.toString());
        fullResponse += data.toString();
      });

      childPython.stdout.on("end", () => {
        console.log("Finished executing python script, response:", fullResponse);
        resolve(fullResponse);
        childPython.kill();
      });

      childPython.stderr.on("data", (data) => {
        console.error("Python stderr:", data.toString());
        reject(data.toString());
      });

      childPython.on("error", (error) => {
        console.error("Python process error:", error);
        reject(error.toString());
      });
    } catch (error) {
      console.error("Error in run-ai-process:", error);
      reject(error.toString());
    }
  });
});

