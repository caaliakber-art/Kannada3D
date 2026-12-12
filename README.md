# Inaaya's Kannada Club (and Hindi Club)

A small, fun study app for the Class 3 Kannada exam: Lessons 8, 9 and 10, the poem (stanzas 1 and 2 by heart) and Kagunita ಪ to ಹ.

Open `index.html` in any browser, or use the GitHub Pages link. No sign-in, no server, no AI. Progress (stars, mistakes, what she has learnt) is saved in the browser on that device only.

## What is inside
- **Lessons**: English story first, then every notebook question with answer, opposites, meanings, plurals and the other completed exercises.
- **English help switch**: ON shows easy English reading (made automatically from the Kannada, so it always matches) and meaning. OFF is exam style.
- **Quick game**: 10 mixed questions, stars, and missed items come back first.
- **Poem trainer**: read, hide and say, put lines in order, poem game.
- **Kagunita**: chart and letter game for ಪ to ಹ.
- **My books**: her real textbook, notebook and workbook, page by page. Pages already right from earlier practice count as finished. Study hooks: up next autoplay, pages from the same lesson, a sticker per page, a mystery box every 3 pages and a page streak. Page races: the page quiz is timed, with a gold, silver or bronze medal for an all-right race and a best time to beat. Tap a page to see the photo and only the things on that page, learn them, then take the page quiz. A page is covered when every item on it is right (or she ticks a page that has no exercises, or Papa ticks it). Shows pages covered out of total for each book, on her home screen and the Papa view. She can photograph a new page in the app; the photo stays on the tablet, and its questions get added when Papa sends the photo.
- **My progress**: learnt, in progress and not started, by lesson and section.
- **For Papa**: reading key, daily plan, items to check with the teacher, all original photos.

## Files
- `data.js`: the only place the Kannada content lives. Every item names its source photo.
- `translit.js`: Kannada to English reading.
- `app.js`, `styles.css`, `index.html`: the app.
- `assets/sources/`: the school photos.
- `tests/smoke.js`: clicks through every screen (`node tests/smoke.js`, needs Playwright).

## Adding a lesson or a new subject (for example Hindi)
Add a lesson object to `LESSONS` in `data.js` with the same fields (`qa`, `opposites`, `meanings`, `plurals`, ...). Games and the progress page are built from that data automatically.
For Hindi, add a Devanagari reading function next to `translit.js` and a Hindi data file with the same lesson shape, plus a subject switch on the home screen.

## Hindi
The ಕನ್ನಡ / हिंदी switch at the top changes the subject on that device. Hindi has its own stars, progress and Papa view (Firebase docs `hindi-progress` and `hindi-plan`).
- `data-hi.js`: Hindi Lessons 7, 8 and 12 (poem, first 8 lines by heart) with the grammar exercises (विलोम, वचन, समानार्थक, संज्ञा, लिंग). Every item names its source photo in `assets/sources/hi-*`.
- `translit-hi.js`: Hindi to English reading. `subject.js`: loads the chosen subject before the app starts.

## Players and friends

Each child picks their animal and types a 4-number PIN (`profiles.js`). A new friend taps **New friend**, types a first name or nickname, picks an animal and makes a PIN. Only those three things are kept.

- Inaaya keeps her original storage, so all her earlier progress is already in her profile.
- Friends' progress syncs to `users/<id>/progress` and `users/<id>/hindi-progress` in the same Firebase room.
- The friends board (👫 tile, or the animal button at the top) shows stars this week, total stars, pages done and gold medals for everyone, from `board/<id>/<subject>`.
- Papa's dashboard has a child picker: `#papa` is Inaaya, `#papa/<id>` is a friend. Papa can reset a forgotten PIN or remove a profile there.
- The PIN is a small lock for children, not real security: the Firebase room is readable by anyone with the link.
