export const parseId = (
  value: string | string[]
): number => {
  const idValue = Array.isArray(value) ? value[0] : value
  return Number(idValue)
}