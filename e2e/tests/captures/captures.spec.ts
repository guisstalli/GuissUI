// Outil de relecture : photographie chaque écran interne, par rôle, avec les
// données inventées du jeu d'essai. Ne vérifie rien et n'échoue jamais.
// Cette branche n'est pas destinée à être fusionnée.
import { test, type APIRequestContext, type Page } from '@playwright/test';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1';
const MDP = process.env.E2E_PASSWORD ?? 'Test@1234';

const COMMUN = ['/patients', '/patients/{patient}', '/patients/{patient}?tab=identite', '/exams', '/profil'];
const ACTIVITE = ['/gestion/evenements', '/gestion/rendez-vous', '/facturation', '/facturation/{facture}'];
const REGLAGES = ['/sites', '/configuration/prestations', '/parametres', '/administration/regles-de-saisie'];
const JOURNAUX = ['/administration/securite', '/administration/journal-lectures', '/administration/journal'];

const ROLES: Record<string, { email: string; routes: string[] }> = {
  docteur: {
    email: 'docteur1@guiss.sn',
    routes: ['/tableau-de-bord', '/a-relire', ...COMMUN, '/exams/adult/{adulte}', '/exams/child/{enfant}', '/conducteurs', '/conducteurs/analytics', '/patients/corbeille', ...ACTIVITE,
      '/gestion/rendez-vous/config', '/gestion/evenements/nouveau', '/analytics', '/administration/qualite', '/administration/arbitrages', '/assistant-ia', '/rapports-ia', ...REGLAGES, '/unauthorized', '/adresse-inconnue', '/dev/composants'],
  },
  technicien: { email: 'technicien1@guiss.sn', routes: ['/', '/ma-journee', ...COMMUN, '/exams/adult/{adulte}', '/gestion/rendez-vous', '/administration'] },
  saisie: { email: 'dataentry@guiss.sn', routes: ['/', '/ma-journee', ...COMMUN, '/exams/adult/{adulte}', '/administration/qualite'] },
  staff: { email: 'staff1@guiss.sn', routes: ['/tableau-de-bord', ...COMMUN, ...ACTIVITE, '/assistant-ia', ...REGLAGES, '/admin/utilisateurs'] },
  admin: { email: 'admin@guiss.sn', routes: ['/administration', '/admin/utilisateurs', '/administration/permissions', ...JOURNAUX, '/administration/qualite', '/gestion/rendez-vous', '/parametres/canaux-assistant', '/administration/propositions-ia', '/parametres', '/notifications', '/profil'] },
  superuser: { email: 'superuser@guiss.sn', routes: ['/administration', '/tableau-de-bord', '/a-relire', '/patients', '/analytics', '/signalements'] },
};
const TELEPHONE: Record<string, string[]> = {
  docteur: ['/tableau-de-bord', '/patients', '/patients/{patient}', '/exams', '/exams/adult/{adulte}', '/exams/child/{enfant}', '/gestion/rendez-vous', '/facturation', '/analytics', '/parametres', '/profil'],
  admin: ['/administration', '/admin/utilisateurs', '/administration/permissions'],
  technicien: ['/', '/ma-journee', '/exams', '/exams/adult/{adulte}'],
};

async function jeton(request: APIRequestContext, email: string) {
  const r = await request.post(`${API}/auth/jwt/login/`, { data: { email, password: MDP } });
  return ((await r.json()) as { access: string }).access;
}
async function premier(request: APIRequestContext, acces: string, chemin: string) {
  const r = await request.get(`${API}${chemin}`, { headers: { Authorization: `Bearer ${acces}` } });
  if (!r.ok()) return `0?${chemin}=${r.status()}`;
  const d = (await r.json()) as { results?: { id: number }[] } | { id: number }[];
  const l = Array.isArray(d) ? d : (d.results ?? []);
  return String(l[0]?.id ?? 0);
}
async function photo(page: Page, role: string, route: string, suffixe = '') {
  const erreurs: string[] = [];
  const surErreur = (e: Error) => erreurs.push(e.message.slice(0, 200));
  page.on('pageerror', surErreur);
  try {
    await page.goto(route, { timeout: 60_000 });
    await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => undefined);
    await page.waitForTimeout(800);
    const nom = `${role}${suffixe}${route.replace(/[^a-z0-9]+/gi, '_')}`;
    await test.info().attach(nom, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
    // Ce que lit la personne, et ce qui se voit mal : texte coupé, contraste.
    const lu = await page.evaluate(() => {
      const lum = (c: number[]) => {
        const [r, v, b] = c.map((x) => { const y = x / 255; return y <= 0.03928 ? y / 12.92 : ((y + 0.055) / 1.055) ** 2.4; });
        return 0.2126 * r + 0.7152 * v + 0.0722 * b;
      };
      const rvb = (t: string) => (t.match(/[\d.]+/g) ?? []).map(Number);
      const fond = (e: Element | null): number[] => {
        for (let n = e; n; n = n.parentElement) { const c = rvb(getComputedStyle(n).backgroundColor); if (c.length === 3 || (c[3] ?? 0) > 0.9) return c.slice(0, 3); }
        return [255, 255, 255];
      };
      const defauts: string[] = [];
      for (const e of Array.from(document.querySelectorAll('body *'))) {
        const h = e as HTMLElement;
        const texte = Array.from(h.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent?.trim()).join(' ').trim();
        const r = h.getBoundingClientRect();
        if (!texte || r.width < 3 || r.height < 3) continue;
        const st = getComputedStyle(h);
        if (st.visibility === 'hidden' || st.opacity === '0') continue;
        if (r.right > window.innerWidth + 1 && !h.closest('[class*="overflow-x-auto"],[class*="overflow-auto"]')) defauts.push(`DEHORS ${texte.slice(0, 40)}`);
        if (h.scrollWidth > h.clientWidth + 2 && st.overflowX === 'hidden') defauts.push(`COUPE ${texte.slice(0, 40)}`);
        const a = lum(rvb(st.color).slice(0, 3)); const b = lum(fond(h));
        const k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        if (k < 4.4 && !h.closest('[disabled],[aria-disabled="true"],[aria-hidden="true"]')) defauts.push(`CONTRASTE ${k.toFixed(1)} ${texte.slice(0, 30)}`);
      }
      const nav = Array.from(document.querySelectorAll('[data-sidebar] a, [data-sidebar] button, [data-sidebar="group-label"]')).map((x) => (x as HTMLElement).innerText.trim()).filter(Boolean);
      const corps = (document.querySelector('main') ?? document.body) as HTMLElement;
      return { nav: Array.from(new Set(nav)).join(' | '), corps: corps.innerText.replace(/\n+/g, ' / ').slice(0, 1800), defauts: Array.from(new Set(defauts)).slice(0, 12) };
    });
    console.log(`LU ${nom} :: ${lu.corps}`);
    if (!suffixe) console.log(`MENU ${nom} :: ${lu.nav}`);
    if (lu.defauts.length) console.log(`VOIR ${nom} :: ${lu.defauts.join(' ; ')}`);
    const debord = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    console.log(`CAPTURE ${nom} -> ${new URL(page.url()).pathname} debord=${debord} erreurs=${erreurs.join(' | ')}`);
  } catch (e) {
    console.log(`CAPTURE-ECHEC ${role} ${route} ${(e as Error).message.slice(0, 160)}`);
  } finally {
    page.off('pageerror', surErreur);
  }
}

for (const [role, { email, routes }] of Object.entries(ROLES)) {
  test(`captures ${role}`, async ({ browser, request }) => {
    test.setTimeout(900_000);
    const acces = await jeton(request, role === 'admin' ? email : 'docteur1@guiss.sn');
    const ids: Record<string, string> = {
      patient: await premier(request, acces, '/depistage/patients/?limit=1'),
      adulte: await premier(request, acces, '/depistage/examens/adultes/?limit=1'),
      enfant: await premier(request, acces, '/depistage/examens/enfants/?limit=1'),
      facture: await premier(request, acces, '/billing/factures/?limit=1'),
    };
    console.log(`IDS ${role} ${JSON.stringify(ids)}`);
    const remplir = (r: string) => r.replace(/\{(\w+)\}/g, (_, c: string) => ids[c] ?? '0');
    const contexte = await browser.newContext({ storageState: { cookies: [], origins: [] }, viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:3000' });
    const page = await contexte.newPage();
    await page.goto('/auth/login');
    await page.waitForLoadState('networkidle');
    await page.fill('#email', email);
    await page.fill('#password', MDP);
    await page.getByRole('button', { name: /se connecter/i }).click();
    await page.waitForURL((u) => !u.pathname.startsWith('/auth/login'), { timeout: 30_000 }).catch(() => undefined);
    await page.getByRole('button', { name: /ouvrir mon espace/i }).click({ timeout: 3000 }).catch(() => undefined);
    await page.waitForLoadState('networkidle').catch(() => undefined);
    for (const r of routes) await photo(page, role, remplir(r));
    if (TELEPHONE[role]) {
      await page.setViewportSize({ width: 375, height: 800 });
      for (const r of TELEPHONE[role]) await photo(page, role, remplir(r), '_tel');
    }
    await contexte.close();
  });
}

test('captures sans connexion', async ({ browser }) => {
  test.setTimeout(300_000);
  const contexte = await browser.newContext({ storageState: { cookies: [], origins: [] }, viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:3000' });
  const page = await contexte.newPage();
  for (const r of ['/auth/login', '/auth/forgot-password', '/auth/reset-password', '/auth/reset-password?uid=x&token=y']) await photo(page, 'anonyme', r);
  await contexte.close();
});
