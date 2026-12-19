const DB_NAME = "uangin-offline-db";
const DB_VERSION = 1;
const STORE_NAME = "pending_transactions";

function openDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, {
                    keyPath: "localId",
                    autoIncrement: true,
                });
            }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

export async function saveOfflineTransaction(tx) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, "readwrite");
        const store = transaction.objectStore(STORE_NAME);

        const record = {
            wallet_id: tx.wallet_id,
            category_id: tx.category_id,
            type: tx.type,
            amount: tx.amount,
            note: tx.note || "",
            transaction_date:
                tx.transaction_date || new Date().toISOString().slice(0, 16),
            saved_at: new Date().toISOString(),
        };

        const req = store.add(record);
        req.onsuccess = () => resolve({ ...record, localId: req.result });
        req.onerror = () => reject(req.error);
    });
}

export async function getPendingTransactions() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, "readonly");
        const store = transaction.objectStore(STORE_NAME);
        const req = store.getAll();

        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
    });
}

export async function deletePendingTransaction(localId) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, "readwrite");
        const store = transaction.objectStore(STORE_NAME);
        const req = store.delete(localId);

        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
    });
}

export async function syncOfflineTransactions(apiClient) {
    if (!navigator.onLine) {
        return { syncedCount: 0, failedCount: 0 };
    }

    const pending = await getPendingTransactions();
    if (pending.length === 0) {
        return { syncedCount: 0, failedCount: 0 };
    }

    let syncedCount = 0;
    let failedCount = 0;

    for (const item of pending) {
        const body = new FormData();
        body.append("wallet_id", item.wallet_id);
        body.append("category_id", item.category_id);
        body.append("type", item.type);
        body.append("amount", item.amount);
        body.append("note", item.note);
        if (item.transaction_date) {
            body.append("transaction_date", item.transaction_date);
        }

        try {
            await apiClient.post("/transactions.php", body);
            await deletePendingTransaction(item.localId);
            syncedCount++;
        } catch (err) {
            console.error("Gagal sync offline", err);
            failedCount++;
            if (!navigator.onLine) break;
        }
    }

    return {syncedCount, failedCount};
}