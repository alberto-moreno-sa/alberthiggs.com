/** These URLs come from the CMS, and React doesn't sanitise href schemes. */

const SAFE_LINK_PROTOCOLS = new Set(["https:", "http:"]);
const SAFE_CONTACT_PROTOCOLS = new Set(["mailto:", "tel:"]);

const protocolOf = (value: string): string | undefined => {
  try {
    return new URL(value).protocol;
  } catch {
    return undefined;
  }
};

export const safeHttpUrl = (value?: string): string | undefined => {
  if (!value) return undefined;
  const protocol = protocolOf(value.trim());
  return protocol && SAFE_LINK_PROTOCOLS.has(protocol)
    ? value.trim()
    : undefined;
};

export const safeContactUrl = (
  scheme: "mailto" | "tel",
  value?: string,
): string | undefined => {
  if (!value) return undefined;

  const cleaned =
    scheme === "tel" ? value.replace(/[\s()-]/g, "") : value.trim();
  if (!cleaned || /\s/.test(cleaned)) return undefined;

  // Either one could inject mailto headers (Bcc, Subject).
  if (/[?%]/.test(cleaned)) return undefined;

  const protocol = protocolOf(`${scheme}:${cleaned}`);
  return protocol && SAFE_CONTACT_PROTOCOLS.has(protocol)
    ? `${scheme}:${cleaned}`
    : undefined;
};
