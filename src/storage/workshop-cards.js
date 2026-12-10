import { saveRecord, useStore, workshopCardStore } from './database.js';

export function listWorkshopCards() {
  return useStore(workshopCardStore, 'readonly', store => store.getAll());
}

export function saveWorkshopCard(card) {
  return saveRecord(workshopCardStore, card);
}
