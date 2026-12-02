import { app, BrowserWindow, dialog, shell } from "electron";
import { spawn } from "node:child_process";
import http from "node:http";
import net from "node:net";
import path from "node:path";

let nextServer;
let serverUrl;

function getAvailablePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close((error) => {
        if (error) reject(error);
        else resolve(port);
      });
    });
  });
}

function isServerReady(port) {
  return new Promise((resolve) => {
    const request = http.get(`http://127.0.0.1:${port}`, (response) => {
      response.resume();
      resolve(response.statusCode < 500);
    });
    request.setTimeout(1000, () => {
      request.destroy();
      resolve(false);
    });
    request.on("error", () => resolve(false));
  });
}

async function waitForServer(port) {
  const deadline = Date.now() + 30000;

  while (Date.now() < deadline) {
    if (nextServer.spawnError) throw nextServer.spawnError;
    if (nextServer.exitCode !== null || nextServer.signalCode !== null) {
      throw new Error("The local Next.js server exited before it became ready.");
    }
    if (await isServerReady(port)) return;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error("The local Next.js server did not start within 30 seconds.");
}

function startNextServer(port) {
  const projectPath = app.getAppPath();
  const serverPath = app.isPackaged
    ? path.join(process.resourcesPath, "app.asar.unpacked", ".next", "standalone", "server.js")
    : path.join(projectPath, "node_modules", "next", "dist", "bin", "next");
  const args = app.isPackaged
    ? [serverPath]
    : [serverPath, "dev", "--hostname", "127.0.0.1", "--port", String(port)];

  nextServer = spawn(process.execPath, args, {
    cwd: app.isPackaged ? path.dirname(serverPath) : projectPath,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: "1",
      HOSTNAME: "127.0.0.1",
      NODE_ENV: app.isPackaged ? "production" : "development",
      PORT: String(port),
    },
    stdio: "inherit",
    windowsHide: true,
  });
  nextServer.spawnError = null;
  nextServer.once("error", (error) => {
    nextServer.spawnError = error;
  });
}

function openExternalUrl(url) {
  try {
    const parsedUrl = new URL(url);
    if (["https:", "http:", "mailto:"].includes(parsedUrl.protocol)) {
      shell.openExternal(url).catch((error) => console.error("Could not open external URL:", error));
    }
  } catch (error) {
    console.error("Could not open external URL:", error);
  }
}

async function createWindow() {
  const window = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 960,
    minHeight: 640,
    title: "BizGrow ERP",
    icon: app.isPackaged
      ? path.join(process.resourcesPath, "app.asar.unpacked", "assets", "bizgrow.ico")
      : path.join(app.getAppPath(), "assets", "bizgrow.ico"),
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  const appOrigin = new URL(serverUrl).origin;

  window.webContents.setWindowOpenHandler(({ url }) => {
    openExternalUrl(url);
    return { action: "deny" };
  });
  window.webContents.on("will-navigate", (event, url) => {
    if (new URL(url).origin !== appOrigin) {
      event.preventDefault();
      openExternalUrl(url);
    }
  });

  await window.loadURL(serverUrl);
}

app.whenReady().then(async () => {
  try {
    const port = await getAvailablePort();
    serverUrl = `http://127.0.0.1:${port}`;
    startNextServer(port);
    await waitForServer(port);
    await createWindow();
  } catch (error) {
    console.error("Could not start BizGrow ERP:", error);
    await dialog.showMessageBox({
      type: "error",
      title: "BizGrow ERP could not start",
      message: "The desktop app could not start its local web server.",
      detail: error.message,
    });
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0 && serverUrl) {
    createWindow().catch((error) => console.error("Could not open BizGrow ERP:", error));
  }
});

app.on("before-quit", () => {
  if (nextServer && nextServer.exitCode === null) nextServer.kill();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
