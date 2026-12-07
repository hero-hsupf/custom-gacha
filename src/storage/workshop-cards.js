const databaseName = 'custom-gacha';
const cardStore = 'workshop-cards';

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(cardStore, { keyPath: 'id', autoIncrement: true });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function useCardStore(mode, operation) {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(cardStore, mode);
      const request = operation(transaction.objectStore(cardStore));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export function listWorkshopCards() {
  return useCardStore('readonly', store => store.getAll());
}

export async function saveWorkshopCard(card) {
  const id = await useCardStore('readwrite', store => card.id === undefined ? store.add(card) : store.put(card));
  return { ...card, id };
}
