function toCanonicalValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(toCanonicalValue);
  }

  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, fieldValue]) => fieldValue !== undefined)
        .sort(([firstKey], [secondKey]) => firstKey.localeCompare(secondKey))
        .map(([key, fieldValue]) => [key, toCanonicalValue(fieldValue)]),
    );
  }

  return value;
}

/**
 * Text that is equal for two requests with the same content, whatever the
 * order of their fields (a request read back from storage may list them in
 * another order). Used to tell a re-send of the same charge from a new one.
 */
export function getRequestSignature(request: unknown): string {
  return JSON.stringify(toCanonicalValue(request));
}
