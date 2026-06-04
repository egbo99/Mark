// Random Joke Generator using External API

class JokeGenerator {
    constructor() {
        this.currentJoke = null;
        this.jokeHistory = [];
        this.favorites = [];
        this.apiUrl = 'https://official-joke-api.appspot.com';
        this.storageKeyHistory = 'jokeHistory';
        this.storageKeyFavorites = 'jokesFavorites';
        this.init();
    }

    init() {
        this.loadFromStorage();
        this.setupEventListeners();
        this.getJoke();
        this.updateStats();
        this.renderHistory();
        this.renderFavorites();
    }

    setupEventListeners() {
        // Get joke button
        document.getElementById('get-joke-btn').addEventListener('click', () => this.getJoke());

        // Reveal button
        document.getElementById('reveal-btn').addEventListener('click', () => this.revealAnswer());

        // Share button
        document.getElementById('share-btn').addEventListener('click', () => this.shareJoke());

        // Copy button
        document.getElementById('copy-btn').addEventListener('click', () => this.copyJoke());

        // Category selector
        document.getElementById('joke-category').addEventListener('change', (e) => {
            this.getJoke(e.target.value);
        });

        // Clear history
        document.getElementById('clear-history-btn').addEventListener('click', () => this.clearHistory());
    }

    async getJoke(category = 'any') {
        const display = document.getElementById('joke-display');
        const content = document.getElementById('joke-content');
        
        // Show loading state
        display.style.display = 'flex';
        content.style.display = 'none';

        try {
            let url;
            if (category === 'any') {
                url = `${this.apiUrl}/random_joke`;
            } else if (category === 'programming') {
                url = `${this.apiUrl}/jokes/programming/random`;
            } else if (category === 'knock-knock') {
                url = `${this.apiUrl}/jokes/knock-knock/random`;
            } else {
                url = `${this.apiUrl}/random_joke`;
            }

            const response = await fetch(url);
            if (!response.ok) throw new Error('Failed to fetch joke');

            const data = await response.json();
            
            // Handle different API response formats
            if (Array.isArray(data)) {
                this.currentJoke = data[0];
            } else {
                this.currentJoke = data;
            }

            // Hide loading and show joke
            display.style.display = 'none';
            content.style.display = 'block';
            this.renderJoke();
            this.addToHistory();
            this.updateStats();

        } catch (error) {
            console.error('Error fetching joke:', error);
            display.innerHTML = `
                <div class="joke-loading">
                    <p>😔 Oops! Could not load a joke. Please try again.</p>
                    <p style="font-size: 0.9rem; color: #999;">Error: ${error.message}</p>
                </div>
            `;
            this.showToast('Error loading joke', 'error');
        }
    }

    renderJoke() {
        const content = document.getElementById('joke-content');
        const setup = document.getElementById('joke-setup');
        const delivery = document.getElementById('joke-delivery');
        const text = document.getElementById('joke-text');
        const type = document.getElementById('joke-type');
        const revealBtn = document.getElementById('reveal-btn');

        if (this.currentJoke.setup && this.currentJoke.delivery) {
            // Two-part joke (setup and delivery)
            setup.textContent = this.currentJoke.setup;
            delivery.textContent = this.currentJoke.delivery;
            delivery.style.display = 'none';
            text.textContent = '';
            revealBtn.style.display = 'inline-flex';
        } else {
            // Single-line joke
            setup.textContent = '';
            text.textContent = this.currentJoke.joke || this.currentJoke.text || '';
            delivery.style.display = 'none';
            revealBtn.style.display = 'none';
        }

        type.textContent = `${this.currentJoke.type || 'general'} • ${this.currentJoke.category || 'general'}`.toUpperCase();
    }

    revealAnswer() {
        const delivery = document.getElementById('joke-delivery');
        const revealBtn = document.getElementById('reveal-btn');
        
        if (delivery.style.display === 'none') {
            delivery.style.display = 'block';
            revealBtn.innerHTML = '<span>✓ Answer Revealed</span>';
            revealBtn.disabled = true;
        }
    }

    addToHistory() {
        if (!this.currentJoke) return;

        const jokeText = this.getJokeText();
        const historyItem = {
            id: Date.now(),
            text: jokeText,
            timestamp: new Date().toLocaleString(),
            type: this.currentJoke.type || 'general'
        };

        this.jokeHistory.unshift(historyItem);
        if (this.jokeHistory.length > 50) {
            this.jokeHistory.pop();
        }

        this.saveToStorage();
        this.renderHistory();
    }

    getJokeText() {
        if (this.currentJoke.setup && this.currentJoke.delivery) {
            return `${this.currentJoke.setup}\n${this.currentJoke.delivery}`;
        }
        return this.currentJoke.joke || this.currentJoke.text || '';
    }

    toggleFavorite() {
        if (!this.currentJoke) return;

        const jokeText = this.getJokeText();
        const index = this.favorites.findIndex(fav => fav.text === jokeText);

        if (index > -1) {
            this.favorites.splice(index, 1);
            this.showToast('Removed from favorites', 'warning');
        } else {
            this.favorites.unshift({
                id: Date.now(),
                text: jokeText,
                type: this.currentJoke.type || 'general',
                addedAt: new Date().toLocaleString()
            });
            this.showToast('Added to favorites! ⭐', 'success');
        }

        this.saveToStorage();
        this.renderFavorites();
    }

    shareJoke() {
        const jokeText = this.getJokeText();
        const shareText = `Check out this joke from Augustine Club: ${jokeText}`;

        if (navigator.share) {
            navigator.share({
                title: 'Augustine Club - Joke Generator',
                text: shareText,
            }).catch(err => console.log('Share failed:', err));
        } else {
            // Fallback: copy to clipboard
            this.copyJoke();
        }
    }

    copyJoke() {
        const jokeText = this.getJokeText();
        navigator.clipboard.writeText(jokeText).then(() => {
            this.showToast('Joke copied to clipboard! 📋', 'success');
        }).catch(() => {
            this.showToast('Failed to copy', 'error');
        });
    }

    clearHistory() {
        if (confirm('Are you sure you want to clear all joke history?')) {
            this.jokeHistory = [];
            this.saveToStorage();
            this.renderHistory();
            this.updateStats();
            this.showToast('History cleared', 'warning');
        }
    }

    removeFavorite(id) {
        this.favorites = this.favorites.filter(fav => fav.id !== id);
        this.saveToStorage();
        this.renderFavorites();
        this.updateStats();
    }

    renderHistory() {
        const historyContainer = document.getElementById('joke-history');

        if (this.jokeHistory.length === 0) {
            historyContainer.innerHTML = '<p class="empty-history">No jokes saved yet. Get a joke and it will appear here!</p>';
            return;
        }

        historyContainer.innerHTML = this.jokeHistory.map(item => `
            <div class="joke-history-item" onclick="app.playHistoryJoke(${item.id})">
                <div class="joke-history-text">${this.escapeHtml(item.text.substring(0, 100))}${item.text.length > 100 ? '...' : ''}</div>
                <div class="joke-timestamp">${item.timestamp}</div>
            </div>
        `).join('');
    }

    renderFavorites() {
        const favoritesContainer = document.getElementById('favorites-list');

        if (this.favorites.length === 0) {
            favoritesContainer.innerHTML = '<p class="empty-favorites">No favorite jokes yet. Click the heart to add!</p>';
            return;
        }

        favoritesContainer.innerHTML = this.favorites.map(item => `
            <div class="favorite-item">
                <button class="remove-favorite" onclick="app.removeFavorite(${item.id})">×</button>
                <div class="favorite-text">${this.escapeHtml(item.text)}</div>
                <div style="font-size: 0.85rem; color: #666; margin-top: 0.5rem;">
                    Added: ${item.addedAt}
                </div>
            </div>
        `).join('');
    }

    playHistoryJoke(id) {
        const item = this.jokeHistory.find(h => h.id === id);
        if (item) {
            this.currentJoke = { joke: item.text, type: item.type };
            const content = document.getElementById('joke-content');
            content.style.display = 'block';
            document.getElementById('joke-display').style.display = 'none';
            document.getElementById('joke-setup').textContent = item.text;
            document.getElementById('joke-text').textContent = '';
            document.getElementById('joke-type').textContent = item.type.toUpperCase();
            document.getElementById('reveal-btn').style.display = 'none';
        }
    }

    updateStats() {
        document.getElementById('total-jokes').textContent = this.jokeHistory.length;
        document.getElementById('favorite-count').textContent = this.favorites.length;
        
        // Find most viewed (most recent by default)
        if (this.jokeHistory.length > 0) {
            document.getElementById('most-viewed').textContent = this.jokeHistory[0].type;
        }
    }

    saveToStorage() {
        localStorage.setItem(this.storageKeyHistory, JSON.stringify(this.jokeHistory));
        localStorage.setItem(this.storageKeyFavorites, JSON.stringify(this.favorites));
    }

    loadFromStorage() {
        const history = localStorage.getItem(this.storageKeyHistory);
        const favorites = localStorage.getItem(this.storageKeyFavorites);

        if (history) {
            try {
                this.jokeHistory = JSON.parse(history);
            } catch (e) {
                console.error('Error loading history:', e);
            }
        }

        if (favorites) {
            try {
                this.favorites = JSON.parse(favorites);
            } catch (e) {
                console.error('Error loading favorites:', e);
            }
        }
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = `toast show ${type}`;

        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize the app
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new JokeGenerator();
});
