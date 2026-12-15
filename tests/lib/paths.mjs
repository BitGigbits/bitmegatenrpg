import path from 'path';
import { fileURLToPath } from 'url';

// raiz do projeto (pasta MegaTen)
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
