import express from "express";
import {
  createBlockchainRouter,
} from "./routes/blockchain.routes.js";
import { AppError } from "./errors/AppError.js";
import { errorHandler } from "./middleware/errorHandler.js";

export function createApp(blockchain) {
  const app = express();

  app.use(express.json());

  app.use("/api", createBlockchainRouter(blockchain));

  app.use((req, res, next) => {
    next(new AppError("Route not found.", 404));
  });

  app.use(errorHandler);

  return app;
}