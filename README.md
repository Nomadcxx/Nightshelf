<div align="center">
  <img src="docs/header.png" alt="Nightshelf" width="920" />

  <p>
    <img src="https://img.shields.io/badge/status-beta-B9A3FF?style=for-the-badge" alt="beta" />
    <img src="https://img.shields.io/badge/Android-7.0%2B-B9A3FF?style=for-the-badge&logo=android&logoColor=black" alt="Android 7.0+" />
    <a href="LICENSE"><img src="https://img.shields.io/badge/licence-GPL--3.0-B9A3FF?style=for-the-badge" alt="GPL-3.0" /></a>
    <img src="https://img.shields.io/badge/100%25-FOSS-B9A3FF?style=for-the-badge" alt="100% free and open source" />
    <a href="#install"><img src="https://img.shields.io/badge/F--Droid-pending-1976D2?style=for-the-badge&logo=fdroid&logoColor=white" alt="F-Droid submission pending" /></a>
  </p>

  <p>A fork of the <a href="https://github.com/advplyr/audiobookshelf-app">Audiobookshelf Android app</a>, rebuilt for phones used at night.</p>

  <p>Same server, same sync, same downloads. Bigger controls, colours taken from the cover, and a long press that does something.</p>

  <p>
    <a href="https://github.com/Nomadcxx/Nightshelf/releases">Releases</a>
    ·
    <a href="https://github.com/Nomadcxx/Nightshelf/issues">Issues</a>
    ·
    <a href="https://www.audiobookshelf.org">Audiobookshelf</a>
  </p>
</div>

---

## Screenshots

<a href="docs/screens.png"><img src="docs/screens.png" alt="Home, categories, the long-press panel and the player" /></a>

## Themes

Night and Black. Black is genuinely `#000000`, so the pixels are off rather than dark. The screenshots show public-domain recordings from [LibriVox](https://librivox.org), with LibriVox's own covers.

## Features

- **Resume from Home**: the book you are part-way through fills the first screen in its cover's colours, with play, jump and sleep timer controls
- **The wave**: progress is a wave across the full width, between the cover and the controls
- **Categories**: browse by subject, sorted on the phone into one fixed list, so "SciFi" and "Science Fiction & Fantasy" land together
- **Long press**: hold a cover for 420ms and it lifts, with that item's actions underneath
- **Two dark themes**, Night and Black for OLED screens
- **Library switching**: pick a library from More, or on first connect. Upstream renders the picker but never opens it
- **Motion control**: System, Full or Reduced, with Android's own reduced-motion request always winning
- **Semantic haptics**: six named intents, so meaning maps to intensity in one place rather than at each call site
- **Keyboard and TalkBack**: shelf cards take focus and answer to Enter or Space; the long-press panel traps focus and restores it on close
- **Android Auto**: four defects fixed, including one that truncated every library at 100 items

## Categories

Categories work with your library as it is. There is nothing to install or change on your Audiobookshelf server: Nightshelf reads your list of books and does the sorting on the phone. When a book's genre says nothing useful, it goes by the title, the description and the author's other books. What is left is listed under Unsorted. The list is saved on the phone, so Categories also opens without a connection.

Better genres on the server do make for better categories. If you would like to tidy them, [LibraForge](https://github.com/coconautilus17/LibraForge) is a separate project that looks books up on Audible and other sources and shows each change before it writes anything. Back up your server first.

## Install

You need an Audiobookshelf server. NightShelf hosts nothing and sells nothing.

It installs alongside the official app rather than replacing it. Different package names, `com.nightshelf.app` and `com.audiobookshelf.app`, so you can keep both.

### F-Droid

<!-- Swap this for the live badge and listing link once the merge request at
     https://gitlab.com/fdroid/fdroiddata is merged:
     [![](https://img.shields.io/f-droid/v/com.nightshelf.app)](https://f-droid.org/packages/com.nightshelf.app) -->

> Not listed yet. The metadata F-Droid builds a listing from is in [`fastlane/`](fastlane/metadata/android/en-US), and the merge request is drafted in [`docs/fdroid/`](docs/fdroid/fdroid-request.md).

F-Droid builds every app from source on its own servers and refuses proprietary dependencies. NightShelf has none, so it qualifies. Upstream does not: it links Google's proprietary Cast framework, which is why you will find it on IzzyOnDroid under a non-free-components flag instead. [Removing Cast](docs/fdroid/fdroid-request.md#what-was-removed) is what separates the two.

### APK

Grab it from [Releases](https://github.com/Nomadcxx/Nightshelf/releases) and check it against `SHA256SUMS.txt`. Android will warn you about installing outside the Play Store, which is expected for a sideloaded build.

Releases are signed with a key held outside this repository, so an update always installs over the last one.

### Build from source

Requirements: Node 18+, JDK 21, Android SDK.

```bash
git clone https://github.com/Nomadcxx/Nightshelf.git
cd Nightshelf
npm ci

./node_modules/.bin/nuxt generate   # build the web layer
npx cap sync android                # copy it into the Android project

cd android && ./gradlew assembleDebug
```

The APK lands in `android/app/build/outputs/apk/debug/`.

> Two things that will cost you an afternoon. Run Nuxt through the local binary, because `npx nuxt` fetches Nuxt 4 and fails against this Nuxt 2 project. And Capacitor compiles against Java release 21, so JDK 17 stops with `invalid source release: 21`.

Tests run without a browser or a device:

```bash
node --test tests/*.test.js
```

Working on it? [CONTRIBUTING.md](CONTRIBUTING.md) has the traps that are not obvious from the code.

## Status

Beta, running daily against a 1,928-item library on a Pixel 8 Pro. Not there yet: iOS, and the Play Store.

## Licence

GPL-3.0, inherited from Audiobookshelf. Upstream copyright belongs to [advplyr and the Audiobookshelf contributors](https://github.com/advplyr/audiobookshelf-app/graphs/contributors); this fork modifies that work, keeps the licence and notices, and records every change in the commit history. Audiobookshelf neither endorses nor supports it.

Every dependency is under a free licence. Google Cast was the exception NightShelf inherited from upstream, and it is gone. The app carries no analytics, no crash reporting, no advertising, no account system and no self-update, and it talks to the server you point it at and nothing else.

You lose Chromecast, which is a real cost if you used it. Playback is otherwise unchanged, and Android Auto still works because it runs through `androidx.media`.
