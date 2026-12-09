# Стикеры Глитча для Telegram

Всё уже под требования Telegram. Загружать через бота **@Stickers**, файлы отправлять **как файл** (без сжатия).

## 1. Статичный набор — папка `static/`
PNG, 512 px по высоте, прозрачный фон, ~100 КБ каждый.

1. @Stickers → `/newpack` → название, например «Vectrum Glitch».
2. По очереди отправить файлы и эмодзи к каждому:

| Файл | Эмодзи |
|---|---|
| 01-default.png | 😐 💻 |
| 02-happy.png | 👋 🙂 |
| 03-joy.png | 🎉 😄 |
| 04-love.png | ❤️ 😍 |
| 05-wink.png | 😉 👉 |
| 06-cool.png | 😎 |
| 07-surprised.png | 😮 ❗ |
| 08-thinking.png | 🤔 ❓ |
| 09-sad.png | 😢 |
| 10-angry.png | 😡 |
| 11-error.png | ❌ 🐛 |
| 12-sleepy.png | 😴 |

3. `/publish` → иконка: `icon-100.png` (или `/skip`) → короткое имя латиницей, например `vectrum_glitch`.
4. Ссылка на набор: `t.me/addstickers/vectrum_glitch`.

## 2. Анимированный набор — папка `video/`
WebM VP9 с прозрачностью, 512×512, до 3 с, до 256 КБ, без звука.

1. @Stickers → `/newvideo` → название, например «Vectrum Glitch Live».
2. Отправить файлы и эмодзи:

| Файл | Эмодзи |
|---|---|
| 01-idle.webm | 😐 💻 |
| 02-wave.webm | 👋 |
| 03-jump.webm | 🎉 |
| 04-love.webm | ❤️ |
| 05-sleepy.webm | 😴 |
| 06-glitch.webm | ❌ ⚡ |

3. `/publish` → `/skip` (или иконка) → имя, например `vectrum_glitch_live`.

Добавить стикер в готовый набор позже: `/addsticker`. Поменять порядок или удалить: `/ordersticker`, `/delsticker`.
