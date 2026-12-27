import path from "node:path";
import dotenv from "dotenv";
import express from "express";
import check from "./api/check.js";
import suggest from "./api/suggest.js";

dotenv.config();
const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "20kb" }));
app.all("/api/check", check);
app.all("/api/suggest", suggest);

async function start() {
  if (process.env.NODE_ENV === "production") {
    const dist = path.join(process.cwd(), "dist");
    app.use(express.static(dist));
    app.get("*", (_req, res) => res.sendFile(path.join(dist, "index.html")));
  } else {
    const { createServer } = await import("vite");
    const vite = await createServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  }
  app.listen(port, () => console.log(`Moticon is on http://localhost:${port}`));
}

void start();
