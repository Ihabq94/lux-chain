import express from "express";
import {
  createBlockchainRouter,
} from "./routes/blockchain.routes.js";

export function createApp(blockchain) {
  const app = express();

  app.use(express.json());

  app.use("/api", createBlockchainRouter(blockchain));

  return app;
}