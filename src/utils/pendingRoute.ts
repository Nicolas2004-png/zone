// Si se toca un aviso mientras ZONE arranca, la pantalla inicial (logo) todavía va a mandar a "Inicio".
// Guardamos el destino y se abre justo después de que termine ese arranque.
let launchDone = false;
let pending: string | null = null;

export const startup = {
  /** ¿Ya terminó la pantalla inicial? */
  isDone: () => launchDone,
  /** La pantalla inicial terminó; devuelve el destino pendiente (si había uno). */
  finish(): string | null {
    launchDone = true;
    const p = pending;
    pending = null;
    return p;
  },
  setPending(url: string) {
    pending = url;
  },
  reset() {
    launchDone = false;
    pending = null;
  },
};
