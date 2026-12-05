// Public API of the inventory feature: the only entry point other features may import.
export {
  createInventoryAdjustment,
  createInventoryEntry,
  getInventoryErrorMessage,
} from "./api/inventory.api";
