import { cadetLevel } from './challenge-xp.ts';

export const adoptionLevel = 5;
export const growthStep = 150;
export const speciesNames = {
  dog: 'Puppy',
  cat: 'Kitten',
  rabbit: 'Rabbit',
  fox: 'Fox',
  duck: 'Duck',
  tortoise: 'Tortoise',
} as const;
export type CompanionSpecies = keyof typeof speciesNames;
export const speciesList = Object.keys(speciesNames) as CompanionSpecies[];
export const growthStages = ['New friend', 'Trail scarf', 'Field satchel', 'Campus star'] as const;
export type Companion = { species: CompanionSpecies; adoptedAtXP: number };

export function adoptCompanion(
  species: CompanionSpecies,
  xp: number,
  current?: Companion,
): Companion | undefined {
  if (current || cadetLevel(xp).level < adoptionLevel) return current;
  return { species, adoptedAtXP: xp };
}

export function restoreCompanion(value: unknown, xp: number): Companion | undefined {
  if (!value || typeof value !== 'object') return;
  const { species, adoptedAtXP } = value as Partial<Companion>;
  if (
    !species ||
    !Object.hasOwn(speciesNames, species) ||
    typeof adoptedAtXP !== 'number' ||
    !Number.isSafeInteger(adoptedAtXP) ||
    adoptedAtXP > xp ||
    cadetLevel(adoptedAtXP).level < adoptionLevel
  )
    return;
  return { species, adoptedAtXP };
}

export function companionGrowth(pet: Companion, xp: number) {
  const gained = Math.max(0, xp - pet.adoptedAtXP);
  const level = Math.min(growthStages.length, 1 + Math.floor(gained / growthStep));
  return { level, progress: level === growthStages.length ? growthStep : gained % growthStep };
}
