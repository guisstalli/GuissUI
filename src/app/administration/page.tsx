import { motDePasseActif } from '@/config/keycloak-serveur';

import { VueEnsemble } from './vue/vue-ensemble';

// Le mode de connexion se lit à l'exécution (voir `auth/login/page.tsx`).
export const dynamic = 'force-dynamic';

export default function AdministrationPage() {
  return <VueEnsemble compteLesEchecs={motDePasseActif} />;
}
