export function Filigree() {
  const path =
    "M2 34V6C2 3.8 3.8 2 6 2H34M2 14C8 14 14 8 14 2M8 22C12 18 18 12 22 8"
  return (
    <>
      <svg className="eldoria-filigree eldoria-filigree-tl" viewBox="0 0 36 36" fill="none" aria-hidden>
        <path d={path} stroke="currentColor" strokeWidth="2" />
      </svg>
      <svg className="eldoria-filigree eldoria-filigree-tr" viewBox="0 0 36 36" fill="none" aria-hidden>
        <path d={path} stroke="currentColor" strokeWidth="2" />
      </svg>
      <svg className="eldoria-filigree eldoria-filigree-bl" viewBox="0 0 36 36" fill="none" aria-hidden>
        <path d={path} stroke="currentColor" strokeWidth="2" />
      </svg>
      <svg className="eldoria-filigree eldoria-filigree-br" viewBox="0 0 36 36" fill="none" aria-hidden>
        <path d={path} stroke="currentColor" strokeWidth="2" />
      </svg>
    </>
  )
}
