import { useEffect, useRef } from "react";

import type { SaleCancellationAvailability } from "../utils/sale-cancellation";
import type { SalePaymentAvailability } from "../utils/sale-payment";

/** Availability of a form screen: `"allowed"` shows the form, `"checking"` a skeleton. */
type FormScreenAvailability = SaleCancellationAvailability | SalePaymentAvailability;

/**
 * When the cancel or payment form is replaced by another state (e.g. a 409 reloaded the
 * sale and it was already cancelled, or its register closed), the focused
 * button disappears and focus would fall to `<body>`. This moves it to the
 * heading of the new state. Opening the page directly on a state does not
 * move focus. Returns the ref of the container that holds the state.
 */
export function useFocusStateAfterFormReplaced(
  availability: FormScreenAvailability,
) {
  const stateContainerRef = useRef<HTMLDivElement>(null);
  const previousAvailabilityRef = useRef(availability);
  // Set when the form goes away; kept through "checking" (a skeleton, no
  // heading) until a state with a heading shows up.
  const isFocusPendingRef = useRef(false);

  useEffect(() => {
    if (previousAvailabilityRef.current === "allowed" && availability !== "allowed") {
      isFocusPendingRef.current = true;
    }
    previousAvailabilityRef.current = availability;

    if (availability === "allowed") {
      isFocusPendingRef.current = false;
      return;
    }
    if (!isFocusPendingRef.current || availability === "checking") {
      return;
    }

    const stateHeading =
      stateContainerRef.current?.querySelector<HTMLElement>("h1, h2");

    if (stateHeading) {
      isFocusPendingRef.current = false;
      stateHeading.setAttribute("tabindex", "-1");
      stateHeading.focus();
    }
  }, [availability]);

  return stateContainerRef;
}
