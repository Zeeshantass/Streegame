// Stress Relief App - Main JavaScript File
// All functionality using vanilla JavaScript

// ==================== CONSTANTS & CONFIG ====================
const STORAGE_PREFIX = 'SR_APP_';
const KEYS = {
    THEME: STORAGE_PREFIX + 'theme',
    JOURNAL: STORAGE_PREFIX + 'journal',
    PROGRESS: STORAGE_PREFIX + 'progress',
    SOUND: STORAGE_PREFIX + 'sound',
    VOLUME: STORAGE_PREFIX + 'volume'
};

const BREATHING_PRESETS = {
    '4-4-4-4': { inhale: 4, hold1: 4, exhale: 4, hold2: 4 },
    '4-7-8': { inhale: 4, hold1: 7, exhale: 8, hold2: 0 },
    '5-5-5-5': { inhale: 5, hold1: 5, exhale: 5, hold2: 5 }
};

// ==================== STATE MANAGEMENT ====================
const state = {
    currentTab: 'breathing',
    breathing: {
        running: false,
        paused: false,
        currentPhase: null,
        timeRemaining: 0,
        preset: '4-4-4-4',
        animationId: null,
        vibration: false,
        startTime: null
    },
    timer: {
        running: false,
        paused: false,
        totalSeconds: 0,
        remainingSeconds: 0,
        intervalId: null
    },
    journal: {
        entries: [],
        filter: 'all',
        searchTerm: ''
    },
    sounds: {
        current: null,
        audioContext: null,
        source: null,
        volume: 50
    },
    progress: {
        streak: 0,
        dailyData: {} // { 'YYYY-MM-DD': { breathing: 0, timer: 0, journal: 0 } }
    }
};

// ==================== UTILITY FUNCTIONS ====================
function loadFromStorage(key, defaultValue = null) {
    try {
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : defaultValue;
    } catch (e) {
        console.error('Error loading from storage:', e);
        return defaultValue;
    }
}

function saveToStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
        console.error('Error saving to storage:', e);
    }
}

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getTodayKey() {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
}

function vibrate(pattern) {
    if ('vibrate' in navigator && state.breathing.vibration) {
        navigator.vibrate(pattern);
    }
}

// ==================== THEME MANAGEMENT ====================
function initTheme() {
    const savedTheme = localStorage.getItem(KEYS.THEME) || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem(KEYS.THEME, newTheme);
    updateThemeIcon(newTheme);
}

function updateThemeIcon(theme) {
    const icon = document.getElementById('themeIcon');
    icon.textContent = theme === 'dark' ? '☀️' : '🌙';
}

// ==================== TAB NAVIGATION ====================
function initTabs() {
    const tabs = document.querySelectorAll('.tab');
    const panels = document.querySelectorAll('.panel');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabName = tab.dataset.tab;
            switchTab(tabName);
        });

        // Keyboard navigation
        tab.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                const tabName = tab.dataset.tab;
                switchTab(tabName);
            }
        });
    });
}

function switchTab(tabName) {
    // Pause breathing if switching away
    if (state.currentTab === 'breathing' && state.breathing.running) {
        pauseBreathing();
    }

    // Stop sounds if switching away
    if (state.currentTab === 'sounds' && state.sounds.current) {
        stopSound();
    }

    state.currentTab = tabName;

    // Update tabs
    document.querySelectorAll('.tab').forEach(tab => {
        const isActive = tab.dataset.tab === tabName;
        tab.classList.toggle('active', isActive);
        tab.setAttribute('aria-selected', isActive);
    });

    // Update panels
    document.querySelectorAll('.panel').forEach(panel => {
        panel.classList.toggle('active', panel.id === `${tabName}-panel`);
    });

    // Load tab-specific data
    if (tabName === 'journal') {
        loadJournalEntries();
    } else if (tabName === 'progress') {
        updateProgressDisplay();
    }
}

// ==================== BREATHING MODULE ====================
function initBreathing() {
    const startBtn = document.getElementById('breathingStart');
    const pauseBtn = document.getElementById('breathingPause');
    const resetBtn = document.getElementById('breathingReset');
    const presetSelect = document.getElementById('breathingPreset');
    const vibrationToggle = document.getElementById('vibrationToggle');

    startBtn.addEventListener('click', startBreathing);
    pauseBtn.addEventListener('click', pauseBreathing);
    resetBtn.addEventListener('click', resetBreathing);
    presetSelect.addEventListener('change', (e) => {
        state.breathing.preset = e.target.value;
        if (!state.breathing.running) {
            resetBreathing();
        }
    });
    vibrationToggle.addEventListener('change', (e) => {
        state.breathing.vibration = e.target.checked;
    });
}

function startBreathing() {
    if (state.breathing.paused) {
        state.breathing.running = true;
        state.breathing.paused = false;
    } else {
        resetBreathing();
        state.breathing.running = true;
        state.breathing.paused = false;
        state.breathing.startTime = Date.now();
    }

    const preset = BREATHING_PRESETS[state.breathing.preset];
    state.breathing.timeRemaining = preset.inhale;
    state.breathing.currentPhase = 'inhale';

    updateBreathingUI();
    animateBreathing();
    runBreathingCycle();

    document.getElementById('breathingStart').disabled = true;
    document.getElementById('breathingPause').disabled = false;
}

function pauseBreathing() {
    state.breathing.running = false;
    state.breathing.paused = true;
    clearInterval(state.breathing.intervalId);
    saveBreathingProgress();
    document.getElementById('breathingStart').disabled = false;
    document.getElementById('breathingPause').disabled = true;
}

function resetBreathing() {
    const wasRunning = state.breathing.running;
    state.breathing.running = false;
    state.breathing.paused = false;
    state.breathing.currentPhase = null;
    state.breathing.timeRemaining = 0;
    clearInterval(state.breathing.intervalId);
    
    const circle = document.getElementById('breathingCircle');
    circle.className = 'breathing-circle';
    document.getElementById('breathingLabel').textContent = 'Ready';
    document.getElementById('breathingCountdown').textContent = '';
    
    if (wasRunning) {
        saveBreathingProgress();
    }
    
    state.breathing.startTime = null;
    document.getElementById('breathingStart').disabled = false;
    document.getElementById('breathingPause').disabled = true;
}

function saveBreathingProgress() {
    if (state.breathing.startTime) {
        const elapsedMinutes = (Date.now() - state.breathing.startTime) / 60000;
        const today = getTodayKey();
        if (!state.progress.dailyData[today]) {
            state.progress.dailyData[today] = { breathing: 0, timer: 0, journal: 0 };
        }
        state.progress.dailyData[today].breathing += elapsedMinutes;
        saveProgress();
        state.breathing.startTime = Date.now(); // Reset for potential resume
    }
}

function runBreathingCycle() {
    const preset = BREATHING_PRESETS[state.breathing.preset];
    let cycleComplete = false;

    state.breathing.intervalId = setInterval(() => {
        if (!state.breathing.running) return;

        state.breathing.timeRemaining--;

        if (state.breathing.timeRemaining <= 0) {
            // Move to next phase
            switch (state.breathing.currentPhase) {
                case 'inhale':
                    if (preset.hold1 > 0) {
                        state.breathing.currentPhase = 'hold1';
                        state.breathing.timeRemaining = preset.hold1;
                        vibrate(100);
                    } else {
                        state.breathing.currentPhase = 'exhale';
                        state.breathing.timeRemaining = preset.exhale;
                        vibrate(100);
                    }
                    break;
                case 'hold1':
                    state.breathing.currentPhase = 'exhale';
                    state.breathing.timeRemaining = preset.exhale;
                    vibrate(100);
                    break;
                case 'exhale':
                    if (preset.hold2 > 0) {
                        state.breathing.currentPhase = 'hold2';
                        state.breathing.timeRemaining = preset.hold2;
                        vibrate(100);
                    } else {
                        cycleComplete = true;
                    }
                    break;
                case 'hold2':
                    cycleComplete = true;
                    break;
            }

            if (cycleComplete) {
                // Start new cycle
                state.breathing.currentPhase = 'inhale';
                state.breathing.timeRemaining = preset.inhale;
                vibrate([100, 50, 100]);
            }
        }

        updateBreathingUI();
        animateBreathing();
    }, 1000);
}

function updateBreathingUI() {
    const labelEl = document.getElementById('breathingLabel');
    const countdownEl = document.getElementById('breathingCountdown');
    const preset = BREATHING_PRESETS[state.breathing.preset];

    const phaseLabels = {
        inhale: 'Inhale',
        hold1: 'Hold',
        exhale: 'Exhale',
        hold2: 'Hold'
    };

    labelEl.textContent = phaseLabels[state.breathing.currentPhase] || 'Ready';
    countdownEl.textContent = state.breathing.running && state.breathing.timeRemaining > 0 
        ? state.breathing.timeRemaining 
        : '';

    // Track breathing time for progress
    if (state.breathing.running && state.breathing.currentPhase) {
        const today = getTodayKey();
        if (!state.progress.dailyData[today]) {
            state.progress.dailyData[today] = { breathing: 0, timer: 0, journal: 0 };
        }
        // Increment every second (will be saved when paused/stopped)
    }
}

function animateBreathing() {
    const circle = document.getElementById('breathingCircle');
    const preset = BREATHING_PRESETS[state.breathing.preset];

    if (!state.breathing.running) {
        circle.className = 'breathing-circle';
        return;
    }

    const totalDuration = preset.inhale + preset.hold1 + preset.exhale + preset.hold2;
    let currentTime = 0;

    // Calculate current time in cycle
    switch (state.breathing.currentPhase) {
        case 'inhale':
            currentTime = preset.inhale - state.breathing.timeRemaining;
            break;
        case 'hold1':
            currentTime = preset.inhale + preset.hold1 - state.breathing.timeRemaining;
            break;
        case 'exhale':
            currentTime = preset.inhale + preset.hold1 + preset.exhale - state.breathing.timeRemaining;
            break;
        case 'hold2':
            currentTime = preset.inhale + preset.hold1 + preset.exhale + preset.hold2 - state.breathing.timeRemaining;
            break;
    }

    circle.className = 'breathing-circle';

    if (state.breathing.currentPhase === 'inhale') {
        circle.classList.add('expand');
        circle.style.backgroundColor = '#667eea';
    } else if (state.breathing.currentPhase === 'hold1') {
        circle.style.transform = `scale(1.5)`;
        circle.style.backgroundColor = '#9f7aea';
    } else if (state.breathing.currentPhase === 'exhale') {
        circle.classList.add('contract');
        circle.style.backgroundColor = '#48bb78';
    } else if (state.breathing.currentPhase === 'hold2') {
        circle.style.transform = `scale(1)`;
        circle.style.backgroundColor = '#9f7aea';
    }
}

// ==================== TIMER MODULE ====================
function initTimer() {
    const startBtn = document.getElementById('timerStart');
    const pauseBtn = document.getElementById('timerPause');
    const resetBtn = document.getElementById('timerReset');
    const quickButtons = document.querySelectorAll('.btn-quick');
    const customInput = document.getElementById('customMinutes');

    startBtn.addEventListener('click', startTimer);
    pauseBtn.addEventListener('click', pauseTimer);
    resetBtn.addEventListener('click', resetTimer);

    quickButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const minutes = parseInt(btn.dataset.minutes);
            setTimer(minutes * 60);
            resetTimer();
        });
    });

    customInput.addEventListener('change', (e) => {
        const minutes = Math.max(1, Math.min(60, parseInt(e.target.value) || 5));
        e.target.value = minutes;
        setTimer(minutes * 60);
        resetTimer();
    });
}

function setTimer(seconds) {
    state.timer.totalSeconds = seconds;
    state.timer.remainingSeconds = seconds;
    updateTimerDisplay();
}

function startTimer() {
    if (state.timer.paused) {
        state.timer.running = true;
        state.timer.paused = false;
    } else {
        if (state.timer.totalSeconds === 0) {
            setTimer(5 * 60); // Default 5 minutes
        }
        state.timer.remainingSeconds = state.timer.totalSeconds;
        state.timer.running = true;
        state.timer.paused = false;
    }

    state.timer.intervalId = setInterval(() => {
        if (!state.timer.running) return;

        state.timer.remainingSeconds--;

        if (state.timer.remainingSeconds <= 0) {
            finishTimer();
        } else {
            updateTimerDisplay();
        }
    }, 1000);

    document.getElementById('timerStart').disabled = true;
    document.getElementById('timerPause').disabled = false;
    updateTimerDisplay();
}

function pauseTimer() {
    state.timer.running = false;
    state.timer.paused = true;
    clearInterval(state.timer.intervalId);
    document.getElementById('timerStart').disabled = false;
    document.getElementById('timerPause').disabled = true;
    
    // Save timer progress
    saveProgress();
}

function resetTimer() {
    state.timer.running = false;
    state.timer.paused = false;
    clearInterval(state.timer.intervalId);
    state.timer.remainingSeconds = state.timer.totalSeconds;
    
    const celebration = document.getElementById('timerCelebration');
    celebration.classList.add('hidden');
    
    document.getElementById('timerStart').disabled = false;
    document.getElementById('timerPause').disabled = true;
    updateTimerDisplay();
}

function finishTimer() {
    state.timer.running = false;
    state.timer.paused = false;
    clearInterval(state.timer.intervalId);
    state.timer.remainingSeconds = 0;

    // Celebration
    const celebration = document.getElementById('timerCelebration');
    celebration.textContent = '🎉 Well done! 🎉';
    celebration.classList.remove('hidden');

    // Play completion sound
    playCompletionSound();

    // Save progress
    const today = getTodayKey();
    if (!state.progress.dailyData[today]) {
        state.progress.dailyData[today] = { breathing: 0, timer: 0, journal: 0 };
    }
    state.progress.dailyData[today].timer += state.timer.totalSeconds / 60;
    saveProgress();

    document.getElementById('timerStart').disabled = false;
    document.getElementById('timerPause').disabled = true;
    updateTimerDisplay();
}

function updateTimerDisplay() {
    const timeEl = document.getElementById('timerTime');
    timeEl.textContent = formatTime(state.timer.remainingSeconds);
}

function playCompletionSound() {
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.setValueAtTime(440, audioContext.currentTime);
        oscillator.frequency.setValueAtTime(523.25, audioContext.currentTime + 0.1);
        oscillator.frequency.setValueAtTime(659.25, audioContext.currentTime + 0.2);

        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
    } catch (e) {
        console.error('Error playing sound:', e);
    }
}

// ==================== JOURNAL MODULE ====================
function initJournal() {
    const form = document.getElementById('journalForm');
    const feelingSlider = document.getElementById('journalFeeling');
    const feelingOutput = document.getElementById('feelingOutput');
    const searchInput = document.getElementById('journalSearch');
    const filterButtons = document.querySelectorAll('.btn-filter');
    const clearAllBtn = document.getElementById('clearAllEntries');

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        saveJournalEntry();
    });

    feelingSlider.addEventListener('input', (e) => {
        feelingOutput.textContent = e.target.value;
    });

    searchInput.addEventListener('input', (e) => {
        state.journal.searchTerm = e.target.value.toLowerCase();
        loadJournalEntries();
    });

    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.journal.filter = btn.dataset.filter;
            loadJournalEntries();
        });
    });

    clearAllBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to delete all journal entries? This cannot be undone.')) {
            state.journal.entries = [];
            saveJournalEntries();
            loadJournalEntries();
        }
    });

    loadJournalEntries();
}

function saveJournalEntry() {
    const entry = {
        id: Date.now(),
        date: new Date().toISOString(),
        happened: document.getElementById('journalHappened').value.trim(),
        feeling: parseInt(document.getElementById('journalFeeling').value),
        thoughts: document.getElementById('journalThoughts').value.trim(),
        nextStep: document.getElementById('journalNextStep').value.trim()
    };

    if (!entry.happened || !entry.thoughts || !entry.nextStep) {
        alert('Please fill in all required fields.');
        return;
    }

    state.journal.entries.unshift(entry);
    saveJournalEntries();

    // Update progress
    const today = getTodayKey();
    if (!state.progress.dailyData[today]) {
        state.progress.dailyData[today] = { breathing: 0, timer: 0, journal: 0 };
    }
    state.progress.dailyData[today].journal++;
    saveProgress();

    // Reset form
    document.getElementById('journalForm').reset();
    document.getElementById('feelingOutput').textContent = '5';

    loadJournalEntries();
}

function loadJournalEntries() {
    const entriesContainer = document.getElementById('journalEntries');
    let filteredEntries = [...state.journal.entries];

    // Apply search filter
    if (state.journal.searchTerm) {
        filteredEntries = filteredEntries.filter(entry => {
            const searchText = `${entry.happened} ${entry.thoughts} ${entry.nextStep}`.toLowerCase();
            return searchText.includes(state.journal.searchTerm);
        });
    }

    // Apply date filter
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);

    if (state.journal.filter === 'today') {
        filteredEntries = filteredEntries.filter(entry => {
            const entryDate = new Date(entry.date);
            return entryDate >= today;
        });
    } else if (state.journal.filter === 'week') {
        filteredEntries = filteredEntries.filter(entry => {
            const entryDate = new Date(entry.date);
            return entryDate >= weekAgo;
        });
    }

    if (filteredEntries.length === 0) {
        entriesContainer.innerHTML = '<div class="empty-state">No entries found. Start by writing your first entry above.</div>';
        return;
    }

    entriesContainer.innerHTML = filteredEntries.map(entry => {
        const entryDate = new Date(entry.date);
        const dateStr = entryDate.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

        return `
            <div class="journal-entry">
                <div class="journal-entry-header">
                    <span class="journal-entry-date">${dateStr}</span>
                    <span class="journal-entry-feeling">Feeling: ${entry.feeling}/10</span>
                </div>
                <div class="journal-entry-content">
                    <div class="journal-entry-field">
                        <div class="journal-entry-field-label">What happened:</div>
                        <div class="journal-entry-field-value">${escapeHtml(entry.happened)}</div>
                    </div>
                    <div class="journal-entry-field">
                        <div class="journal-entry-field-label">Thoughts:</div>
                        <div class="journal-entry-field-value">${escapeHtml(entry.thoughts)}</div>
                    </div>
                    <div class="journal-entry-field">
                        <div class="journal-entry-field-label">Next step:</div>
                        <div class="journal-entry-field-value">${escapeHtml(entry.nextStep)}</div>
                    </div>
                </div>
                <div class="journal-entry-actions">
                    <button class="btn btn-danger" onclick="deleteJournalEntry(${entry.id})">Delete</button>
                </div>
            </div>
        `;
    }).join('');
}

function deleteJournalEntry(id) {
    if (confirm('Are you sure you want to delete this entry?')) {
        state.journal.entries = state.journal.entries.filter(entry => entry.id !== id);
        saveJournalEntries();
        loadJournalEntries();
    }
}

// Make deleteJournalEntry globally accessible for inline onclick handlers
window.deleteJournalEntry = deleteJournalEntry;

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function saveJournalEntries() {
    saveToStorage(KEYS.JOURNAL, state.journal.entries);
}

function loadJournalEntriesFromStorage() {
    state.journal.entries = loadFromStorage(KEYS.JOURNAL, []);
}

// ==================== SOUNDS MODULE ====================
function initSounds() {
    const soundOptions = document.querySelectorAll('.sound-option');
    const playBtn = document.getElementById('soundPlay');
    const stopBtn = document.getElementById('soundStop');
    const volumeSlider = document.getElementById('soundVolume');
    const volumeOutput = document.getElementById('volumeOutput');

    // Load saved sound and volume
    const savedSound = localStorage.getItem(KEYS.SOUND);
    const savedVolume = parseInt(localStorage.getItem(KEYS.VOLUME)) || 50;
    
    if (savedSound) {
        const option = document.querySelector(`[data-sound="${savedSound}"]`);
        if (option) {
            option.classList.add('active');
            state.sounds.current = savedSound;
        }
    }
    
    volumeSlider.value = savedVolume;
    volumeOutput.textContent = `${savedVolume}%`;
    state.sounds.volume = savedVolume;

    soundOptions.forEach(option => {
        option.addEventListener('click', () => {
            if (state.sounds.current) {
                stopSound();
            }
            
            soundOptions.forEach(opt => opt.classList.remove('active'));
            option.classList.add('active');
            state.sounds.current = option.dataset.sound;
            localStorage.setItem(KEYS.SOUND, state.sounds.current);
        });
    });

    playBtn.addEventListener('click', playSound);
    stopBtn.addEventListener('click', stopSound);

    volumeSlider.addEventListener('input', (e) => {
        const volume = parseInt(e.target.value);
        volumeOutput.textContent = `${volume}%`;
        state.sounds.volume = volume;
        localStorage.setItem(KEYS.VOLUME, volume);
        
        if (state.sounds.source && state.sounds.audioContext) {
            const gainNode = state.sounds.source.gain || state.sounds.gainNode;
            if (gainNode) {
                gainNode.gain.value = volume / 100;
            }
        }
    });
}

function playSound() {
    if (!state.sounds.current) {
        alert('Please select a sound first.');
        return;
    }

    try {
        // Initialize audio context
        if (!state.sounds.audioContext) {
            state.sounds.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }

        // Stop existing sound
        if (state.sounds.source) {
            stopSound();
        }

        const ctx = state.sounds.audioContext;
        
        // Create gain node for volume control
        const gainNode = ctx.createGain();
        gainNode.gain.value = state.sounds.volume / 100;
        gainNode.connect(ctx.destination);

        // Create sound based on selection
        if (state.sounds.current === 'rain') {
            createRainSound(ctx, gainNode);
        } else if (state.sounds.current === 'ocean') {
            createOceanSound(ctx, gainNode);
        } else if (state.sounds.current === 'whitenoise') {
            createWhiteNoiseSound(ctx, gainNode);
        }

        document.getElementById('soundPlay').disabled = true;
        document.getElementById('soundStop').disabled = false;
    } catch (e) {
        console.error('Error playing sound:', e);
        alert('Error playing sound. Please try again.');
    }
}

function createRainSound(ctx, gainNode) {
    // Rain: filtered noise with varying frequencies
    const bufferSize = 4096;
    const noise = ctx.createScriptProcessor(bufferSize, 1, 1);
    
    noise.onaudioprocess = (e) => {
        const output = e.outputBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            output[i] = (Math.random() * 2 - 1) * 0.3;
        }
    };

    // Low-pass filter for rain effect
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1000;
    filter.Q.value = 1;

    noise.connect(filter);
    filter.connect(gainNode);
    
    state.sounds.source = noise;
    state.sounds.gainNode = gainNode;
}

function createOceanSound(ctx, gainNode) {
    // Ocean: combination of filtered noise and low-frequency oscillations
    const bufferSize = 4096;
    const noise = ctx.createScriptProcessor(bufferSize, 1, 1);
    
    let phase = 0;
    noise.onaudioprocess = (e) => {
        const output = e.outputBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            const wave = Math.sin(phase) * 0.2;
            const n = (Math.random() * 2 - 1) * 0.15;
            output[i] = (wave + n) * 0.6;
            phase += (2 * Math.PI * 0.5) / ctx.sampleRate;
        }
    };

    // Low-pass filter for ocean effect
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 800;
    filter.Q.value = 0.5;

    noise.connect(filter);
    filter.connect(gainNode);
    
    state.sounds.source = noise;
    state.sounds.gainNode = gainNode;
}

function createWhiteNoiseSound(ctx, gainNode) {
    // White noise: unfiltered random noise
    const bufferSize = 4096;
    const noise = ctx.createScriptProcessor(bufferSize, 1, 1);
    
    noise.onaudioprocess = (e) => {
        const output = e.outputBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            output[i] = (Math.random() * 2 - 1) * 0.2;
        }
    };

    noise.connect(gainNode);
    
    state.sounds.source = noise;
    state.sounds.gainNode = gainNode;
}

function stopSound() {
    if (state.sounds.source) {
        try {
            state.sounds.source.disconnect();
            if (state.sounds.source.stop) {
                state.sounds.source.stop();
            }
        } catch (e) {
            // Source may already be stopped
        }
        state.sounds.source = null;
    }

    document.getElementById('soundPlay').disabled = false;
    document.getElementById('soundStop').disabled = true;
}

// ==================== PROGRESS MODULE ====================
function initProgress() {
    const resetBtn = document.getElementById('resetProgress');
    resetBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to reset all progress? This cannot be undone.')) {
            state.progress = {
                streak: 0,
                dailyData: {}
            };
            saveProgress();
            updateProgressDisplay();
        }
    });

    loadProgress();
    updateProgressDisplay();
}

function loadProgress() {
    const saved = loadFromStorage(KEYS.PROGRESS, { streak: 0, dailyData: {} });
    state.progress.streak = saved.streak || 0;
    state.progress.dailyData = saved.dailyData || {};
    calculateStreak();
}

function saveProgress() {
    calculateStreak();
    saveToStorage(KEYS.PROGRESS, state.progress);
}

function calculateStreak() {
    const today = getTodayKey();
    const todayDate = new Date();
    let streak = 0;
    let checkDate = new Date(todayDate);

    // Check consecutive days backwards from today
    while (true) {
        const dateKey = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`;
        const dayData = state.progress.dailyData[dateKey] || { breathing: 0, timer: 0, journal: 0 };

        // Streak continues if: at least 1 journal entry OR at least 3 minutes of timer/breathing
        const hasActivity = dayData.journal > 0 || (dayData.timer + dayData.breathing) >= 3;

        if (hasActivity) {
            streak++;
            checkDate.setDate(checkDate.getDate() - 1);
        } else {
            break;
        }

        // Prevent infinite loop
        if (streak > 365) break;
    }

    state.progress.streak = streak;
}

function updateProgressDisplay() {
    // Update stats
    const today = getTodayKey();
    const todayData = state.progress.dailyData[today] || { breathing: 0, timer: 0, journal: 0 };

    document.getElementById('streakValue').textContent = state.progress.streak;
    
    // Calculate totals
    let totalBreathing = 0;
    let totalTimer = 0;
    let totalJournal = 0;

    Object.values(state.progress.dailyData).forEach(day => {
        totalBreathing += day.breathing || 0;
        totalTimer += day.timer || 0;
        totalJournal += day.journal || 0;
    });

    document.getElementById('breathingMinutes').textContent = Math.round(totalBreathing);
    document.getElementById('timerMinutes').textContent = Math.round(totalTimer);
    document.getElementById('journalEntriesCount').textContent = totalJournal;

    // Update weekly chart
    updateWeeklyChart();
}

function updateWeeklyChart() {
    const chartContainer = document.getElementById('weeklyChart');
    const today = new Date();
    const days = [];

    // Get last 7 days
    for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        const dayData = state.progress.dailyData[dateKey] || { breathing: 0, timer: 0, journal: 0 };
        const totalMinutes = Math.round(dayData.breathing + dayData.timer);
        
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        days.push({ name: dayName, minutes: totalMinutes });
    }

    // Find max for scaling
    const maxMinutes = Math.max(1, ...days.map(d => d.minutes));

    chartContainer.innerHTML = days.map(day => {
        const percentage = (day.minutes / maxMinutes) * 100;
        return `
            <div class="weekly-bar">
                <div class="weekly-bar-label">${day.name}</div>
                <div class="weekly-bar-container">
                    <div class="weekly-bar-fill" style="width: ${percentage}%">
                        ${day.minutes > 0 ? day.minutes : ''}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// ==================== QUICK CALM ====================
function initQuickCalm() {
    const quickCalmBtn = document.getElementById('quickCalmBtn');
    quickCalmBtn.addEventListener('click', () => {
        // Switch to breathing tab
        switchTab('breathing');
        
        // Set to 1 minute (approximately 4 cycles of 4-4-4-4)
        state.breathing.preset = '4-4-4-4';
        document.getElementById('breathingPreset').value = '4-4-4-4';
        
        // Start breathing
        setTimeout(() => {
            startBreathing();
        }, 100);
    });
}

// ==================== INITIALIZATION ====================
function init() {
    // Initialize theme
    initTheme();
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);

    // Initialize all modules
    initTabs();
    initBreathing();
    initTimer();
    loadJournalEntriesFromStorage();
    initJournal();
    initSounds();
    initProgress();
    initQuickCalm();

    // Auto-save breathing progress periodically while running
    setInterval(() => {
        if (state.breathing.running && state.breathing.startTime) {
            const elapsedMinutes = (Date.now() - state.breathing.startTime) / 60000;
            if (elapsedMinutes >= 1) {
                // Save every full minute and reset timer
                saveBreathingProgress();
            }
        }
    }, 60000);

    console.log('Stress Relief App initialized');
}

// Start the app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

