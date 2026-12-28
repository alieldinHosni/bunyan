# Arabic in Bunyan

Owner, 28 Dec 2026: "Make sure you use the right Arabic, not just translation from English. Arabic style could be a little tweaked from English, because the language font, structure and shape has different characteristics."

## The words

1. **Say it as an Arab coach would, then compare the meaning**, never the wording. If the English were lost, the Arabic must still read as if it had been written first.
2. **Simple standard Arabic** (owner, 29 Nov: "no need to be Egyptian, just Arabic and use the right terms"). Words every Arab uses, short sentences. The answers to a question asked in dialect stay standard, and warm.
3. **Speak to the person**: a verb first (سجّل، ابدأ، صغّر), not a noun built from it, not "قم بـ", not "تم/يتم + مصدر", not "الخاص بك".
4. **A short English label is often a phrase in Arabic.** "Planned" is "في الخطة", not "مخطط" (striped). "Trim the rest" is "صغّر باقي الوجبات", not "قلّل الباقي".
5. **Read the number with its words**: "تتجاوز هدف اليوم بـ453 سعرة". One, two, three to ten and more change the noun; where the number varies, choose a wording that is right for all of them ("المتبقي: 3 أيام" → "بقي من الأيام: 3").
6. **Idioms are replaced, not carried over.** "On course for", "back on track", "one big day is no disaster" have their own Arabic.
7. **Punctuation is Arabic**: ، ؛ ؟ and «». No dash where Arabic would use a full stop or و. No bracket round a short measure: "أضف كوبًا · 250 مل".
8. **One word for one thing**: تمرين (exercise, workout), مجموعة (set), عدّة/عدّات (rep), راحة, إحماء, سعرة/سعرات, بروتين، نشويات، دهون, خطة (meal plan), برنامج (training program), الكوتش, التعافي (recovery), الإيقاع (tempo), بدّل (swap), سجّل (log), عدّل (edit), تراجع (undo), الوزن, هدف, سناك (the meal), النادي (gym).
9. Masculine by default, and wordings that suit everyone where there is one as short ("جاهز للتمرين؟" → "نبدأ التمرين؟").
10. Never change the meaning, a number, a unit, a warning or a placeholder ({n}, {d}, tags).

## The shapes

1. **No letter-spacing on Arabic**, tight or wide: the letters join. Latin and figures keep theirs.
2. **More height, not more width**: dots and marks need a line height of about 1.5 for text, 1.3 for headings; a size up for the smallest text: write a font size under 13 px as `calc(12px*var(--ar))`, which is a tenth larger in Arabic.
3. **Weight reads heavier** in Arabic: 600 to 700 is a heading, 400 to 500 the rest.
4. Arabic is often a shorter line of bigger words: let a button or label wrap or grow rather than shrink its letters. Lay the row out for the Arabic words, with its own rule in `[dir=rtl]` when the English one does not suit.
5. A word and its figure stay together (`.nb`): "باقي 3" is never split over two lines. Figures stay 0-9 in `.num`. In a button that lays its parts out in a row, the sentence is one part, so a figure is not pushed away from its brackets or unit.
6. Look at every new screen in Arabic on its own, not next to the English.
