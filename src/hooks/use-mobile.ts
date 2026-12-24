import * as React from 'react';

const MOBILE_BREAKPOINT = 768;

/** `seuil` : largeur de fenêtre sous laquelle la disposition étroite s'applique. */
export function useIsMobile(seuil: number = MOBILE_BREAKPOINT) {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(
    undefined,
  );

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${seuil - 1}px)`);
    const onChange = () => {
      setIsMobile(window.innerWidth < seuil);
    };
    mql.addEventListener('change', onChange);
    setIsMobile(window.innerWidth < seuil);
    return () => mql.removeEventListener('change', onChange);
  }, [seuil]);

  return !!isMobile;
}
