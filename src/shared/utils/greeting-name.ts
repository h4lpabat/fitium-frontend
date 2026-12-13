import { formatPersonName, isPersonNameParticle } from "@/shared/utils/display-text";

/** First name for the greeting; the full name when it starts with a particle ("De la Hoz"). */
export function getGreetingName(userName: string | null | undefined): string {
  const formattedName = formatPersonName(userName);
  const firstWord = formattedName.split(" ")[0] ?? "";

  return isPersonNameParticle(firstWord) ? formattedName : firstWord;
}

/** "Hola, Ana." without doubling the dot of names that end in initials ("Hola, J.P."); "" for a blank name. */
export function buildGreeting(userName: string | null | undefined): string {
  const greetingName = getGreetingName(userName);

  if (!greetingName) return "";

  const greetingEnd = greetingName.endsWith(".") ? "" : ".";

  return `Hola, ${greetingName}${greetingEnd}`;
}
