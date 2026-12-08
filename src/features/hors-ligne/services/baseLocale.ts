import { AESEncryptionKey } from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import * as SQLite from "expo-sqlite";
import { Platform } from "react-native";

const NOM_BASE = "pharmacie-hors-ligne.db";
const CLE_SECURITEE = "pharmacie.hors-ligne.sqlcipher";
const MARQUEUR_BASE = "pharmacie.hors-ligne.initialisee";
const VERSION_BASE = 1;

let basePromise: Promise<SQLite.SQLiteDatabase> | null = null;

export class SQLCipherIndisponibleError extends Error {
  constructor() {
    super(
      "Le cache hors ligne chiffré nécessite un build de développement avec SQLCipher. Expo Go ne fournit pas ce module.",
    );
    this.name = "SQLCipherIndisponibleError";
  }
}

async function obtenirCle(): Promise<string> {
  const cleExistante = await SecureStore.getItemAsync(CLE_SECURITEE);
  if (cleExistante) return cleExistante;

  const baseDejaInitialisee = await SecureStore.getItemAsync(MARQUEUR_BASE);
  if (baseDejaInitialisee) {
    throw new Error(
      "La clé du cache chiffré est absente. Les données locales ne peuvent pas être ouvertes.",
    );
  }

  const cle = await (await AESEncryptionKey.generate()).encoded("hex");
  await SecureStore.setItemAsync(CLE_SECURITEE, cle);
  await SecureStore.setItemAsync(MARQUEUR_BASE, "true");
  return cle;
}

async function initialiserBase(): Promise<SQLite.SQLiteDatabase> {
  if (Platform.OS === "web") {
    throw new Error(
      "Le cache privé chiffré est disponible uniquement dans les versions mobiles de l’application.",
    );
  }

  const base = await SQLite.openDatabaseAsync(NOM_BASE);

  try {
    const chiffrement = await base.getFirstAsync<{ cipher_version: string }>(
      "PRAGMA cipher_version",
    );
    if (!chiffrement?.cipher_version) {
      throw new SQLCipherIndisponibleError();
    }

    const cle = await obtenirCle();
    await base.execAsync(`PRAGMA key = '${cle}'`);
    await base.getFirstAsync("SELECT count(*) FROM sqlite_master");
    await base.execAsync(
      "PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;",
    );

    const version = await base.getFirstAsync<{ user_version: number }>(
      "PRAGMA user_version",
    );
    if ((version?.user_version ?? 0) < VERSION_BASE) {
      await base.withTransactionAsync(async () => {
        await base.execAsync(`
          CREATE TABLE IF NOT EXISTS cache_requetes (
            scope TEXT PRIMARY KEY NOT NULL,
            payload TEXT NOT NULL,
            synchronise_le TEXT NOT NULL
          );
          CREATE TABLE IF NOT EXISTS cache_profils (
            utilisateur_id TEXT PRIMARY KEY NOT NULL,
            role TEXT NOT NULL,
            payload TEXT NOT NULL,
            synchronise_le TEXT NOT NULL
          );
          CREATE TABLE IF NOT EXISTS file_offres_hors_ligne (
            operation_id TEXT PRIMARY KEY NOT NULL,
            utilisateur_id TEXT NOT NULL,
            pharmacie_id TEXT NOT NULL,
            medicament_id TEXT NOT NULL,
            prix_unitaire INTEGER NOT NULL CHECK (prix_unitaire >= 0),
            quantite INTEGER NOT NULL CHECK (quantite >= 0),
            disponible INTEGER NOT NULL CHECK (disponible IN (0, 1)),
            updated_at_attendu TEXT,
            statut TEXT NOT NULL CHECK (
              statut IN (
                'EN_ATTENTE_SYNCHRONISATION',
                'EN_COURS',
                'ECHEC'
              )
            ),
            tentatives INTEGER NOT NULL DEFAULT 0,
            derniere_erreur TEXT,
            cree_le TEXT NOT NULL,
            modifie_le TEXT NOT NULL,
            UNIQUE (utilisateur_id, pharmacie_id, medicament_id)
          );
          CREATE INDEX IF NOT EXISTS file_offres_utilisateur_statut_idx
            ON file_offres_hors_ligne (utilisateur_id, statut, cree_le);
        `);
        await base.execAsync(`PRAGMA user_version = ${VERSION_BASE};`);
      });
    }
  } catch (error) {
    await base.closeAsync();
    throw error;
  }

  return base;
}

export function obtenirBaseLocale(): Promise<SQLite.SQLiteDatabase> {
  if (!basePromise) {
    basePromise = initialiserBase().catch((error: unknown) => {
      basePromise = null;
      throw error;
    });
  }

  return basePromise;
}

export async function sauvegarderProfilLocal(
  utilisateurId: string,
  role: string,
  profil: unknown,
): Promise<void> {
  const base = await obtenirBaseLocale();
  await base.runAsync(
    `INSERT INTO cache_profils (utilisateur_id, role, payload, synchronise_le)
     VALUES (?, ?, ?, ?)
     ON CONFLICT (utilisateur_id) DO UPDATE SET
       role = excluded.role,
       payload = excluded.payload,
       synchronise_le = excluded.synchronise_le`,
    utilisateurId,
    role,
    JSON.stringify(profil),
    new Date().toISOString(),
  );
}

export async function chargerProfilLocal(
  utilisateurId: string,
): Promise<{ role: string; payload: string; synchronise_le: string } | null> {
  const base = await obtenirBaseLocale();
  return base.getFirstAsync(
    `SELECT role, payload, synchronise_le
     FROM cache_profils
     WHERE utilisateur_id = ?`,
    utilisateurId,
  );
}

export async function sauvegarderCacheLocal(
  scope: string,
  payload: string,
): Promise<void> {
  const base = await obtenirBaseLocale();
  await base.runAsync(
    `INSERT INTO cache_requetes (scope, payload, synchronise_le)
     VALUES (?, ?, ?)
     ON CONFLICT (scope) DO UPDATE SET
       payload = excluded.payload,
       synchronise_le = excluded.synchronise_le`,
    scope,
    payload,
    new Date().toISOString(),
  );
}

export async function chargerCacheLocal(
  scope: string,
): Promise<{ payload: string; synchronise_le: string } | null> {
  const base = await obtenirBaseLocale();
  return base.getFirstAsync(
    `SELECT payload, synchronise_le
     FROM cache_requetes
     WHERE scope = ?`,
    scope,
  );
}
