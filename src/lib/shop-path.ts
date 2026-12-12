const SHOP_PREFIXES = ['/magazin', '/cos', '/plata-simulata', '/comanda']

/** The shop pages carry their own header; the Scena header is hidden there. */
export function isShopPath(pathname: string): boolean {
  return SHOP_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))
}
