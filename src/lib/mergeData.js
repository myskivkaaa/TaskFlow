// Перевірка рівності даних незалежно від порядку ключів
export function isEqual(a, b) {
  if (a === b) return true;

  if (
    a === null ||
    b === null ||
    typeof a !== 'object' ||
    typeof b !== 'object'
  ) {
    return false;
  }

  if (Array.isArray(a) !== Array.isArray(b)) {
    return false;
  }

  const keysA = Object.keys(a);
  const keysB = Object.keys(b);

  if (keysA.length !== keysB.length) {
    return false;
  }

  return keysA.every(
    (key) =>
      Object.prototype.hasOwnProperty.call(b, key) &&
      isEqual(a[key], b[key])
  );
}

function isObject(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
  );
}

function isIdArray(value) {
  return (
    Array.isArray(value) &&
    value.every(
      (item) => isObject(item) && item.id != null
    ) &&
    new Set(value.map((item) => item.id)).size ===
      value.length
  );
}

// Об'єднання локальних і серверних змін
export function mergeData(base, local, remote) {
  // Локально нічого не змінювали
  if (isEqual(base, local)) return remote;

  // На сервері нічого не змінювали
  if (isEqual(base, remote)) return local;

  // Обидва пристрої мають однакові дані
  if (isEqual(local, remote)) return local;

  // Якщо елемент видалено — залишаємо видаленим
  if (local === undefined || remote === undefined) {
    if (base !== undefined) return undefined;
    return local === undefined ? remote : local;
  }

  // Об'єднання завдань, подій, звичок і блоків за ID
  if (
    isIdArray(base) &&
    isIdArray(local) &&
    isIdArray(remote)
  ) {
    const baseMap = new Map(
      base.map((item) => [item.id, item])
    );

    const localMap = new Map(
      local.map((item) => [item.id, item])
    );

    const remoteMap = new Map(
      remote.map((item) => [item.id, item])
    );

    const ids = new Set([
      ...remoteMap.keys(),
      ...localMap.keys(),
    ]);

    return [...ids]
      .map((id) =>
        mergeData(
          baseMap.get(id),
          localMap.get(id),
          remoteMap.get(id)
        )
      )
      .filter((item) => item !== undefined);
  }

  // Об'єднання окремих полів об'єкта
  if (
    isObject(base) &&
    isObject(local) &&
    isObject(remote)
  ) {
    const result = {};

    const keys = new Set([
      ...Object.keys(base),
      ...Object.keys(local),
      ...Object.keys(remote),
    ]);

    for (const key of keys) {
      const value = mergeData(
        base[key],
        local[key],
        remote[key]
      );

      if (value !== undefined) {
        result[key] = value;
      }
    }

    return result;
  }

  // При конфлікті одного поля залишаємо локальну зміну
  return local;
}