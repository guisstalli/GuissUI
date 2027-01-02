'use client';

import { useFormContext, useWatch } from 'react-hook-form';

import {
  BiomicroscopieOeil,
  Precisez,
  type Structure,
} from './biomicroscopie-oeil';
import { ChoixChamp } from './choix-champ';

interface BiomicroscopyAnteriorFormProps {
  /** « od.bp_sg_anterieur » ou « og.bp_sg_anterieur ». */
  namePrefix: string;
  eyeLabel: string;
}

const STRUCTURES: readonly Structure[] = [
  {
    champ: 'cornee',
    libelle: 'Cornée',
    options: [
      ['NORMAL', 'Normale'],
      ['OPACITE_AXE', "Opacité dans l'axe"],
      ['OPACITE_PERIPHERIE', 'Opacité en périphérie'],
      ['OPACITE_TOTALE', 'Opacité totale'],
      ['AUTRE', 'Autre'],
    ],
    precision: { si: 'AUTRE', champ: 'cornee_autre' },
  },
  {
    champ: 'profondeur',
    libelle: 'Profondeur CA',
    options: [
      ['NORMALE', 'Normale'],
      ['REDUITE', 'Réduite'],
      ['AUGMENTEE', 'Augmentée'],
      ['ASYMETRIQUE', 'Asymétrique'],
    ],
  },
  {
    champ: 'transparence',
    libelle: 'Transparence',
    options: [
      ['NORMAL', 'Normale'],
      ['ANORMALE', 'Anormale'],
    ],
  },
  {
    champ: 'pupille',
    libelle: 'Pupille',
    options: [
      ['NORMAL', 'Normale'],
      ['MYOSIS', 'Myosis'],
      ['MYDRIASE', 'Mydriase'],
    ],
  },
  {
    champ: 'axe_visuel',
    libelle: 'Axe visuel',
    options: [
      ['DEGAGE', 'Dégagé'],
      ['OBSTRUE', 'Obstrué'],
      ['LEUCOCORIE', 'Leucocorie'],
    ],
  },
  {
    champ: 'rpm',
    libelle: 'RPM',
    options: [
      ['NORMAL', 'Normal'],
      ['LENT', 'Lent'],
      ['ABOLI', 'Aboli'],
    ],
  },
  {
    champ: 'iris',
    libelle: 'Iris',
    options: [
      ['NORMAL', 'Normal'],
      ['IRIDODONESIS', 'Iridodonésis'],
      ['RUBEOSE', 'Rubéose'],
      ['SYNECHIES', 'Synéchies'],
      ['AUTRES', 'Autres'],
    ],
    precision: { si: 'AUTRES', champ: 'iris_autres' },
  },
  {
    champ: 'cristallin',
    libelle: 'Cristallin',
    options: [
      ['NORMAL', 'Normal'],
      ['OPAQUE', 'Opaque'],
      ['COLOBOME', 'Colobome'],
      ['APHAKIE', 'Aphakie'],
      ['PSEUDOPHAKIE', 'Pseudophakie'],
    ],
  },
  {
    champ: 'position_cristallin',
    libelle: 'Position cristallin',
    options: [
      ['NORMALE', 'Normale'],
      ['ECTOPIE', 'Ectopie'],
      ['LUXATION_SUBLUXATION_ANTERIEURE', 'Luxation / subluxation antérieure'],
      [
        'LUXATION_SUBLUXATION_POSTERIEURE',
        'Luxation / subluxation postérieure',
      ],
    ],
  },
];

const ANOMALIE = [
  'type_anomalie_value',
  'type_anomalie_autre',
  'quantite_anomalie',
] as const;

export function BiomicroscopyAnteriorForm({
  namePrefix,
  eyeLabel,
}: BiomicroscopyAnteriorFormProps) {
  const form = useFormContext();
  const [transparence, typeAnomalie] = useWatch({
    control: form.control,
    name: [`${namePrefix}.transparence`, `${namePrefix}.type_anomalie_value`],
  });
  const vider = (champ: string) =>
    form.setValue(`${namePrefix}.${champ}`, null);

  return (
    <BiomicroscopieOeil
      namePrefix={namePrefix}
      eyeLabel={eyeLabel}
      segment="Segment antérieur"
      structures={STRUCTURES}
      autresDetails={ANOMALIE}
      onStructure={(champ, valeur) => {
        if (champ === 'transparence' && valeur !== 'ANORMALE') {
          ANOMALIE.forEach(vider);
        }
      }}
    >
      {transparence === 'ANORMALE' && (
        <div
          role="group"
          aria-label={`${eyeLabel}, transparence anormale`}
          className="grid gap-3 border-l-2 border-warning pl-3 min-[420px]:grid-cols-2"
        >
          <ChoixChamp
            obligatoire
            name={`${namePrefix}.type_anomalie_value`}
            sujet={eyeLabel}
            libelle="Type d'anomalie"
            options={[
              ['PIGMENTS', 'Pigments'],
              ['HYPHEMA', 'Hyphéma'],
              ['HYPOPION', 'Hypopion'],
              ['AUTRE', 'Autre'],
            ]}
            onChoisir={(type) =>
              type !== 'AUTRE' && vider('type_anomalie_autre')
            }
          />
          {typeAnomalie === 'AUTRE' && (
            <Precisez
              name={`${namePrefix}.type_anomalie_autre`}
              sujet={`${eyeLabel}, type d'anomalie`}
            />
          )}
          <ChoixChamp
            obligatoire
            name={`${namePrefix}.quantite_anomalie`}
            sujet={eyeLabel}
            libelle="Quantité"
            options={[
              ['MINIME', 'Minime'],
              ['ATTEIGNANT_AIR_PUPILLAIRE', "Atteignant l'aire pupillaire"],
              ['RECOUVRANT_PUPILLE', 'Recouvrant la pupille'],
            ]}
          />
        </div>
      )}
    </BiomicroscopieOeil>
  );
}
