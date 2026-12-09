import { OwnershipService } from "../services/ownership.service.js";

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

  return {
    getChain,
    addTransaction,
    mine,
  };
}
