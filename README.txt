HOW TO USE
1. Copy the css/, js/ and img/ folders into your site.
2. Copy these parts from index.html into your page:
   - <link rel="stylesheet" href="css/loader.css">  (in <head>)
   - the #page-loader block, then the .site-bg block (right after <body>)
   - <script src="js/loader.js"></script>  (end of <body>)
3. Change the loading text: data-text="..." on #page-loader.
   Minimum display time (ms): data-min-time="2500".
Background only (no loader): keep just the .site-bg block and loader.css.
Your own content sits above it (the background has z-index:-1).
