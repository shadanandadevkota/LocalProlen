import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";
import cors from "cors";
import multer from "multer";

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Ensure data directory exists
const DATA_DIR = path.join(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR);
}

const REPORTS_FILE = path.join(DATA_DIR, 'reports.json');
if (!fs.existsSync(REPORTS_FILE)) {
  fs.writeFileSync(REPORTS_FILE, JSON.stringify([]));
}

// Helper to read/write reports
const getReports = () => JSON.parse(fs.readFileSync(REPORTS_FILE, 'utf-8'));
const saveReports = (reports: any) => fs.writeFileSync(REPORTS_FILE, JSON.stringify(reports, null, 2));

// API Routes
app.get("/api/reports", (req, res) => {
  res.json(getReports());
});

app.post("/api/reports", (req, res) => {
  const reports = getReports();
  const newReport = {
    id: Date.now().toString(),
    status: 'Submitted',
    upvotes: 0,
    comments: [],
    createdAt: new Date().toISOString(),
    ...req.body
  };
  reports.push(newReport);
  saveReports(reports);
  res.status(201).json(newReport);
});

app.patch("/api/reports/:id", (req, res) => {
  const { id } = req.params;
  const reports = getReports();
  const index = reports.findIndex((r: any) => r.id === id);
  if (index !== -1) {
    reports[index] = { ...reports[index], ...req.body };
    saveReports(reports);
    res.json(reports[index]);
  } else {
    res.status(404).json({ error: "Report not found" });
  }
});

app.delete("/api/reports/:id", (req, res) => {
  const { id } = req.params;
  let reports = getReports();
  reports = reports.filter((r: any) => r.id !== id);
  saveReports(reports);
  res.status(204).send();
});

// Vite middleware for development
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
