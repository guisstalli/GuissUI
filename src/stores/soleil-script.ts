import { SOLEIL_STORAGE_KEY } from './soleil-store';

/**
 * Script inline posé dans le <head> : applique la classe `soleil` avant le
 * premier rendu, pour qu'une tablette en plein soleil ne voie jamais le thème
 * normal. Le stockage peut lever (fenêtre privée) : try/catch, sans effet.
 */
export const SOLEIL_INIT_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(
  SOLEIL_STORAGE_KEY,
)})==='1')document.documentElement.classList.add('soleil')}catch(e){}`;
