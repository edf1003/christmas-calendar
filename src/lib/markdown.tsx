import { Fragment, type ReactNode } from 'react';

/**
 * Markdown mínimo y seguro (sin HTML): párrafos, saltos de línea, **negrita**, *cursiva*,
 * ==resaltado dorado==, !!resaltado rojo!!
 * y los marcadores de texto pendiente (ESCRIBIR entre dobles corchetes), que se ven resaltados.
 */
const token = /(==[^=]+==|!![^!]+!!|\*\*[^*]+\*\*|\*[^*]+\*|\[\[ESCRIBIR:[^\]]*\]\])/g;

function inline(text: string, keyBase: string): ReactNode[] {
  return text.split(token).map((part, i) => {
    const key = `${keyBase}-${i}`;
    if (part.startsWith('[[ESCRIBIR:')) {
      return (
        <span key={key} className="pending">
          {part.slice(11, -2).trim()}
        </span>
      );
    }
    // ==así== resalta una frase importante en dorado
    if (part.startsWith('==') && part.endsWith('==') && part.length > 4) return <mark key={key} className="hl">{part.slice(2, -2)}</mark>;
    // !!así!! en rojo suela de tacón
    if (part.startsWith('!!') && part.endsWith('!!') && part.length > 4) return <mark key={key} className="hl-red">{part.slice(2, -2)}</mark>;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={key}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) return <em key={key}>{part.slice(1, -1)}</em>;
    return <Fragment key={key}>{part}</Fragment>;
  });
}

export function Markdown({ md }: { md: string }) {
  const paragraphs = md.trim().split(/\n{2,}/);
  return (
    <>
      {paragraphs.map((p, i) => (
        <p key={i}>
          {p.split('\n').map((line, j) => (
            <Fragment key={j}>
              {j > 0 && <br />}
              {inline(line, `${i}-${j}`)}
            </Fragment>
          ))}
        </p>
      ))}
    </>
  );
}

/** Texto plano sin el marcador (para sitios como el sobre). */
export function plain(text: string) {
  return text.replace(/\[\[ESCRIBIR:([^\]]*)\]\]/g, (_, s: string) => s.trim());
}

export function isPending(text: string) {
  return /\[\[ESCRIBIR:/.test(text);
}
