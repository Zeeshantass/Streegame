# Stress Relief Web App

A complete, self-contained stress relief application built with vanilla HTML, CSS, and JavaScript. No frameworks, no external dependencies, no build step required. Simply open `index.html` in your browser to start using it.

## 🚀 Quick Start

1. Download all files to a folder on your computer
2. Open `index.html` in any modern web browser (Chrome, Firefox, Safari, Edge)
3. That's it! The app is ready to use.

**Note:** For the best experience, use a modern browser that supports:
- Web Audio API
- LocalStorage
- CSS Grid and Flexbox
- ES6 JavaScript features

## 📱 Features

### 1. **Guided Breathing Exercises**
- **Box Breathing (4-4-4-4)**: Inhale 4s, Hold 4s, Exhale 4s, Hold 4s
- **4-7-8 Technique**: Inhale 4s, Hold 7s, Exhale 8s
- **Extended Box (5-5-5-5)**: Inhale 5s, Hold 5s, Exhale 5s, Hold 5s
- Animated circle that expands and contracts with your breathing
- Visual countdown and phase indicators
- Optional vibration support (if available on your device)
- Automatically pauses when you switch tabs

### 2. **Stress Relief Timer**
- Quick preset buttons: 1, 3, 5, and 10 minutes
- Custom timer input (1-60 minutes)
- Countdown display with Start/Pause/Reset controls
- Celebration animation and sound when timer completes
- Tracks completed sessions for progress

### 3. **Journal (CBT-Inspired)**
- Daily entry form with:
  - What happened? (text area)
  - What I felt? (0-10 scale)
  - Thoughts (text area)
  - One small next step (text area)
- Search entries by keyword
- Filter by date: All, Today, Last 7 Days
- View, delete individual entries
- Clear all entries (with confirmation)
- All entries saved locally in your browser

### 4. **Calming Sounds**
- Three synthesized soundscapes (no external audio files):
  - **Rain**: Gentle rain sounds
  - **Ocean**: Wave and water sounds
  - **White Noise**: Consistent background noise
- Volume control (0-100%)
- Play/Stop controls
- Only one sound can play at a time
- Remembers your last selection and volume preference

### 5. **Progress Tracking**
- **Streak Counter**: Consecutive days with activity (journal entry OR 3+ minutes of breathing/timer)
- **Daily Statistics**:
  - Total breathing minutes
  - Total timer minutes completed
  - Total journal entries
- **Weekly Activity Chart**: Visual bar chart showing daily activity
- Reset progress option (with confirmation)

### 6. **Additional Features**
- **Quick Calm Button**: Instantly start a 60-second breathing session
- **Light/Dark Mode**: Toggle between themes (preference saved)
- **Mobile-Responsive**: Works on phones, tablets, and desktops
- **Accessibility**: Keyboard navigation, ARIA labels, semantic HTML
- **Reduced Motion Support**: Respects user's motion preferences
- **Safety Note**: Reminder about seeking professional help if needed

## 💾 Data Storage

All data is stored locally in your browser using **localStorage**. No data is sent to any server or external service. Your information stays private and secure on your device.

### Storage Keys (namespaced with `SR_APP_`):
- `SR_APP_theme`: Light/dark mode preference
- `SR_APP_journal`: All journal entries
- `SR_APP_progress`: Progress statistics and daily data
- `SR_APP_sound`: Last selected sound
- `SR_APP_volume`: Last volume setting

### Data Format:
- **Journal Entries**: Array of objects with id, date, happened, feeling, thoughts, nextStep
- **Progress Data**: Object with streak counter and dailyData object (keyed by YYYY-MM-DD)
- **Daily Data**: Object with `breathing` (minutes), `timer` (minutes), `journal` (count)

## 🔄 How to Reset

### Reset Individual Components:
- **Journal**: Click "Clear All Entries" button in Journal tab
- **Progress**: Click "Reset Progress" button in Progress tab
- **Breathing/Timer**: These reset automatically when you start a new session

### Complete Reset (Clear All Data):
1. Open your browser's Developer Tools (F12)
2. Go to the "Application" or "Storage" tab
3. Find "Local Storage" in the left sidebar
4. Click on your website's domain
5. Delete all keys starting with `SR_APP_`
6. Refresh the page

Alternatively, you can clear all browser data:
- **Chrome/Edge**: Settings → Privacy → Clear browsing data → Local Storage
- **Firefox**: Options → Privacy → Cookies and Site Data → Clear Data
- **Safari**: Preferences → Privacy → Manage Website Data → Remove All

## 🛠️ Technical Details

### Browser Compatibility:
- Chrome 66+ ✅
- Firefox 60+ ✅
- Safari 11.1+ ✅
- Edge 79+ ✅

### Technologies Used:
- **HTML5**: Semantic markup, accessibility features
- **CSS3**: Grid, Flexbox, CSS Variables, Animations, Media Queries
- **Vanilla JavaScript (ES6+)**: 
  - Web Audio API (ScriptProcessorNode for sound synthesis)
  - LocalStorage API
  - Vibration API (optional)
  - DOM Manipulation
  - Event Handling

### No External Dependencies:
- No jQuery
- No React/Vue/Angular
- No CSS frameworks
- No external libraries
- No build tools
- Works completely offline

## 📝 Usage Tips

1. **Breathing Exercises**: 
   - Find a comfortable position
   - Follow the visual circle animation
   - Enable vibration for tactile feedback (if supported)
   - Start with shorter sessions and build up

2. **Timer**:
   - Use quick buttons for common durations
   - Set custom time for specific needs
   - Timer progress is saved when paused

3. **Journal**:
   - Write regularly for best results
   - Be honest about your feelings (0-10 scale)
   - Focus on actionable next steps
   - Use search to find past entries

4. **Sounds**:
   - Adjust volume to comfortable level
   - Combine with breathing exercises for enhanced relaxation
   - Switch sounds as needed

5. **Progress**:
   - Check your streak regularly for motivation
   - View weekly chart to see patterns
   - Journal entries OR 3+ minutes of practice count toward streak

## 🔒 Privacy & Security

- **100% Local**: All data stays on your device
- **No Tracking**: No analytics, no cookies, no external requests
- **No Account Needed**: No registration, no login required
- **Open Source Code**: Review the code to verify privacy

## 🐛 Troubleshooting

### Sounds not playing?
- Check browser permissions for audio
- Ensure volume is not muted
- Try refreshing the page
- Some browsers require user interaction before audio can play

### Data not saving?
- Check if localStorage is enabled in your browser
- Ensure you're not in private/incognito mode (some browsers restrict localStorage)
- Check browser storage quota (unlikely to be an issue)

### Animations not smooth?
- Check if "prefers-reduced-motion" is enabled in your system settings
- Close other browser tabs to free up resources
- Update your browser to the latest version

### Vibration not working?
- Vibration only works on supported devices (phones, tablets)
- Requires HTTPS or localhost (security restriction)
- Check if vibration is enabled in device settings

## 📄 File Structure

```
stress-relief-app/
├── index.html      # Main HTML structure
├── styles.css      # All styling and themes
├── app.js          # All functionality and logic
└── README.md       # This file
```

## 🎨 Customization

Want to customize the app? All code is in plain text files:

- **Colors**: Edit CSS variables in `styles.css` (lines 2-30)
- **Breathing Presets**: Modify `BREATHING_PRESETS` object in `app.js`
- **Default Values**: Change defaults in initialization functions
- **Text Content**: Edit text directly in `index.html`

## 📞 Support & Feedback

This is a standalone application. For issues or suggestions:
1. Check the code comments for implementation details
2. Review browser console for error messages (F12)
3. Verify browser compatibility

## 📜 License

This project is provided as-is for personal use. Feel free to modify and adapt it to your needs.

---

**Remember**: This app is a tool to support your well-being, but it's not a substitute for professional mental health care. If you're experiencing severe stress, anxiety, or depression, please reach out to a qualified mental health professional.

**Stay calm, stay safe, and take care of yourself.** 💙

