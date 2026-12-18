# MediFamily - Project File Guide & Use Cases

This document provides a single-file reference for every file in the **MediFamily** project, including its directory structure, role, and use case.

---

## 📁 1. Project Configuration & Build Files

| File | Purpose & Use Case |
| :--- | :--- |
| [`app.json`](file:///d:/MediFamily/app.json) | **Expo Configuration Manifest**: Configures the app name (`MediFamily`), bundle identifiers, app icons, splash screen, orientation, supported platforms (iOS, Android, Web), and plugins. |
| [`package.json`](file:///d:/MediFamily/package.json) | **Dependencies & NPM Scripts**: Lists dependencies (React 19, React Native 0.88, Expo SDK 58, Expo Router, Reanimated) and development scripts (`npm start`, `npm run reset-project`, `npm run lint`). |
| [`package-lock.json`](file:///d:/MediFamily/package-lock.json) | **Dependency Lockfile**: Guarantees identical dependency tree resolutions across all environments and machines. |
| [`tsconfig.json`](file:///d:/MediFamily/tsconfig.json) | **TypeScript Configuration**: Defines compiler options, strict type checking, JSX runtime settings, and the `@/*` module import alias pathing mapped to `./src/*`. |
| [`expo-env.d.ts`](file:///d:/MediFamily/expo-env.d.ts`) | **Expo Environment Typings**: Automatically generated TypeScript declaration file for Expo Router and platform-specific global variables. |
| [`AGENTS.md`](file:///d:/MediFamily/AGENTS.md) | **Agent & Development Rules**: Project guidelines, Expo SDK 58 conventions, EAS build recommendations, and commands for AI agents and developers. |
| [`.gitignore`](file:///d:/MediFamily/.gitignore) | **Version Control Ignore List**: Excludes build outputs, `node_modules/`, `.expo/`, local environment files, and system artifacts from Git. |
| [`README.md`](file:///d:/MediFamily/README.md) | **Project Readme**: Introduction to the starter project, instructions on running the app, resetting the template, and links to Expo documentation. |
| [`LICENSE`](file:///d:/MediFamily/LICENSE) | **License File**: Legal terms governing the distribution and use of the codebase (MIT). |
| [`.vscode/settings.json`](file:///d:/MediFamily/.vscode/settings.json) | **Editor Settings**: Recommended IDE settings for Visual Studio Code (formatting, linting, and TypeScript integration). |
| [`.vscode/extensions.json`](file:///d:/MediFamily/.vscode/extensions.json) | **Recommended Extensions**: Suggested VS Code extensions for React Native and Expo development. |

---

## 📁 2. Scripts

| File | Purpose & Use Case |
| :--- | :--- |
| [`scripts/reset-project.js`](file:///d:/MediFamily/scripts/reset-project.js) | **Project Reset Script**: Invoked via `npm run reset-project`. Moves starter/demo screens into an `app-example/` folder and creates a minimal blank screen so you can start building from scratch. |

---

## 📁 3. App Navigation & Routes (`src/app/`)

Expo Router uses filesystem-based routing. Every file in `src/app/` represents a route or layout.

| File | Purpose & Use Case |
| :--- | :--- |
| [`src/app/_layout.tsx`](file:///d:/MediFamily/src/app/_layout.tsx) | **Root App Layout**: The top-level layout wrapper. Sets up the navigation `ThemeProvider` with active Healthcare Royal Blue theme colors, renders the splash screen overlay (`AnimatedSplashOverlay`), and mounts the bottom navigation tabs (`AppTabs`). |
| [`src/app/index.tsx`](file:///d:/MediFamily/src/app/index.tsx) | **Home Screen (`/`)**: The initial screen users see. Displays the hero animated icon, "Welcome to Expo" heading, dev menu shortcuts, and quick-start hint cards. |
| [`src/app/explore.tsx`](file:///d:/MediFamily/src/app/explore.tsx) | **Explore Screen (`/explore`)**: The second tab screen. Showcases interactive feature cards with collapsible sections explaining file routing, styling, theme support, and animations. |

---

## 📁 4. Styling & Theme System (`src/constants/` & `src/`)

| File | Purpose & Use Case |
| :--- | :--- |
| [`src/constants/theme.ts`](file:///d:/MediFamily/src/constants/theme.ts) | **Central Design Tokens**: Defines light and dark palettes for the **Healthcare Royal Blue (`#2563EB`)** brand, typography families (`Fonts`), spacing scale (`Spacing`), and layout constraints (`MaxContentWidth`, `BottomTabInset`). |
| [`src/global.css`](file:///d:/MediFamily/src/global.css) | **Global Web Styles**: Declares CSS variables for web fonts (Spline Sans, Inter, Monospace) loaded when running in a web browser. |

---

## 📁 5. Custom Hooks (`src/hooks/`)

| File | Purpose & Use Case |
| :--- | :--- |
| [`src/hooks/use-theme.ts`](file:///d:/MediFamily/src/hooks/use-theme.ts) | **Theme Consumer Hook**: Returns the active color palette (`Colors.light` or `Colors.dark`) based on the current system or user color scheme. |
| [`src/hooks/use-color-scheme.ts`](file:///d:/MediFamily/src/hooks/use-color-scheme.ts) | **Native Color Scheme Hook**: Detects system light or dark mode on iOS and Android devices using React Native's `useColorScheme`. |
| [`src/hooks/use-color-scheme.web.ts`](file:///d:/MediFamily/src/hooks/use-color-scheme.web.ts) | **Web Color Scheme Hook**: Web-specific hook that prevents SSR hydration mismatches by ensuring client-side theme synchronization. |

---

## 📁 6. Components (`src/components/`)

| File | Purpose & Use Case |
| :--- | :--- |
| [`src/components/themed-view.tsx`](file:///d:/MediFamily/src/components/themed-view.tsx) | **Theme-Aware Container**: Replaces React Native `View`. Automatically applies background colors (`background`, `backgroundElement`, `backgroundSelected`, `primary`) matching the current theme. |
| [`src/components/themed-text.tsx`](file:///d:/MediFamily/src/components/themed-text.tsx) | **Theme-Aware Typography**: Replaces React Native `Text`. Applies font families, sizing presets (`title`, `subtitle`, `small`, `code`, `link`, `linkPrimary`), and adaptive text colors. |
| [`src/components/app-tabs.tsx`](file:///d:/MediFamily/src/components/app-tabs.tsx) | **Native Tab Bar (iOS / Android)**: Implements native bottom tabs using `expo-router/native-tabs` with home and explore icons styled with the Royal Blue theme. |
| [`src/components/app-tabs.web.tsx`](file:///d:/MediFamily/src/components/app-tabs.web.tsx) | **Web Navigation Header/Bar**: Web implementation of the tab bar providing a floating top pill-bar with documentation links and active tab highlights. |
| [`src/components/hint-row.tsx`](file:///d:/MediFamily/src/components/hint-row.tsx) | **Card Row Component**: Renders a title and a badge/code container on the Home screen to display tips and commands. |
| [`src/components/external-link.tsx`](file:///d:/MediFamily/src/components/external-link.tsx) | **External Link Opener**: Opens web URLs inside an in-app Safari/Chrome browser modal on mobile devices, or in a new browser tab on desktop web. |
| [`src/components/web-badge.tsx`](file:///d:/MediFamily/src/components/web-badge.tsx) | **Web Version Footer**: Shows the installed Expo version and badge on web viewports. |
| [`src/components/animated-icon.tsx`](file:///d:/MediFamily/src/components/animated-icon.tsx) | **Native Animated Splash & Hero**: Uses React Native Reanimated to run an animated splash exit and a glowing, scaling hero logo. |
| [`src/components/animated-icon.web.tsx`](file:///d:/MediFamily/src/components/animated-icon.web.tsx) | **Web Animated Hero**: Web-compatible version of the animated hero logo using CSS animations. |
| [`src/components/animated-icon.module.css`](file:///d:/MediFamily/src/components/animated-icon.module.css) | **Hero Animation CSS**: CSS styles and royal blue linear gradient for the web animated hero icon. |
| [`src/components/ui/collapsible.tsx`](file:///d:/MediFamily/src/components/ui/collapsible.tsx) | **Accordion Component**: Expandable and collapsible section with a rotating chevron symbol and smooth fade-in animation. |

---

## 📁 7. Static Assets (`assets/`)

| Directory / Files | Purpose & Use Case |
| :--- | :--- |
| [`assets/images/`](file:///d:/MediFamily/assets/images/) | App icons, adaptive Android icons (`android-icon-*`), splash screen graphics (`splash-icon.png`), Expo badges, and tab bar icons (`tabIcons/home.png`, `tabIcons/explore.png`). |
| [`assets/expo.icon/`](file:///d:/MediFamily/assets/expo.icon/) | Icon design configurations and vector symbols for Expo icon generation tools. |
