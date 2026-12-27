import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import { findSaleByNumber, getSaleSearchErrorMessage } from "../api/sale.api";
import { formatSaleNumber, parseSaleNumber } from "../utils/sale-number";

const INVALID_SALE_NUMBER_MESSAGE =
  "Escribe un número de venta, por ejemplo V-000045.";

/** Finds a sale of any day by its number and opens its detail. */
export function useSaleNumberSearch() {
  const navigate = useNavigate();
  const [numberText, setNumberText] = useState("");
  const [errorMessage, setErrorMessage] = useState<string>();
  const searchMutation = useMutation({
    mutationFn: (saleNumber: number) => findSaleByNumber(saleNumber),
    // Offline it fails at once; by default it would wait for the connection.
    networkMode: "always",
  });

  function handleNumberChange(nextNumberText: string) {
    setNumberText(nextNumberText);
    setErrorMessage(undefined);
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const saleNumber = parseSaleNumber(numberText);

    if (saleNumber === null) {
      setErrorMessage(INVALID_SALE_NUMBER_MESSAGE);
      return;
    }

    setErrorMessage(undefined);
    // Callbacks here, not in `useMutation`: these only run while the form is on
    // screen, so a late answer never moves a user who left.
    searchMutation.mutate(saleNumber, {
      onSuccess: (sale) => {
        if (sale) {
          void navigate(`/ventas/${encodeURIComponent(sale.id)}`);
          return;
        }
        setErrorMessage(`No existe la venta ${formatSaleNumber(saleNumber)}.`);
      },
      onError: (error) => setErrorMessage(getSaleSearchErrorMessage(error)),
    });
  }

  return {
    numberText,
    errorMessage,
    isSearching: searchMutation.isPending,
    handleNumberChange,
    handleSearchSubmit,
  };
}
