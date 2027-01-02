/* eslint-disable check-file/filename-naming-convention */
'use client';

import { type ReactNode, useEffect, useState } from 'react';

/**
 * Montre un formulaire indépendant, et le garde monté une fois ouvert : changer
 * d'étape ne doit rien effacer de ce qui y est tapé.
 */
export function GarderMonte({
  visible,
  children,
}: {
  visible: boolean;
  children: ReactNode;
}) {
  const [ouvert, setOuvert] = useState(visible);
  useEffect(() => {
    if (visible) setOuvert(true);
  }, [visible]);
  return ouvert || visible ? <div hidden={!visible}>{children}</div> : null;
}
