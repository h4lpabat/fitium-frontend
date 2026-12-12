import axios from "axios";

import { getApiErrorMessage } from "@/shared/api/http";

const HTTP_BAD_REQUEST = 400;

/**
 * Error text of a dashboard widget. The backend answers 400 when the period
 * is not allowed (daily series over 366 days, other ranges over 5 years,
 * years outside 2000..2100, start after end): the presets stay inside, so
 * reaching it means a wrong computer clock or a future preset; say what
 * happened and how to recover.
 */
export function getDashboardErrorMessage(error: unknown, fallback: string): string {
  const message = getApiErrorMessage(error, fallback);

  if (axios.isAxiosError(error) && error.response?.status === HTTP_BAD_REQUEST) {
    const reason = message.replace(/\.\s*$/, "");

    return `El servidor no aceptó el periodo elegido: ${reason}. Elige un periodo más corto o revisa la fecha y hora del equipo.`;
  }

  return message;
}
