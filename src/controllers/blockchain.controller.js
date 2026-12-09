import { OwnershipService } from "../services/ownership.service.js";
import { AppError } from "../errors/AppError.js";

export function createBlockchainController(blockchain) {
  const ownershipService = new OwnershipService(blockchain);

  function getChain(req, res) {
    return res.status(200).json(blockchain.chain);
  }

  function addTransaction(req, res) {
    const transaction = req.body;

    if (transaction.fromAddress === null) {
      ownershipService.registerProduct(transaction);
    } else {
      ownershipService.transferOwnership(transaction);
    }

    return res.status(201).json(transaction);
  }

  function mine(req, res) {
    const block = blockchain.minePendingTransactions();

    return res.status(201).json(block);
  }

  function verifyProduct(req, res) {
    const serialNumber = req.params.id;

    if (!blockchain.isChainValid()) {
      throw new AppError(
        "Blockchain integrity verification failed.",
        422
      );
    }

    const currentOwner =
      ownershipService.getCurrentOwner(serialNumber);

    if (currentOwner === null) {
      throw new AppError("Product not found.", 404);
    }

    const history =
      ownershipService.getProductHistory(serialNumber);

    return res.status(200).json({
      serialNumber,
      currentOwner,
      history,
      chainValid: true,
    });
  }

  return {
    getChain,
    addTransaction,
    mine,
    verifyProduct,
  };
}