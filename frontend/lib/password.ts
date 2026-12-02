const LOWER = "abcdefghijkmnopqrstuvwxyz";
const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const DIGITS = "23456789";
const SYMBOLS = "!@#$%&*-_=+?";
const ALL = LOWER + UPPER + DIGITS + SYMBOLS;

function randomIndex(max: number): number {
  const cryptoObject = globalThis.crypto;

  if (!cryptoObject?.getRandomValues) {
    throw new Error("El navegador no permite generar contraseñas seguras.");
  }

  const limit = Math.floor(0x100000000 / max) * max;
  const buffer = new Uint32Array(1);
  let value = 0;

  do {
    cryptoObject.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);

  return value % max;
}

function pick(alphabet: string): string {
  return alphabet[randomIndex(alphabet.length)];
}

/**
 * Genera una contraseña sin caracteres ambiguos, con al menos una letra de
 * cada clase y mezclada con Fisher-Yates usando bytes criptográficos.
 */
export function generatePassword(length = 16): string {
  if (length < 4) {
    throw new Error("La contraseña debe tener al menos 4 caracteres.");
  }

  const characters = [
    pick(LOWER),
    pick(UPPER),
    pick(DIGITS),
    pick(SYMBOLS),
  ];

  while (characters.length < length) {
    characters.push(pick(ALL));
  }

  for (let index = characters.length - 1; index > 0; index -= 1) {
    const swap = randomIndex(index + 1);
    const current = characters[index];

    characters[index] = characters[swap];
    characters[swap] = current;
  }

  return characters.join("");
}
