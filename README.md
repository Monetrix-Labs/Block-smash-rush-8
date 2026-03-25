# Block Smash Rush - Mobile Puzzle Game

A complete mobile puzzle game similar to Block Blast, built with HTML5, CSS3, and vanilla JavaScript. This game features smooth drag-and-drop mechanics, satisfying animations, and a modern UI optimized for mobile devices.

## 🎮 Game Features

### Core Gameplay
- **8x8 Grid**: Classic puzzle grid for strategic block placement
- **Drag & Drop**: Intuitive touch controls with visual feedback
- **16 Different Block Shapes**: Tetris-style pieces for varied gameplay
- **Line Clearing**: Clear full rows and columns for points
- **Combo System**: Multiplier bonuses for consecutive line clears
- **Progressive Difficulty**: Challenge increases as you play

### User Interface
- **Modern Design**: Beautiful gradient backgrounds and smooth animations
- **Mobile Optimized**: Responsive design that works on all screen sizes
- **Touch Controls**: Optimized for mobile devices with touch events
- **Visual Feedback**: Satisfying animations and particle effects
- **Sound Effects**: Optional audio feedback for actions

### Game Systems
- **Daily Rewards**: 7-day reward calendar with power-ups
- **High Score Tracking**: Persistent local storage of best scores
- **Power-ups**: Undo moves and bomb to clear blocks
- **Pause/Resume**: Full game state management

### Monetization Ready
- **Rewarded Ads**: Continue playing after game over
- **Interstitial Ads**: Framework for ad placement
- **In-app Purchases**: Structure for remove-ads option

## 🚀 Quick Start

### Prerequisites
- Modern web browser (Chrome, Firefox, Safari, Edge)
- Local web server (recommended for development)

### Installation
1. Clone or download the project files
2. Serve the files using a web server:
   ```bash
   # Using Python
   python -m http.server 8000
   
   # Using Node.js
   npx serve .
   
   # Using PHP
   php -S localhost:8000
   ```
3. Open `http://localhost:8000` in your browser

### Mobile Testing
- Open the game on mobile devices for the best experience
- Add to home screen for PWA functionality
- Test in both portrait and landscape orientations

## 📱 Mobile Optimization

### Performance Features
- **Touch Events**: Native touch handling for smooth mobile experience
- **Responsive Design**: Adapts to all screen sizes
- **Hardware Acceleration**: CSS transforms for smooth animations
- **Memory Efficient**: Optimized JavaScript for mobile performance
- **PWA Ready**: Service worker for offline play

### UI/UX Features
- **Large Touch Targets**: Easy to tap buttons and controls
- **Gesture Support**: Drag and drop with visual feedback
- **Visual Hierarchy**: Clear game state and score display
- **Smooth Animations**: 60fps animations for satisfying gameplay

## 🎯 Game Mechanics

### Scoring System
- **Base Points**: 10 points per block placed
- **Line Clear Bonus**: 100 points per cleared line
- **Combo Multiplier**: Increases with consecutive clears
- **Power-up Bonuses**: Additional points for strategic use

### Block Shapes
The game includes 16 different block shapes:
- Single blocks
- Horizontal and vertical lines (2-4 blocks)
- L-shapes and reverse L-shapes
- Squares (2x2)
- T-shapes
- Z-shapes and reverse Z-shapes
- Plus shapes
- Various corner and L-extensions

### Power-ups
- **Undo (3 uses)**: Revert the last move
- **Bomb (2 uses)**: Clear a 3x3 area in the center

## 💾 Data Storage

### Local Storage
- High scores persist between sessions
- Daily rewards tracking
- Game statistics (games played)
- User preferences (sound on/off)

### Progressive Web App
- Service worker for offline functionality
- App manifest for installation
- Responsive icon set
- Full-screen mode support

## 🔧 Technical Implementation

### File Structure
```
block-blast-game/
├── index.html          # Main game HTML
├── styles.css          # Complete styling and animations
├── game.js             # Full game logic and controls
├── manifest.json       # PWA manifest
├── sw.js              # Service worker
└── README.md          # This file
```

### Key Technologies
- **HTML5**: Semantic structure and canvas-free implementation
- **CSS3**: Grid layout, animations, and responsive design
- **JavaScript ES6+**: Modern JavaScript with classes and modules
- **Web Audio API**: Dynamic sound generation
- **Local Storage**: Persistent game data
- **Service Worker**: Offline functionality

### Performance Optimizations
- Efficient DOM manipulation
- Event delegation for better memory usage
- CSS transforms for smooth animations
- Throttled touch events
- Lazy loading of game assets

## 📊 Monetization Integration

### Ad Implementation
The game includes placeholders for ad integration:

#### Rewarded Ads
```javascript
// Continue after game over
watchAdToContinue() {
    // Ad implementation here
    // Clear some blocks after ad watch
}
```

#### Interstitial Ads
```javascript
// Show ads every 2-3 games
showInterstitialAd() {
    // Ad implementation here
}
```

### In-App Purchases
```javascript
// Remove ads purchase
removeAds() {
    // Purchase implementation here
}
```

## 🎨 Customization

### Theming
The game uses CSS variables for easy theming:
```css
:root {
    --primary-color: #667eea;
    --secondary-color: #764ba2;
    --accent-color: #f5576c;
}
```

### Sound Customization
Sounds are generated using Web Audio API:
```javascript
playSound(type) {
    // Customizable sound frequencies
    oscillator.frequency.value = 440; // A4 note
}
```

### Block Shapes
Add new shapes to the `blockShapes` array:
```javascript
this.blockShapes.push([
    [1, 1, 1],
    [0, 0, 1]
]);
```

## 🚀 Deployment

### Web Deployment
1. Upload files to web server
2. Ensure HTTPS is enabled (required for PWA)
3. Configure proper MIME types
4. Test on various devices

### Mobile App Stores
For native app distribution:

#### Android (Cordova/Capacitor)
```bash
npm install -g @capacitor/cli
npm install @capacitor/core
npx cap init BlockBlast com.blockblast.game
npx cap add android
npx cap run android
```

#### iOS (Cordova/Capacitor)
```bash
npx cap add ios
npx cap run ios
```

## 🎮 Game Controls

### Mobile
- **Drag**: Touch and hold a piece, then drag to the grid
- **Place**: Release finger to place the piece
- **Pause**: Tap the pause button during gameplay

### Desktop
- **Mouse Drag**: Click and drag pieces to the grid
- **Place**: Release mouse button to place
- **Keyboard**: ESC for pause, R for restart

## 🐛 Debugging

### Common Issues
1. **Touch not working**: Ensure touch events are properly bound
2. **Performance issues**: Check for memory leaks in event listeners
3. **Storage issues**: Verify local storage permissions
4. **PWA not installing**: Check manifest.json and service worker

### Development Tools
- Chrome DevTools for debugging
- Device emulation for mobile testing
- Network throttling for performance testing
- Lighthouse for PWA compliance

## 📈 Analytics Integration

Add analytics tracking:
```javascript
// Track game events
function trackEvent(eventName, properties) {
    // Analytics implementation
    gtag('event', eventName, properties);
}

// Example usage
trackEvent('game_start', { level: 1 });
trackEvent('game_over', { score: this.score });
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly on mobile devices
5. Submit a pull request

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

## 🎯 Future Enhancements

### Planned Features
- Multiplayer mode
- Additional power-ups
- Level-based gameplay
- Achievement system
- Cloud save synchronization
- More block shapes
- Theme customization
- Haptic feedback

### Technical Improvements
- WebGL rendering for better performance
- WebAssembly for game logic
- Advanced animations
- AI opponent mode
- Real-time multiplayer

---

**Enjoy playing Block Blast!** 🎮✨

For support or questions, please open an issue in the project repository.
