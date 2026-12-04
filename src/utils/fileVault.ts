/**
 * Real Persistent File Storage via IndexedDB
 * Stores student PDFs, slides, images, markdown, code files directly in browser storage
 * without the 5MB localStorage ceiling.
 */

const DB_NAME = 'giahuy-study-vault-blobs'
const DB_VERSION = 1
const STORE_NAME = 'files'

interface StoredBlobRecord {
  id: string
  name: string
  type: string
  size: number
  blob: Blob
  savedAt: number
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function saveFileBlob(id: string, file: File): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const record: StoredBlobRecord = {
      id,
      name: file.name,
      type: file.type || 'application/octet-stream',
      size: file.size,
      blob: file,
      savedAt: Date.now(),
    }
    store.put(record)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function getFileBlob(id: string): Promise<StoredBlobRecord | null> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const store = tx.objectStore(STORE_NAME)
    const req = store.get(id)
    req.onsuccess = () => resolve((req.result as StoredBlobRecord | undefined) ?? null)
    req.onerror = () => reject(req.error)
  })
}

export async function deleteFileBlob(id: string): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function getVaultStorageUsage(): Promise<{ count: number; totalBytes: number; quotaBytes: number | null }> {
  let count = 0
  let totalBytes = 0
  try {
    const db = await openDB()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const req = tx.objectStore(STORE_NAME).getAll()
      req.onsuccess = () => {
        const list = (req.result as StoredBlobRecord[]) || []
        count = list.length
        totalBytes = list.reduce((sum, item) => sum + (item.size || 0), 0)
        resolve()
      }
      req.onerror = () => reject(req.error)
    })
  } catch {
    // ignore IndexedDB unavailable
  }

  let quotaBytes: number | null = null
  try {
    if (navigator.storage?.estimate) {
      const est = await navigator.storage.estimate()
      quotaBytes = est.quota ?? null
    }
  } catch {
    // ignore
  }
  return { count, totalBytes, quotaBytes }
}
