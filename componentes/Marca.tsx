const SIMBOLO =
  "M0 557A557 557 0 1 0 1114 557A557 557 0 1 0 0 557ZM799.6 179.2A449 449 0 0 0 557 108A449 449 0 0 0 557 1006A449 449 0 0 0 879.5 244.6L842.7 284.3A395 395 0 0 1 557 952A395 395 0 0 1 557 162A395 395 0 0 1 684.9 183.3L554 261L734 662L669 693L446 593L446 474L392 474L392 627L670 752L804 687L622 283Z";

/** Símbolo tirado do BRANDING BOOK LHC. Uma cor só, nunca deformar. */
export function Simbolo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1114 1114" className={className} aria-hidden="true" fill="currentColor">
      <path fillRule="evenodd" d={SIMBOLO} />
    </svg>
  );
}
