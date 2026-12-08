const databaseName = 'custom-gacha';
export const workshopCardStore = 'workshop-cards';
export const workshopPoolStore = 'workshop-pools';

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 2);
    request.onupgradeneeded = ({ oldVersion }) => {
      if (oldVersion < 1) request.result.createObjectStore(workshopCardStore, { keyPath: 'id', autoIncrement: true });
      if (oldVersion < 2) request.result.createObjectStore(workshopPoolStore, { keyPath: 'id', autoIncrement: true });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function useStore(storeName, mode, operation) {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, mode);
      const request = operation(transaction.objectStore(storeName));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export async function saveRecord(storeName, record) {
  const id = await useStore(storeName, 'readwrite', store => record.id === undefined ? store.add(record) : store.put(record));
  return { ...record, id };
}
