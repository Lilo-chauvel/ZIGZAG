// Le stockage peut être indisponible (navigation privée, données bloquées) :
// le jeu marche quand même, rien n'est simplement gardé.
export function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
export function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* stockage indisponible : on ignore */
  }
}
export function remove(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* stockage indisponible : on ignore */
  }
}
