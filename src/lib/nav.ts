export const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/collection", label: "Collection" },
  { href: "/tournaments", label: "Tournaments" },
  { href: "/about", label: "About" },
] as const;

export function isActivePath(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
