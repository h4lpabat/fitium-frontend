const dateFormatter = new Intl.DateTimeFormat("es-ES", {
  day: "2-digit",
  month: "long",
  year: "numeric",
});

/** Compact date ("13 dic 2026") for narrow controls such as date-picker triggers. */
const shortDateFormatter = new Intl.DateTimeFormat("es-ES", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "long",
  timeStyle: "short",
});

const timeFormatter = new Intl.DateTimeFormat("es-ES", {
  hour: "2-digit",
  minute: "2-digit",
});

/**
 * Formato único de moneda del proyecto.
 *
 * Fitium opera únicamente en pesos colombianos (COP), que no usan centavos.
 * Todos los importes se redondean a pesos enteros antes de mostrarse.
 */
const currencyFormatter = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

function roundCurrency(amount: number) {
  const rounded = Math.round(amount);

  return Object.is(rounded, -0) ? 0 : rounded;
}

function formatDate(date: Date) {
  return dateFormatter.format(date);
}

function formatShortDate(date: Date) {
  return shortDateFormatter.format(date);
}

function formatDateTime(date: Date) {
  return dateTimeFormatter.format(date);
}

function formatTime(date: Date) {
  return timeFormatter.format(date);
}

function formatCurrency(amount: number) {
  return currencyFormatter.format(roundCurrency(amount));
}

function formatSignedCurrency(amount: number) {
  const rounded = roundCurrency(amount);

  if (rounded === 0) {
    return formatCurrency(0);
  }

  const sign = rounded > 0 ? "+" : "-";

  return `${sign}${formatCurrency(Math.abs(rounded))}`;
}

export {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatShortDate,
  formatSignedCurrency,
  formatTime,
  roundCurrency,
};
