/** Harbor Docks night plates for the guest landing. Spec paths live under assets/cartoon/locations. */

export function cartoonHeroPlatePath(variant: "desktop" | "mobile"): string {
  return variant === "desktop"
    ? "/images/eldoria/cartoon/locations/location-harbor-docks-night.webp"
    : "/images/eldoria/cartoon/locations/location-harbor-docks-night-mobile.webp"
}
