import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";

export async function registerRoutes(app: Express): Promise<Server> {

  app.get("/api/health", async (req: Request, res: Response) => {
    res.json({
      status: "ok",
      message: "TrackPrep API running"
    });
  });

  app.post("/api/sync", async (req: Request, res: Response) => {
    try {

      const {
        syllabi,
        topics,
        sessions,
        decks,
        flashcards,
        notes,
        streaks,
        settings
      } = req.body;

      console.log("Syncing data...");
      console.log("Syllabi:", syllabi?.length || 0);
      console.log("Topics:", topics?.length || 0);
      console.log("Sessions:", sessions?.length || 0);
      console.log("Decks:", decks?.length || 0);
      console.log("Flashcards:", flashcards?.length || 0);
      console.log("Notes:", notes?.length || 0);
      console.log("Streaks:", streaks?.length || 0);

      res.json({
        success: true,
        message: "Data synced successfully"
      });

    } catch (error) {

      console.error("Sync error:", error);

      res.status(500).json({
        success: false,
        message: "Sync failed"
      });

    }
  });

  app.get("/api/data", async (req: Request, res: Response) => {
    try {

      const data = {
        syllabi: [],
        topics: [],
        sessions: [],
        decks: [],
        flashcards: [],
        notes: [],
        streaks: []
      };

      res.json(data);

    } catch (error) {

      res.status(500).json({
        error: "Failed to fetch data"
      });

    }
  });

  const httpServer = createServer(app);
  return httpServer;
}