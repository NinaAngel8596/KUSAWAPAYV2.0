import * as SecureStore from "expo-secure-store";

export const KEYS = { TOKEN: "kusawa_token", CLIENTE: "kusawa_cliente" };

export async function setItem(key, value) {
  await SecureStore.setItemAsync(key, JSON.stringify(value));
}
export async function getItem(key) {
  const raw = await SecureStore.getItemAsync(key);
  return raw ? JSON.parse(raw) : null;
}
export async function removeItem(key) {
  await SecureStore.deleteItemAsync(key);
}
