"use client";

import React from "react";

export function ButtonClickMetrics() {
  React.useEffect(() => {
    function recordClick(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;

      const control = event.target.closest("[data-button-metric]");
      const button = control?.getAttribute("data-button-metric");
      if (
        !button ||
        control?.closest(':disabled, [aria-disabled="true"], [inert]')
      )
        return;

      navigator.sendBeacon(
        `/button-click?button=${encodeURIComponent(button)}`,
      );
    }

    document.addEventListener("click", recordClick, true);
    return () => document.removeEventListener("click", recordClick, true);
  }, []);

  return null;
}
export type ButtonClickMetrics = typeof ButtonClickMetrics;
