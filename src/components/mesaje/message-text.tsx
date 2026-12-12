/**
 * The text of a message, as text. It is put in the page as a React text node, which escapes it: a tag stays visible characters, nothing is read as
 * markdown, and an address is not turned into a link. This is the only place a message body is drawn.
 */
export function MessageText({ text }: { text: string }) {
  return (
    <p className="whitespace-pre-wrap break-words text-sm" data-testid="message-text">
      {text}
    </p>
  )
}
