import { Router } from "express";
import {
  createBlockchainController,
} from "../controllers/blockchain.controller.js";
import {
  validateTransaction,
} from "../middleware/validateTransaction.js";

export function createBlockchainRouter(blockchain) {
  const router = Router();
  const controller = createBlockchainController(blockchain);

  router.get("/chain", controller.getChain);

  router.post(
    "/transactions",
    validateTransaction,
    controller.addTransaction
  );

  router.post("/mine", controller.mine);
  router.get("/verify/:id", controller.verifyProduct);

  return router;
}