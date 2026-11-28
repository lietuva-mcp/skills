const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g

/**
 * A phone: a "+" and 8 to 15 digits, or 9 to 16 from a leading 0, spaces, dots, hyphens or brackets between them. A
 * year, a price or a distance reads otherwise and stays. Tune it to the numbers the site's own country writes.
 */
const PHONE = /\+\d(?:[\s.()-]{0,2}\d){7,14}\b|\(?\b0(?:[\s.()-]{0,2}\d){8,15}\b/g

/** Text people wrote on the site, with the phones and e-mail addresses they put in it removed. */
export function withoutContacts(text: string): string {
  return text.replace(EMAIL, '[email removed]').replace(PHONE, '[phone removed]')
}
