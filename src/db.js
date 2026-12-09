// ══════════════════════════════════════════════════════════════════════════════
// FIREBASE DATABASE LAYER — Firestore (tiempo real + offline incluido)
// ══════════════════════════════════════════════════════════════════════════════
import {
  initializeApp, getApps,
} from "firebase/app";
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  collection, doc, getDocs, setDoc, deleteDoc,
  onSnapshot, query, orderBy, writeBatch, getDoc,
} from "firebase/firestore";

// 🔧  REEMPLAZA CON TU CONFIGURACIÓN DE FIREBASE
//     Firebase Console → Tu proyecto → Configuración → Apps web → firebaseConfig
const FIREBASE_CONFIG = {
  apiKey:            "AIzaSyAacxqRKfmdQ1AAqsT0d1T-lcQ0UxKDWKM",
  authDomain:        "optilatina-595e2.firebaseapp.com",
  projectId:         "optilatina-595e2",
  storageBucket:     "optilatina-595e2.firebasestorage.app",
  messagingSenderId: "361156126696",
  appId:             "1:361156126696:web:b4117c7ccb43a6c346e65d",
};

export const CONFIGURED = true; // Firebase configurado ✓

// Inicializar solo una vez
const firebaseApp = getApps().length
  ? getApps()[0]
  : initializeApp(FIREBASE_CONFIG);

const db = CONFIGURED
  ? initializeFirestore(firebaseApp, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    })
  : null;

// ── CRUD helpers ──────────────────────────────────────────────────────────────
// Perfil "Revisión" (conserje / mantenimiento): solo lectura. Bloquea TODA
// escritura a Firestore de raíz, sin importar qué botón se toque.
let _readOnlyMode = false;
export const setDbReadOnly = v => { _readOnlyMode = v; };
export const DB = {
  async getAll(col, orderField = "createdAt") {
    if (!db) return [];
    try {
      const q = query(collection(db, col), orderBy(orderField, "asc"));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch {
      const snap = await getDocs(collection(db, col));
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
  },

  async upsertMany(col, items) {
    if (_readOnlyMode || !db || !items?.length) return;
    // Firestore batch: máx 500 ops por batch
    const BATCH_SIZE = 490;
    for (let i = 0; i < items.length; i += BATCH_SIZE) {
      const batch = writeBatch(db);
      items.slice(i, i + BATCH_SIZE).forEach(item => {
        batch.set(doc(db, col, item.id), item, { merge: true });
      });
      await batch.commit();
    }
  },

  async set(col, id, data) {
    if (_readOnlyMode || !db) return;
    await setDoc(doc(db, col, id), data, { merge: true });
  },

  async delete(col, id) {
    if (_readOnlyMode || !db) return;
    await deleteDoc(doc(db, col, id));
  },

  async deleteAll(col, ids) {
    if (_readOnlyMode || !db || !ids?.length) return;
    const BATCH_SIZE = 490;
    for (let i = 0; i < ids.length; i += BATCH_SIZE) {
      const batch = writeBatch(db);
      ids.slice(i, i + BATCH_SIZE).forEach(id => batch.delete(doc(db, col, id)));
      await batch.commit();
    }
  },

  async getSetting(key) {
    if (!db) return null;
    const snap = await getDoc(doc(db, "settings", key));
    return snap.exists() ? snap.data().value : null;
  },

  async setSetting(key, value) {
    if (_readOnlyMode || !db) return;
    await setDoc(doc(db, "settings", key), {
      value, updatedAt: new Date().toISOString()
    });
  },

  // Suscripción en tiempo real — llama callback cuando cambia la colección
  listen(col, callback) {
    if (!db) return () => {};
    return onSnapshot(collection(db, col), snap => {
      callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
  },

  listenSetting(key, callback) {
    if (!db) return () => {};
    return onSnapshot(doc(db, "settings", key), snap => {
      if (snap.exists()) callback(snap.data().value);
    });
  },
};

// ── Load all data on startup ──────────────────────────────────────────────────
export async function dbLoadAll() {
  if (!CONFIGURED) return null;
  try {
    // Timeout de 5s: si Firebase no responde, la app arranca con datos locales
    const _timeout = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Firebase timeout")), 5000));
    const [inventory, sales, expenses, deposits, investments, orders, purchases, cashea,
           rate, payments, profilesData, dynProfiles, fixedExpenses, casheaConfig, casheaBalances] = await Promise.race([Promise.all([
      DB.getAll("inventory", "name"),
      DB.getAll("sales",     "date"),
      DB.getAll("expenses",  "createdAt"),
      DB.getAll("deposits",  "date"),
      DB.getAll("investments","date"),
      DB.getAll("orders",    "createdAt"),
      DB.getAll("purchases", "date"),
      DB.getAll("cashea",    "createdAt"),
      DB.getSetting("rate"),
      DB.getSetting("payments"),
      DB.getSetting("profilesData"),
      DB.getSetting("dynProfiles"),
      DB.getSetting("fixedExpenses"),
      DB.getSetting("casheaConfig"),
      DB.getSetting("casheaBalances"),
    ]), _timeout]);
    return { inventory, sales, expenses, deposits, investments, orders, purchases, cashea,
             rate, payments, profilesData, dynProfiles, fixedExpenses, casheaConfig, casheaBalances };
  } catch (e) {
    console.error("Firebase load error:", e);
    return null;
  }
}

// ── Save functions ────────────────────────────────────────────────────────────
export async function dbSaveInventory(items) {
  await DB.upsertMany("inventory", items.map(p => ({
    id: p.id, name: p.name, cat: p.cat,
    cost: p.cost, price: p.price,
    code: p.code ?? "",          // código impreso del lente/montura (ej TR90 9784 55-18-138)
    isService: p.isService ?? false,
    serials: p.serials ?? [],
    photo: p.photo ?? null,
    description: p.description ?? "",
    storeId: p.storeId ?? null,
    createdAt: p.createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  })));
}

export async function dbDeleteInventoryItem(id) { await DB.delete("inventory", id); }

export async function dbSaveSales(newSales) {
  await DB.upsertMany("sales", newSales.map(s => ({
    id: s.id, saleId: s.saleId, date: s.date,
    note: s.note ?? "", paymentMethod: s.paymentMethod,
    registeredBy: s.registeredBy, storeId: s.storeId,
    productId: s.productId, productName: s.productName,
    cat: s.cat, cost: s.cost, price: s.price, qty: s.qty,
    total: s.total, profit: s.profit, totalBs: s.totalBs ?? null,
    jornada: s.jornada ?? false,   // venta hecha en jornada (comisión mayor)
    serials: s.serials ?? [],
    frameType: s.frameType ?? null, crystalType: s.crystalType ?? null,
    lab: s.lab ?? null, labCost: s.labCost ?? 0, rx: s.rx ?? null,
    createdAt: s.createdAt ?? new Date().toISOString(),
  })));
}

export async function dbSaveExpenses(items) {
  await DB.upsertMany("expenses", items.map(e => ({
    id: e.id, cat: e.cat, amount: e.amount,
    month: e.month ?? null, date: e.date ?? null, note: e.note ?? "",
    createdAt: e.createdAt ?? new Date().toISOString(),
  })));
}

export async function dbSaveDeposits(items) {
  await DB.upsertMany("deposits", items.map(d => ({
    id: d.id, date: d.date, amount: d.amount, note: d.note ?? "",
    createdAt: d.createdAt ?? new Date().toISOString(),
  })));
}

export async function dbSaveInvestments(items) {
  await DB.upsertMany("investments", items.map(i => ({
    id: i.id, date: i.date, amount: i.amount,
    description: i.description ?? "", note: i.note ?? "",
    createdAt: i.createdAt ?? new Date().toISOString(),
  })));
}

// Historial de compras a distribuidores (cada recibo cargado al inventario)
export async function dbSavePurchases(items) {
  await DB.upsertMany("purchases", items.map(p => ({
    id: p.id, date: p.date,
    distributor: p.distributor ?? "", receiptNumber: p.receiptNumber ?? "",
    source: p.source ?? "manual",       // "scan" | "import" | "manual"
    itemsCount: p.itemsCount ?? 0, unitsCount: p.unitsCount ?? 0,
    totalInvested: p.totalInvested ?? 0,
    note: p.note ?? "", storeId: p.storeId ?? null,
    createdAt: p.createdAt ?? new Date().toISOString(),
  })));
}

export async function dbSaveSetting(key, value) { await DB.setSetting(key, value); }
