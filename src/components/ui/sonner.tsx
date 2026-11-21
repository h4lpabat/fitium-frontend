import { useEffect, useState } from "react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

type DocumentTheme = "light" | "dark";

function getDocumentTheme(): DocumentTheme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function Toaster(props: ToasterProps) {
  const [theme, setTheme] = useState<DocumentTheme>(getDocumentTheme);

  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => {
      setTheme(root.classList.contains("dark") ? "dark" : "light");
    });

    observer.observe(root, { attributes: true, attributeFilter: ["class"] });

    return () => observer.disconnect();
  }, []);

  return (
    <Sonner
      theme={theme}
      position="top-right"
      closeButton
      richColors
      containerAriaLabel="Notificaciones"
      toastOptions={{
        closeButtonAriaLabel: "Cerrar notificación",
        classNames: {
          toast: "font-sans",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
