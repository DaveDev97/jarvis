// Electron main: avvia il backend FastAPI e carica il frontend.
const { app, BrowserWindow } = require("electron");
const { spawn } = require("child_process");
const path = require("path");
const http = require("http");

const ROOT = path.resolve(__dirname, "..", ".."); // jarvis/
const BACKEND_DIR = path.join(ROOT, "backend");
const VENV_PY = path.join(BACKEND_DIR, ".venv", "Scripts", "python.exe");
const DEV_URL = process.env.VITE_DEV_SERVER_URL;

let backendProc = null;
let win = null;

function startBackend() {
  const py = require("fs").existsSync(VENV_PY) ? VENV_PY : "python";
  backendProc = spawn(
    py,
    ["-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"],
    { cwd: BACKEND_DIR, stdio: "inherit" }
  );
  backendProc.on("error", (e) => console.error("Backend error:", e));
}

function waitForBackend(retries = 40) {
  return new Promise((resolve) => {
    const tryOnce = (n) => {
      http
        .get("http://127.0.0.1:8000/api/health", (res) => {
          res.resume();
          resolve(true);
        })
        .on("error", () => {
          if (n <= 0) return resolve(false);
          setTimeout(() => tryOnce(n - 1), 500);
        });
    };
    tryOnce(retries);
  });
}

async function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 820,
    backgroundColor: "#04090c",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
    },
  });

  if (DEV_URL) {
    await win.loadURL(DEV_URL);
  } else {
    await win.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }
}

app.whenReady().then(async () => {
  startBackend();
  await waitForBackend();
  await createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (backendProc) backendProc.kill();
  if (process.platform !== "darwin") app.quit();
});

app.on("before-quit", () => {
  if (backendProc) backendProc.kill();
});
