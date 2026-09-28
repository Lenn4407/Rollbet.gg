LOADING-SITE

index.html          Works on its own. Everything is embedded (CSS, JS, images).
                    Double-click it to preview. Safe to upload alone.

index-modular.html Same page split into files (css/, js/, img/). Use this to add it into your real site. Keep the folders next to it and UNZIP first.
                    Use this one to add it into your real site. Keep the
                    folders next to it, and UNZIP the zip first.

Change the loading text: data-text="..." on #page-loader (and the .brand span). Logo: the .logo link in the header (swap the img/text).
Minimum loading time (ms): data-min-time="2500".
Background only (no loader): keep the .site-bg block and the CSS, remove the
#page-loader block and the script. Your content goes above it (z-index:-1).

CHAT: js/chat.js. At the top, USER = {name, level, balance} (set level from your backend). Chat, Tip Rain and Join Rain need level 1 (MIN_LEVEL). It has no fake messages: push real ones with RollbetChat.addMessage(name, level, text).
