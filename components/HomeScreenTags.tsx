// Lets judges add the app to their home screen and open it full screen, like an installed app.
// No service worker: the app still needs signal to open (taps made with no signal are kept, see helpers/offlineScores).
const ICON_180 = "/_cdn/static/dfb27672-9c92-44aa-acaf-254089211c86-rodeo-icon-180.png";

export function HomeScreenTags() {
  return (
    <>
      <link rel="manifest" href="/manifest.json" />
      <link rel="apple-touch-icon" href={ICON_180} />
      <meta name="theme-color" content="#17251f" />
      <meta name="mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-title" content="Rodeo" />
      <meta name="apple-mobile-web-app-status-bar-style" content="black" />
    </>
  );
}
