export function redact(s: string) {
  return s
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, "[email]")
    .replace(/(?:\+7|8)(?:[ ()-]*\d){10}(?!\d)/g, "[телефон]")
    .replace(/\b\d{4}\s+\d{6}\b/g, "[документ]")
    .replace(/\b\d{10,20}\b/g, "[номер]")
    .replace(
      /[А-ЯЁ][а-яё-]+ [А-ЯЁ][а-яё-]+ [А-ЯЁ][а-яё-]+(?:ич|на)(?=\s|$|[.,])/gu,
      "[ФИО]",
    );
}
