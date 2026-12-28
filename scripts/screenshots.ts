import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";

const site = process.env.SITE_URL ?? "http://localhost:5173";
const chromePath =
  process.env.CHROME_PATH ??
  (process.platform === "darwin"
    ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
    : "google-chrome");
const output = path.resolve("build/screenshots");
const sizes = [
  { name: "desktop", width: 1280, height: 800, mobile: false },
  { name: "mobile", width: 360, height: 800, mobile: true },
];
const themes = ["light", "dark"];
const pages = process.argv.length > 2 ? process.argv.slice(2) : ["/"];

type Reply = { id?: number; method?: string; result?: unknown; error?: { message: string } };

const profile = await mkdtemp(path.join(tmpdir(), "android254-screenshots-"));
const chrome = spawn(
  chromePath,
  ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"],
  { stdio: ["ignore", "ignore", "pipe"] },
);

async function browserAddress(): Promise<string> {
  const started = (async () => {
    for await (const line of createInterface({ input: chrome.stderr })) {
      const address = /DevTools listening on (ws:\S+)/.exec(line)?.[1];
      if (address) return address;
    }
    throw new Error("Chrome closed before it was ready.");
  })();
  const failed = once(chrome, "error").then(() => {
    throw new Error(`Couldn't start Chrome at ${chromePath}. Set CHROME_PATH.`);
  });
  return Promise.race([started, failed]);
}

async function connect(address: string) {
  const socket = new WebSocket(address);
  await once(socket, "open");
  let lastId = 0;
  const waiting = new Map<number, (reply: Reply) => void>();
  const events = new Map<string, () => void>();
  socket.addEventListener("message", ({ data }) => {
    const reply = JSON.parse(String(data)) as Reply;
    if (reply.id) waiting.get(reply.id)?.(reply);
    else if (reply.method) events.get(reply.method)?.();
  });
  return {
    close: () => socket.close(),
    event: (method: string) =>
      new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`${method} took too long.`)), 20_000);
        events.set(method, () => {
          clearTimeout(timer);
          resolve();
        });
      }),
    send: <Result>(method: string, params: object = {}) =>
      new Promise<Result>((resolve, reject) => {
        const id = ++lastId;
        waiting.set(id, ({ result, error }) => {
          waiting.delete(id);
          if (error) reject(new Error(`${method}: ${error.message}`));
          else resolve(result as Result);
        });
        socket.send(JSON.stringify({ id, method, params }));
      }),
  };
}

async function capture(debuggerHost: string, page: string) {
  const url = new URL(page, site).href;
  const response = await fetch(url).catch(() => {
    throw new Error(`Couldn't open ${url}. Is the site running?`);
  });
  if (response.status !== 200) throw new Error(`${url} returned ${response.status}.`);

  const created = await fetch(`http://${debuggerHost}/json/new?about:blank`, { method: "PUT" });
  const { webSocketDebuggerUrl } = (await created.json()) as { webSocketDebuggerUrl: string };
  const tab = await connect(webSocketDebuggerUrl);
  const name = page.replace(/^\/+|\/+$/g, "").replaceAll("/", "-") || "home";
  await tab.send("Page.enable");

  for (const { name: size, ...screen } of sizes) {
    for (const theme of themes) {
      await tab.send("Emulation.setDeviceMetricsOverride", { ...screen, deviceScaleFactor: 2 });
      await tab.send("Emulation.setEmulatedMedia", {
        features: [
          { name: "prefers-color-scheme", value: theme },
          { name: "prefers-reduced-motion", value: "reduce" },
          { name: "prefers-reduced-motion", value: "reduce" },
        ],
      });
      const loaded = tab.event("Page.loadEventFired");
      await tab.send("Page.navigate", { url });
      await loaded;
      await tab.send("Runtime.evaluate", {
        expression: "document.fonts.ready.then(() => true)",
        awaitPromise: true,
      });
      const { cssContentSize } = await tab.send<{
        cssContentSize: { width: number; height: number };
      }>("Page.getLayoutMetrics");
      if (cssContentSize.width > screen.width) {
        throw new Error(`${page} is ${cssContentSize.width}px wide on a ${screen.width}px screen.`);
      }
      const { data } = await tab.send<{ data: string }>("Page.captureScreenshot", {
        captureBeyondViewport: true,
        clip: { x: 0, y: 0, ...cssContentSize, scale: 1 },
      });
      const file = path.join(output, `${name}-${size}-${theme}.png`);
      await writeFile(file, Buffer.from(data, "base64"));
      console.log(file);
    }
  }
  tab.close();
}

try {
  const { host } = new URL(await browserAddress());
  await mkdir(output, { recursive: true });
  for (const page of pages) await capture(host, page);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  if (chrome.exitCode === null && chrome.pid) {
    const closed = once(chrome, "exit");
    chrome.kill();
    await closed;
  }
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
