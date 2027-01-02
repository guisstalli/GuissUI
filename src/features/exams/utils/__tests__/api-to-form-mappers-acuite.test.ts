import { describe, expect, it } from 'vitest';

import {
  mapPlaintesApiToForm,
  mapRefractionApiToForm,
  mapVisualAcuityApiToForm,
} from '../api-to-form-mappers';
import { mapVisualAcuityFormToApi } from '../form-to-api-mappers';

describe('mapVisualAcuityApiToForm — Parinaud et stades', () => {
  it('lit le Parinaud par œil', () => {
    const form = mapVisualAcuityApiToForm({
      parinaud_od: '2.0',
      parinaud_og: '3.0',
      parinaud_odg: '1.5',
    });
    expect(form).toMatchObject({
      parinaud_od: 2,
      parinaud_og: 3,
      parinaud_odg: 1.5,
    });
  });

  it('un dossier ancien (seul `parinaud`) se lit comme « deux yeux »', () => {
    const form = mapVisualAcuityApiToForm({ parinaud: '5.0' });
    expect(form?.parinaud_odg).toBe(5);
    expect(form?.parinaud_od).toBeUndefined();
  });

  it('lit les stades sans et avec lunettes', () => {
    const form = mapVisualAcuityApiToForm({
      avsc_od: '0.000',
      avsc_od_stade: 'cld',
      avac_og: '0.000',
      avac_og_stade: 'pl_plus',
    });
    expect(form?.avsc_od_stade).toBe('cld');
    expect(form?.avac_og_stade).toBe('pl_plus');
  });

  it('un stade inconnu est ignoré (null) plutôt que de casser le formulaire', () => {
    const form = mapVisualAcuityApiToForm({ avsc_od_stade: 'inconnu' });
    expect(form?.avsc_od_stade).toBeNull();
  });
});

describe('réponse « correction » de l’acuité', () => {
  it.each([null, false, true])('%s revient telle quelle', (correction) => {
    const form = mapVisualAcuityApiToForm({ avsc_od: '0.8', correction });
    expect(mapVisualAcuityFormToApi(form!).correction).toBe(correction);
  });

  it('sans réponse, ce n’est pas « non »', () => {
    expect(mapVisualAcuityFormToApi({ avsc_od: 0.8 }).correction).toBeNull();
  });
});

describe('mapRefractionApiToForm — cycloplégie', () => {
  it.each([true, false])('lit cycloplegie = %s', (valeur) => {
    expect(mapRefractionApiToForm({ cycloplegie: valeur })?.cycloplegie).toBe(
      valeur,
    );
  });

  it('absent ou null se lit « non renseigné » (null), jamais « non »', () => {
    expect(mapRefractionApiToForm({})?.cycloplegie).toBeNull();
    expect(
      mapRefractionApiToForm({ cycloplegie: null })?.cycloplegie,
    ).toBeNull();
  });
});

describe('mapPlaintesApiToForm — type de ptosis', () => {
  it('lit les trois types de l API', () => {
    for (const type of ['leger', 'modere', 'severe']) {
      expect(
        mapPlaintesApiToForm({
          eye_symptom: [],
          diplopie: false,
          ptosis: true,
          ptosis_type: type,
        })?.ptosis_type,
      ).toBe(type);
    }
  });

  it('un type inconnu (ancienne liste) se lit « pas de type »', () => {
    expect(
      mapPlaintesApiToForm({
        eye_symptom: [],
        diplopie: false,
        ptosis: true,
        ptosis_type: 'moyen',
      })?.ptosis_type,
    ).toBeNull();
  });
});
