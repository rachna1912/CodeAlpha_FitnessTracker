# 🏃 FitPulse – Fitness Tracker App

> **CodeAlpha App Development Internship – Task 3**

A fitness tracking app to log workouts, steps and calories, with a dashboard that shows daily and weekly progress.

🔗 **Live demo:** https://YOUR-GITHUB-USERNAME.github.io/CodeAlpha_FitnessTracker/

![App screenshot](screenshot.png)

## ✨ Features
- Track **steps, workouts, calories burned and active minutes**
- **Log activities manually**: type (walking, running, cycling, gym, yoga, swimming, HIIT, dance), duration, date, calories, steps and notes
- **Automatic calorie estimate** using MET values × body weight when calories are left blank
- **Dashboard** with progress rings for today's goals
- **Weekly bar chart** (switch between calories, steps and minutes)
- Weekly summary: total workouts, calories, **day streak** and top activity
- Quick-add steps buttons, customisable daily goals
- History screen grouped by day, with delete
- Data stored on the device with **localStorage** (no login needed)
- Sample-week button for a quick demo

## 📲 Install it like a real app (PWA)
This is a **Progressive Web App**:
- **Installable** on Android, iPhone and desktop, with its own home-screen icon and full-screen window
- **Works offline**: a service worker saves the app on the device after the first visit
- Built-in **Install** button (Android/Chrome) and **Add to Home Screen** tip (iPhone)

**To install:** open the live demo on your phone → tap **Install** (Android) or **Share → Add to Home Screen** (iPhone).

## 🛠 Tech Stack
- HTML5
- CSS3 (Flexbox, Grid, animations, responsive design)
- JavaScript (ES6)
- localStorage for saving data on the device
- PWA: Web App Manifest + Service Worker (offline support)

## 📁 Project Structure
- `index.html` – Dashboard, Log and History screens
- `style.css` – dark, app-style design with bottom navigation
- `script.js` – logging, calculations, charts, goals, storage
- `manifest.json` – app name, icons and colours for installing
- `sw.js` – service worker for offline use
- `pwa.js` – registers the service worker and shows the install button
- `icons/` – app icons

## ▶️ How to Run
1. Download or clone this repository.
2. Open `index.html` in any web browser.

No installation needed. Note: offline mode and the Install button only work when the app is served over **https** (for example the GitHub Pages live demo), not when it's opened as a local file.

## 👩‍💻 Author
**Tanushree Muthukumar** – CodeAlpha App Development Intern
