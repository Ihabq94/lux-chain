import { Router } from "express";
import { createBlockchainController } from "../controllers/blockchain.controller.js";

export function createBlockchainRouter(blockchain) {
  const router = Router();
  const controller = createBlockchainController(blockchain);

  router.get("/chain", controller.getChain);
  router.post("/transactions", controller.addTransaction);
  router.post("/mine", controller.mine);
  router.get("/verify/:id", controller.verifyProduct);

  return router;
}
