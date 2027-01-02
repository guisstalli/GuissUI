/**
 * Ouvre la fenêtre d'impression du navigateur sur un PDF, sans quitter la page.
 * Le cadre est retiré à l'impression suivante : le retirer tout de suite
 * annulerait l'aperçu dans certains navigateurs.
 */
const ID_CADRE = 'guiss-impression';

export function imprimerPdf(pdf: Blob): Promise<void> {
  const ancien = document.getElementById(ID_CADRE);
  if (ancien instanceof HTMLIFrameElement) {
    URL.revokeObjectURL(ancien.src);
    ancien.remove();
  }

  const cadre = document.createElement('iframe');
  cadre.id = ID_CADRE;
  cadre.title = 'Document à imprimer';
  cadre.style.display = 'none';
  cadre.src = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));

  return new Promise((resolve, reject) => {
    cadre.onload = () => {
      try {
        cadre.contentWindow?.focus();
        cadre.contentWindow?.print();
        resolve();
      } catch (erreur) {
        reject(erreur);
      }
    };
    document.body.appendChild(cadre);
  });
}
