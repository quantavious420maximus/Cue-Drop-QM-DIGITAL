/** The stage is in read-only mode and this session is not the owner: what it tried to change was not saved. The message is safe to show. */
export class ReadOnlyError extends Error {
  constructor(message = 'Orbit Nibiru este în modul doar-citire: modificările sunt oprite până când proprietarul îl scoate.') {
    super(message)
    this.name = 'ReadOnlyError'
  }
}
