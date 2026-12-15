// Preserve the original location in saves and route comparisons. Only labels
// and new travel requests use the everyday name. Never rewrite a transcript.
export function placeLabel(name: string) {
  return name.replace(/\bLantern Quay\b/gi, "Harbor Docks")
}

export function savedPlace(name: string) {
  return /^(?:the )?harbou?r docks?$/i.test(name.trim()) ? "Lantern Quay" : name
}
