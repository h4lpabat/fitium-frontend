export type StatusToggleEntity = {
  /** Lowercase singular noun: "categoría", "plan", "producto". */
  noun: string;
  gender: "feminine" | "masculine";
};

export type StatusToggleCopy = {
  title: string;
  actionLabel: string;
  questionStart: string;
  toggled: string;
  alreadyInTarget: string;
  notFound: string;
};

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** User-visible texts of the activate/deactivate confirmation. */
export function getStatusToggleCopy(
  { noun, gender }: StatusToggleEntity,
  isDeactivating: boolean,
): StatusToggleCopy {
  const isFeminine = gender === "feminine";
  const article = isFeminine ? "la" : "el";
  const demonstrative = isFeminine ? "Esta" : "Este";
  const verb = isDeactivating ? "desactivar" : "activar";
  const participle = isDeactivating
    ? isFeminine
      ? "desactivada"
      : "desactivado"
    : isFeminine
      ? "activada"
      : "activado";
  const targetState = isDeactivating
    ? isFeminine
      ? "desactivada"
      : "desactivado"
    : isFeminine
      ? "activa"
      : "activo";

  return {
    title: `${capitalize(verb)} ${noun}`,
    actionLabel: capitalize(verb),
    questionStart: `¿Seguro que deseas ${verb} ${article} ${noun}`,
    toggled: `${capitalize(noun)} ${participle}`,
    alreadyInTarget: `${demonstrative} ${noun} ya estaba ${targetState}`,
    notFound: `${demonstrative} ${noun} ya no existe`,
  };
}
