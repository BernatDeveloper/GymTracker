/**
 * Forma mínima que necesita esta lógica: algo con posición y, opcionalmente, grupo de
 * superserie. La usan tanto `RoutineExercise` (editor de rutina) como `SessionExercise`
 * (control del entreno en vivo, Fase 10), así que todo aquí es genérico sobre `T`.
 */
export interface PlanShape {
  order: number
  supersetGroup?: string
}

/** ¿El ejercicio en `index` está unido al siguiente en la misma superserie? */
export function isLinkedToNext<T extends PlanShape>(exercises: T[], index: number): boolean {
  const current = exercises[index]
  const next = exercises[index + 1]
  return Boolean(current?.supersetGroup) && current.supersetGroup === next?.supersetGroup
}

/**
 * Reconstruye `supersetGroup` a partir de qué pares consecutivos están unidos.
 * Cada tramo unido de 2+ ejercicios recibe un id de grupo nuevo; los sueltos quedan sin grupo.
 */
function regroup<T extends PlanShape>(exercises: T[], linked: boolean[]): T[] {
  const result = exercises.map((exercise) => ({ ...exercise }))
  let i = 0
  while (i < result.length) {
    let j = i
    while (j < result.length - 1 && linked[j]) j++
    const groupId = j > i ? crypto.randomUUID() : undefined
    for (let k = i; k <= j; k++) result[k].supersetGroup = groupId
    i = j + 1
  }
  return result
}

function linksFrom<T extends PlanShape>(exercises: T[]): boolean[] {
  return exercises.slice(0, -1).map((_, i) => isLinkedToNext(exercises, i))
}

/** Alterna si el ejercicio en `index` forma superserie con el siguiente. */
export function toggleLinkWithNext<T extends PlanShape>(exercises: T[], index: number): T[] {
  const linked = linksFrom(exercises)
  linked[index] = !linked[index]
  return regroup(exercises, linked)
}

/**
 * Recalcula los grupos a partir de la adyacencia actual. Úsalo tras reordenar o borrar,
 * para que un grupo cuyos miembros ya no son contiguos se disuelva correctamente.
 */
export function sanitizeSupersets<T extends PlanShape>(exercises: T[]): T[] {
  return regroup(exercises, linksFrom(exercises))
}

export interface RoutineBlockItem<T> {
  exercise: T
  index: number
}

export type RoutineBlock<T> =
  | { type: 'single'; item: RoutineBlockItem<T> }
  | { type: 'superset'; items: RoutineBlockItem<T>[] }

/** Agrupa la lista ordenada de ejercicios en bloques (sueltos o superseries) para pintarlos. */
export function computeBlocks<T extends PlanShape>(exercises: T[]): RoutineBlock<T>[] {
  const blocks: RoutineBlock<T>[] = []
  let i = 0
  while (i < exercises.length) {
    const group = exercises[i].supersetGroup
    if (group) {
      let j = i
      while (j < exercises.length && exercises[j].supersetGroup === group) j++
      blocks.push({
        type: 'superset',
        items: exercises.slice(i, j).map((exercise, k) => ({ exercise, index: i + k })),
      })
      i = j
    } else {
      blocks.push({ type: 'single', item: { exercise: exercises[i], index: i } })
      i++
    }
  }
  return blocks
}
