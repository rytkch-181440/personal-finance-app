// @refresh reload
import { createHandler, StartServer } from "@solidjs/start/server";

const fontHref =
  "https://fonts.googleapis.com/css2?" +
  "family=M+PLUS+Rounded+1c:wght@400;500;700;800&" +
  "family=Noto+Sans+JP:wght@400;500;700&" +
  "family=Space+Grotesk:wght@400;500;700&display=swap";

export default createHandler(() => (
  <StartServer
    document={({ assets, children, scripts }) => (
      <html lang="ja">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <link rel="icon" href="/favicon.ico" />
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link
            rel="preconnect"
            href="https://fonts.gstatic.com"
            crossorigin="anonymous"
          />
          <link rel="stylesheet" href={fontHref} />
          {assets}
        </head>
        <body>
          <div id="app">{children}</div>
          {scripts}
        </body>
      </html>
    )}
  />
));
