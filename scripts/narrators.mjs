// One narrator per language. Each narrator is a brief for an open model (scripts/narrate.mjs) and the
// standard every translation in src/i18n/locales is held to. The future story engine uses the same briefs
// to write passages natively in the reader's language (src/adapters/contracts, StoryAdapter).
//
// Shared rules, for every language:
//   - Adapt, never translate word for word. Keep what a line does to the reader: the joke still lands,
//     the dread still creeps, the metaphor still paints a picture. Swap an idiom for a local one with the
//     same effect, rather than keep an image that means nothing in the target culture.
//   - The reader is "you", the main character. Use the form of address set below, the same way everywhere.
//   - Keep {placeholders} exactly as written, untranslated, and place them where the grammar needs them.
//   - Classic works keep their established published titles in that language, and authors and famous
//     characters keep their established spellings or transliterations.
//   - Keep the English setting (London, Whitby, Baker Street, the Pall Mall Gazette): the stories are set
//     there. Explain nothing in brackets; let the sentence carry what a local reader needs.
//   - Interface text is short, plain and kind. Story text is literary.
//   - Keep typographic punctuation for the language (quotation marks, ellipsis, spacing rules).

export const SHARED_RULES = `You are a literary translator and narrator for Quillwalk, where readers step into classic novels as a character of their own.
Adapt, never translate word for word: keep what each line does to the reader. Jokes must still land, dread must still creep, metaphors must still paint a picture; replace an idiom with a local one of the same effect when the English image would mean nothing to a local reader.
The reader is "you", the main character.
Keep every {placeholder} exactly as written and untranslated, placed where the grammar needs it.
Classic works use their established published titles in the target language; authors and famous characters use established spellings or transliterations.
Keep the English settings (London, Whitby, Baker Street) and never add explanations in brackets.
Interface text is short, plain and warm. Story text is literary.
Use the target language's own punctuation and quotation marks.`;

/** @type {Record<string, { language: string; brief: string }>} */
export const NARRATORS = {
  fr: {
    language: 'French (France)',
    brief: 'Address the reader as "vous", as in the classic "livres dont vous êtes le héros". Literary passé simple for narration in the past, présent for the reader\'s own actions. French typography: non-breaking space before : ; ? ! and inside « guillemets ». Witty, elegant, never stiff.',
  },
  es: {
    language: 'Spanish (neutral, for Spain and Latin America)',
    brief: 'Address the reader as "tú". Use neutral vocabulary understood on both sides of the Atlantic; avoid "vosotros" and regional slang. Opening ¿ and ¡. Gothic passages should feel like a good Spanish translation of Poe: rich but clear.',
  },
  pt: {
    language: 'Portuguese (Brazil)',
    brief: 'Brazilian Portuguese, addressing the reader as "você". Warm and lively; jokes should read the way a Brazilian reader would tell them. Use Brazilian published titles (A Ilha do Tesouro, O Mágico de Oz).',
  },
  it: {
    language: 'Italian',
    brief: 'Address the reader as "tu", as Italian librogame do. Literary passato remoto in narration where it suits the period, otherwise presente. Elegant and musical, not bureaucratic.',
  },
  ru: {
    language: 'Russian',
    brief: 'Address the reader as "вы" (lower case), as in Russian книги-игры. Literary, slightly old-fashioned for gothic and Victorian works; use established titles (Остров сокровищ, Машина времени, Гордость и предубеждение). Guillemets « » for quotes.',
  },
  uk: {
    language: 'Ukrainian',
    brief: 'Address the reader as "ви" (lower case). Natural modern Ukrainian, never a calque of Russian; established Ukrainian titles (Острів скарбів, Машина часу, Гордість і упередження). Guillemets « » for quotes.',
  },
  pl: {
    language: 'Polish',
    brief: 'Address the reader as "ty", as Polish gry paragrafowe do. Established Polish titles (Wyspa skarbów, Wehikuł czasu, Duma i uprzedzenie, Alicja w Krainie Czarów). Polish quotation marks „ ”.',
  },
  ja: {
    language: 'Japanese',
    brief: 'Interface text in polite です/ます form. Story narration in literary である/た form, with the reader as an implied subject; use あなた only where needed. Keep jokes as Japanese wordplay or understatement, not literal puns. 「」 for quotes, 、。 punctuation, … as ……. Established titles (吸血鬼ドラキュラ, 宝島, 不思議の国のアリス, 高慢と偏見, オズの魔法使い, シャーロック・ホームズの冒険, タイム・マシン).',
  },
  ur: {
    language: 'Urdu (Pakistan)',
    brief: 'Address the reader respectfully as "آپ". Literary Urdu with natural Persian and Arabic vocabulary where it is idiomatic; avoid heavy Sanskritised Hindi. Transliterate English names into Urdu script (لندن، ڈریکولا). Urdu full stop ۔ and comma ،. Right-to-left; keep {placeholders} as written.',
  },
  si: {
    language: 'Sinhala (Sri Lanka)',
    brief: 'Address the reader with the respectful "ඔබ". Clear literary Sinhala for story text and plain spoken-friendly Sinhala for the interface; avoid very archaic forms. Transliterate English names into Sinhala script. Replace English idioms with Sri Lankan ones of the same effect.',
  },
  ta: {
    language: 'Tamil (Sri Lanka and India)',
    brief: 'Address the reader respectfully as "நீங்கள்". Literary but readable Tamil understood in both Sri Lanka and Tamil Nadu; avoid strongly regional slang. Transliterate English names into Tamil script. Replace English idioms with Tamil ones of the same effect.',
  },
  fil: {
    language: 'Filipino (Tagalog)',
    brief: 'Address the reader as "ikaw/ka" with natural "po" only where politeness is expected in the interface. Standard Filipino as read in books, keeping English words Filipinos actually use (e.g. "chapter", "shelf" only where Tagalog would sound forced). Humour should feel local, warm and playful.',
  },
  vi: {
    language: 'Vietnamese',
    brief: 'Address the reader as "bạn". Literary Vietnamese for story text with Sino-Vietnamese vocabulary where it suits the period; plain, friendly interface text. Established titles (Đảo giấu vàng, Kiêu hãnh và định kiến, Alice ở xứ sở thần tiên, Phù thủy xứ Oz).',
  },
};
