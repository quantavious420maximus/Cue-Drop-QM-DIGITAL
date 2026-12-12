/** Why a row, a move or an invitation is refused. The screen says each one in its own language (`oam.e.<code>`); the sentence here is what the domain answers with. */
export const ERROR_TEXT = {
  NAME_MISSING: 'Lipsește numele.',
  NAME_LONG: 'Numele e prea lung.',
  EMAIL_BAD: 'Adresa de e-mail nu arată bine.',
  PHONE_BAD: 'Numărul de telefon nu arată bine.',
  FIRM_LONG: 'Numele firmei e prea lung.',
  POST_UNKNOWN: 'Postul nu există.',
  POST_AMBIGUOUS: 'Numele se potrivește la mai multe posturi. Scrie codul.',
  POST_MISMATCH: 'Codul și numele arată spre posturi diferite.',
  POST_TAKEN: 'Postul e ocupat.',
  POST_OUT_OF_SCOPE: 'Postul e în afara razei tale.',
  POST_REQUIRED: 'Rândul are nevoie de un post.',
  DUPLICATE: 'Persoana e deja în listă.',
  DUPLICATE_IN_FILE: 'Persoana apare de două ori în fișier.',
  LIMIT_PEOPLE: 'Lista de oameni e plină.',
  PERSON_NOT_FOUND: 'Persoana nu există.',
  PERSON_REVOKED: 'Persoana are accesul retras.',
  ALREADY_REVOKED: 'Accesul a fost deja retras.',
  SAME_POST: 'Persoana e deja pe acest post.',
  NO_POST: 'Persoana nu are post.',
  ALREADY_INVITED: 'Persoana are deja o invitație în curs.',
  ALREADY_ACTIVE: 'Persoana a intrat deja prin invitație.',
  BAD_EXPIRY: 'Expirarea nu e bună.',
  TOO_MANY_LINKS: 'Sunt prea multe linkuri active. Oprește câteva și încearcă din nou.',
  LIMIT_INVITATIONS: 'Istoricul de invitații e plin.',
  INVITATION_NOT_FOUND: 'Invitația nu există.',
  INVITATION_REVOKED: 'Invitația a fost deja oprită.',
  CSV_TOO_BIG: 'Textul e prea mare.',
  CSV_EMPTY: 'Nu e nimic de citit.',
  CSV_QUOTE: 'Un câmp a rămas cu ghilimele deschise.',
  NO_NAME_COLUMN: 'Antetul nu are coloana nume.',
  DUPLICATE_COLUMN: 'Aceeași coloană apare de două ori în antet.',
  TOO_MANY_ROWS: 'Sunt prea multe rânduri.',
  NOT_ALLOWED: 'Nu ai voie să faci asta.',
} as const
export type ErrorCode = keyof typeof ERROR_TEXT

/** The codes that can sit on one row of an import. */
export const ROW_ERRORS = ['NAME_MISSING', 'NAME_LONG', 'EMAIL_BAD', 'PHONE_BAD', 'FIRM_LONG', 'POST_UNKNOWN', 'POST_AMBIGUOUS', 'POST_MISMATCH', 'POST_TAKEN', 'POST_OUT_OF_SCOPE', 'POST_REQUIRED', 'DUPLICATE', 'DUPLICATE_IN_FILE', 'LIMIT_PEOPLE'] as const satisfies readonly ErrorCode[]
export type RowErrorCode = (typeof ROW_ERRORS)[number]
