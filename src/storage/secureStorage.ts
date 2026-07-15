// Único módulo que conoce expo-secure-store. Ningún componente o contexto
// debe importar SecureStore directamente.

import * as SecureStore from "expo-secure-store";
import { STORAGE_KEYS } from "../config/storage";

async function setItem(key: string, value: unknown): Promise<void> {
  await SecureStore.setItemAsync(key, JSON.stringify(value));
}

async function getItem<T = unknown>(key: string): Promise<T | null> {
  const raw = await SecureStore.getItemAsync(key);
  return raw ? (JSON.parse(raw) as T) : null;
}

async function removeItem(key: string): Promise<void> {
  await SecureStore.deleteItemAsync(key);
}

export async function guardarToken(token: string): Promise<void> {
  await setItem(STORAGE_KEYS.TOKEN, token);
}

export async function leerToken(): Promise<string | null> {
  return getItem<string>(STORAGE_KEYS.TOKEN);
}

export async function guardarCliente<T = unknown>(cliente: T): Promise<void> {
  await setItem(STORAGE_KEYS.CLIENTE, cliente);
}

export async function leerCliente<T = unknown>(): Promise<T | null> {
  return getItem<T>(STORAGE_KEYS.CLIENTE);
}

export async function guardarContrato<T = unknown>(contrato: T): Promise<void> {
  await setItem(STORAGE_KEYS.CONTRATO_ACTIVO, contrato);
}

export async function leerContrato<T = unknown>(): Promise<T | null> {
  return getItem<T>(STORAGE_KEYS.CONTRATO_ACTIVO);
}

export async function eliminarSesion(): Promise<void> {
  await removeItem(STORAGE_KEYS.TOKEN);
  await removeItem(STORAGE_KEYS.CLIENTE);
  await removeItem(STORAGE_KEYS.CONTRATO_ACTIVO);
}
