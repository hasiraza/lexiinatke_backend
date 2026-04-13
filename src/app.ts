import express, { Request, Response } from "express";
import cors from "cors";
import { PORT } from "./config/env";
import "./db/index";
import authRoutes from "./routes/auth";
import assistantRoutes from "./routes/assistant";
import path from "path";
import dashboardRoutes from "./routes/dashboard";
import commentsRoutes from "./routes/comments";
import { parseDocument } from "./controllers/parse";
import dataRoutes from "./routes/data";
import pdfRoutes from "./routes/pdf";
import { requestLogger } from "./middleware/logger";
import applicationStatusRoutes from "./routes/application-status";

const app = express();

app.use(express.json());
app.use(cors());
app.use(requestLogger);
app.use(express.json({ limit: "10mb" }));

app.get("/", (_req: Request, res: Response) => {
  res.send("API is running");
});

app.use("/api", authRoutes);
app.use("/api", dashboardRoutes);
app.use("/api", assistantRoutes);
app.use("/api", dataRoutes);
app.use("/api", pdfRoutes);
app.use("/api", commentsRoutes);
app.use("/api", applicationStatusRoutes);
app.use(
  "/api/uploads",
  express.static(path.join(__dirname, "../public/uploads"))
);

app.post(
  "/api/parse/:type",
  express.raw({ type: "*/*", limit: "10mb" }),
  parseDocument
);
app.listen(PORT, async () => {
  console.log(`🚀 Server is running on port ${PORT}`);
});
