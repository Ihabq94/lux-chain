import express from "express";

export function createApp(blockchain) {
  const app = express();

  app.use(express.json());

  return app;
}