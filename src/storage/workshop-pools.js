import { saveRecord, useStore, workshopPoolStore } from './database.js';

export function listWorkshopPools() {
  return useStore(workshopPoolStore, 'readonly', store => store.getAll());
}

export function saveWorkshopPool(pool) {
  return saveRecord(workshopPoolStore, pool);
}
