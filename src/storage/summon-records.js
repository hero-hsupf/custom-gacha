import { pickSingleCard, prepareSingleSummon } from '../engine/single-summon.js';
import { collectionStore, openDatabase, summonStore, useStore, workshopCardStore, workshopPoolStore } from './database.js';

export function listSummons() {
  return useStore(summonStore, 'readonly', store => store.getAll());
}

export function listOwnedCards() {
  return useStore(collectionStore, 'readonly', store => store.getAll());
}

export async function saveSingleSummon(poolId, id) {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction([summonStore, collectionStore, workshopPoolStore, workshopCardStore], 'readwrite');
      const history = transaction.objectStore(summonStore);
      const collection = transaction.objectStore(collectionStore);
      const previous = history.get(id);
      const poolRequest = transaction.objectStore(workshopPoolStore).get(poolId);
      const cardsRequest = transaction.objectStore(workshopCardStore).getAll();
      let record;
      let failure;

      function abort(error) {
        failure = error;
        transaction.abort();
      }

      transaction.oncomplete = () => resolve(record);
      transaction.onabort = () => reject(failure ?? transaction.error ?? new Error('召喚儲存失敗。'));

      // These requests finish in order. Schedule writes inside their IndexedDB callbacks.
      cardsRequest.onsuccess = () => {
        if (previous.result) {
          record = previous.result;
          return;
        }
        try {
          const pool = poolRequest.result;
          const { results, reason } = prepareSingleSummon(pool, cardsRequest.result);
          if (reason) return abort(new Error(reason));
          const card = pickSingleCard(results);
          const owned = collection.get(card.id);
          owned.onsuccess = () => {
            try {
              const count = (owned.result?.count ?? 0) + 1;
              record = { id, poolId, poolName: pool.name, card, count, createdAt: Date.now() };
              history.add(record);
              collection.put({ id: card.id, card, count });
            } catch (error) {
              abort(error);
            }
          };
        } catch (error) {
          abort(error);
        }
      };
    });
  } finally {
    db.close();
  }
}
