import { readFileSync } from 'node:fs';
import vm from 'node:vm';
// Charge les scripts de l'application comme le fait la page, dans un contexte isolé.
export const racine = new URL('../app/', import.meta.url);
export const charge = (...fichiers) => {
  const window = {}, ctx = vm.createContext({ window });
  for (const f of fichiers) vm.runInContext(readFileSync(new URL(f, racine), 'utf8'), ctx, { filename: f });
  return window;
};
// Les objets viennent d'un autre contexte : on les compare par leur contenu.
export const net = x => JSON.parse(JSON.stringify(x));
