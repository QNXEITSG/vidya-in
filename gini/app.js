/**
 * GINI-AI Main Application v2
 * app.js
 *
 * Integrates: API client, State manager, UI manager, Voice manager.
 * Voice flow: Mic Press → Listen → Recognize → Auto-submit → Response → TTS → Idle
 */

'use strict';

class GiniAssistantApp {
    constructor() {
        this.api          = new GiniAPIClient(); // Dynamic environment URL
        this.stateManager = new AssistantStateManager();
        this.ui           = new AssistantUIManager();
        this.voiceManager = null;  // Initialised in initVoice()

        this._lastResponseText = '';   // Used by voice auto-speak
        this.speechConfig = { rate: 0.92, pitch: 1.1 };  // TTS settings (Speech Labs sliders)
        this._healthRetryTimer = null;
        this._loadingMemory = false;

        /* GINI_SERVICE — frontend-side abstraction (spec §24).
           The intelligence backend can be replaced without touching the UI. */
        this.giniService = {
            sendMessage: (message, userId, sessionId) => this.api.sendMessage(message, userId, sessionId),
            streamResponse: null, /* backend streaming not available yet — never fake it */
            stopGeneration: () => this.api.stopGeneration(),
            getStatus: () => this.api.getHealth(),
            clearSession: () => {
                this.stateManager.sessionId = null;
                this._lastUserMessage = null;
                this._lastResponseText = '';
                this.ui.clearChat();
            },
        };

        this.init();
    }

    // ─── Boot ─────────────────────────────────────────────────

    async init() {
        console.log('🚀 Initialising GINI-AI Assistant...');

        // Wire state → UI
        this.stateManager.subscribe(stateInfo => {
            this.ui.updateState(stateInfo);
        });

        // DOM listeners (text chat)
        this._setupEventListeners();

        // Wire the chat-clear button (was dead before)
        const clearBtn = this.ui.elements.clearChatBtn;
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                if (confirm('Clear this conversation?')) this.clearChat();
            });
        }

        // Voice
        this._initVoice();

        // Health check — on failure the banner stays up and we keep retrying
        await this._checkBackendHealth();

        // Ready
        this.stateManager.transition('idle');
        console.log('✅ GINI-AI ready');
    }

    // ─── Text chat event listeners ────────────────────────────

    _setupEventListeners() {
        const input   = this.ui.elements.messageInput;
        const sendBtn = this.ui.elements.sendButton;

        // Send button
        sendBtn.addEventListener('click', () => this.handleSendMessage());

        // ENTER send · SHIFT+ENTER newline · ESC stop
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (!sendBtn.disabled) this.handleSendMessage();
            }
            if (e.key === 'Escape' && this.stateManager.state === 'thinking') {
                this.stopGeneration();
            }
        });

        // Global ESC → stop generation (also works when input not focused)
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.stateManager.state === 'thinking') {
                this.stopGeneration();
            }
        });

        // Quick-action chips
        document.querySelectorAll('.action-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const command = btn.dataset.command;
                input.value = command;
                if (!sendBtn.disabled) this.handleSendMessage();
                else this.ui.focusInput();
            });
        });
    }

    // ─── GINI v2: stop · regenerate · new session · commands ──

    stopGeneration() {
        let stopped = this.api.stopGeneration();
        if (this._chatAbort) {
            this._chatAbort.abort();
            this._chatAbort = null;
            stopped = true;
        }
        if (stopped) {
            this.ui.removeLoadingIndicator();
            this.ui.addMessage('Generation stopped.', 'system');
            this.stateManager.transition('idle');
        }
        return stopped;
    }

    regenerate() {
        if (!this._lastUserMessage || this.stateManager.state !== 'idle') return;
        /* remove the last assistant bubble so the new answer replaces it */
        const bubbles = this.ui.elements.chatMessages.querySelectorAll('.message.assistant:not(#loading-indicator)');
        if (bubbles.length) bubbles[bubbles.length - 1].remove();
        this.ui.addMessage(this._lastUserMessage, 'user');
        this._sendMessageCore(this._lastUserMessage, false);
    }

    newSession() {
        this.api.stopGeneration();
        this.stateManager.sessionId = null;
        this._lastUserMessage = null;
        this._lastResponseText = '';
        this.ui.clearChat();
        this.ui.hideError();
        if (this.stateManager.state !== 'idle') this.stateManager.transition('idle');
        this.ui.writeConsoleLog('New session started — context cleared', 'system');
    }

    runCommand(id) {
        switch (id) {
            case 'new-session':
                if (this.ui.elements.chatMessages.querySelectorAll('.message').length > 1) {
                    this.ui.openSessionDialog();
                } else {
                    this.newSession();
                }
                break;
            case 'focus-input':   this.ui.focusInput(); break;
            case 'stop-generation': this.stopGeneration(); break;
            case 'copy-last':
                if (this._lastResponseText) navigator.clipboard?.writeText(this._lastResponseText);
                break;
            case 'go-vidya': window.location.href = '../index.html'; break;
            case 'go-space': window.location.href = '../space.html'; break;
        }
    }

    // ─── Voice initialisation ─────────────────────────────────

    _initVoice() {
        const micBtn       = document.getElementById('micBtn');
        const loopToggle   = document.getElementById('voiceLoopToggle');
        const voiceStatus  = document.getElementById('voiceStatus');

        /* Spec §18: voice stays visual-only this version — not wired to the
           intelligence backend. Honest state, no pretend capability. */
        if (micBtn) {
            micBtn.disabled = true;
            micBtn.title = 'Voice — coming soon';
            micBtn.classList.add('voice-unsupported');
        }
        return;

        // Legacy voice path (unreachable — preserved for future re-enable)

        // Remove the old inline onclick so we control it here
        if (micBtn) micBtn.removeAttribute('onclick');

        if (!GiniVoiceManager.isSupported()) {
            console.warn('[Voice] SpeechRecognition not supported — mic disabled.');
            if (micBtn) {
                micBtn.disabled = true;
                micBtn.title    = 'Voice not supported. Use Chrome or Edge.';
                micBtn.classList.add('voice-unsupported');
            }
            return;
        }

        // Create voice manager with all callbacks wired
        this.voiceManager = new GiniVoiceManager({

            // Final transcript → auto-submit
            onTranscript: (text) => {
                this._handleVoiceTranscript(text);
            },

            // Interim (live) → show in input field
            onInterim: (text) => {
                const input = this.ui.elements.messageInput;
                input.value = text;
                input.classList.add('voice-interim');
            },

            // State transitions → update mic button + status label
            onStateChange: (state) => {
                this._updateMicUI(state);
            },

            // TTS started → update state manager
            onSpeakStart: () => {
                this.stateManager.transition('speaking');
                if (voiceStatus) voiceStatus.textContent = '🔊 Speaking...';
            },

            // TTS finished → return to idle
            onSpeakEnd: () => {
                this.stateManager.transition('idle');
                if (voiceStatus) voiceStatus.textContent = '';
            },

            // Errors → show in UI, never crash
            onError: (message) => {
                console.warn('[Voice Error]', message);
                this.stateManager.transition('error', { error: message });
                this.ui.showError(message);
                // Auto-clear after 5 s
                setTimeout(() => {
                    if (this.stateManager.state === 'error') {
                        this.stateManager.transition('idle');
                        this.ui.hideError();
                    }
                }, 5000);
            },
        });

        // Mic button: tap to toggle listen / stop
        if (micBtn) {
            micBtn.addEventListener('click', () => this._handleMicClick());
            this._updateMicUI('idle');
        }

        // Voice loop toggle
        if (loopToggle) {
            loopToggle.addEventListener('click', () => {
                const enabled = !this.voiceManager.voiceLoopEnabled;
                this.voiceManager.setVoiceLoop(enabled);
                loopToggle.classList.toggle('active', enabled);
                loopToggle.title = enabled
                    ? 'Voice loop ON — Gini will keep listening after responding'
                    : 'Voice loop OFF';
            });
        }
    }

    // ─── Mic button click handler ─────────────────────────────

    _handleMicClick() {
        if (!this.voiceManager) return;

        const state = this.voiceManager.state;

        if (state === 'listening') {
            // Second tap → cancel
            this.voiceManager.stopListening();
        } else if (state === 'speaking') {
            // Tap while speaking → interrupt and listen
            this.voiceManager.stopSpeaking();
            setTimeout(() => this.voiceManager.startListening(), 150);
        } else if (state === 'idle' || state === 'error') {
            // Normal tap → start
            this.ui.elements.messageInput.classList.remove('voice-interim');
            this.ui.elements.messageInput.value = '';
            this.voiceManager.startListening();
        }
        // 'processing' state → ignore taps (wait for auto-submit)
    }

    // ─── Update mic button based on voice state ────────────────

    _updateMicUI(state) {
        const micBtn      = document.getElementById('micBtn');
        const voiceStatus = document.getElementById('voiceStatus');
        if (!micBtn) return;

        // Remove all state classes then add current
        micBtn.classList.remove('voice-idle', 'voice-listening', 'voice-processing', 'voice-speaking', 'voice-error');
        micBtn.classList.add(`voice-${state}`);

        const labels = {
            idle:       { icon: '🎤', tip: 'Start voice input' },
            listening:  { icon: '🔴', tip: 'Listening… tap to cancel' },
            processing: { icon: '⏳', tip: 'Processing speech…' },
            speaking:   { icon: '🔊', tip: 'Speaking… tap to interrupt' },
            error:      { icon: '⚠️', tip: 'Voice error — tap to retry' },
        };

        const label = labels[state] || labels.idle;
        micBtn.textContent = label.icon;
        micBtn.title       = label.tip;

        const statusTexts = {
            listening:  '🎤 Listening…',
            processing: '⏳ Processing…',
            speaking:   '🔊 Speaking…',
            error:      '⚠️ Voice error',
            idle:       '',
        };
        if (voiceStatus) voiceStatus.textContent = statusTexts[state] ?? '';
    }

    // ─── Voice transcript → auto-submit ───────────────────────

    async _handleVoiceTranscript(transcript) {
        // Clear interim styling
        const input = this.ui.elements.messageInput;
        input.classList.remove('voice-interim');
        input.value = transcript;

        // Auto-submit — same as pressing Send
        await this.handleSendMessage(true);
    }

    // ─── Core message handler ─────────────────────────────────

    /**
     * Send a message to the backend and display the response.
     * @param {boolean} fromVoice — if true, auto-speaks the response
     */
    async handleSendMessage(fromVoice = false) {
        const message = this.ui.getInputAndClear();
        if (!message || !message.trim()) return;
        await this._sendMessageCore(message, fromVoice);
    }

    async _sendMessageCore(message, fromVoice = false) {
        try {
            // Show user bubble
            this.ui.addMessage(message, 'user');

            // State: listening → thinking
            await this.stateManager.processMessage(message);

            // Loading indicator
            this.ui.showLoadingIndicator();

            // GINI contract call (streams when the backend supports it)
            this._chatAbort = new AbortController();
            this._history = this._history || [];
            this._history.push({ role: 'user', content: message });
            let bubble = null;

            const result = await this.api.chat(this._history.slice(-12), {
                signal: this._chatAbort.signal,
                onToken: (piece, full) => {
                    if (!bubble) {
                        this.ui.removeLoadingIndicator();
                        bubble = this.ui.addMessage('', 'assistant', { live: true });
                    }
                    bubble.querySelector('p').textContent = full;
                    this.ui.smoothScrollChat();
                },
            });

            this.ui.removeLoadingIndicator();
            const reply = result.response || '';
            if (bubble) { bubble.querySelector('p').textContent = reply; }
            else { this.ui.addMessage(reply, 'assistant'); }
            this._history.push({ role: 'assistant', content: reply });

            this._lastResponseText = reply;
            this._lastUserMessage = message;

            // ── Voice: auto-speak response ──────────────────
            if (fromVoice && this.voiceManager) {
                // Skip the simulated speaking delay in stateManager — voice manager owns that state
                this.stateManager.transition('idle');
                this.voiceManager.speak(reply);
            } else {
                // Text-only flow: brief simulated speaking state then idle
                await this.stateManager.messageProcessed({ response: reply });
            }

        } catch (error) {
            this.ui.removeLoadingIndicator();

            if (error?.name === 'AbortError') {
                // Stopped by the user (ESC / stop command)
                this.ui.addMessage('Generation stopped.', 'system');
                this.stateManager.transition('idle');
                return;
            }

            console.error('Error sending message:', error);
            this.stateManager.handleError(error);
            this.ui.addMessage('Something went wrong. You can try again.', 'system');

            // Voice: recover to idle on error
            if (fromVoice && this.voiceManager) {
                setTimeout(() => {
                    if (this.stateManager.state === 'error') {
                        this.stateManager.transition('idle');
                    }
                }, 3000);
            }
        }
    }

    // ─── Action execution (unchanged) ─────────────────────────

    async executeAction(intent, payload = {}) {
        try {
            this.stateManager.transition('executing');
            const result = await this.api.executeAction(intent, payload);
            this.ui.addMessage(`Action executed: ${JSON.stringify(result)}`, 'system');
            this.stateManager.transition('idle');
            return result;
        } catch (error) {
            this.stateManager.handleError(error);
            this.ui.addMessage(`⚠️ Action failed: ${error.message}`, 'system');
        }
    }

    // ─── Health check (persistent banner + auto-retry) ─────────

    async _checkBackendHealth() {
        try {
            const health = await this.api.getHealth();
            if (health && health.status) {
                this.ui.updateAssistantStatus(health.status === 'healthy');
                console.log('✅ Backend healthy');
            }
            // Backend answered — clear the retry loop, restore the conversation
            if (this._healthRetryTimer) {
                clearInterval(this._healthRetryTimer);
                this._healthRetryTimer = null;
            }
            this.ui.hideError();
            this.ui.hideOfflinePanel();
            this.ui.setStatusText('READY');
        } catch (error) {
            console.error('❌ Backend health check failed:', error);
            this.ui.updateAssistantStatus(false);
            this.ui.setStatusText('OFFLINE');
            // Honest offline panel — no fake answers, no login, just RETRY
            this.ui.showOfflinePanel();
            this.ui.hideError();
            if (!this._healthRetryTimer) {
                this._healthRetryTimer = setInterval(() => this._checkBackendHealth(), 15000);
            }
        }
    }

    // ─── Memory Vault (was a dead reference before) ─────────────

    async loadMemoryVault() {
        const grid = this.ui.elements.memoryGrid;
        if (!grid || this._loadingMemory) return;
        this._loadingMemory = true;
        grid.innerHTML = '<div class="empty-state">Loading memory…</div>';
        try {
            const memories = await this.api.getMemories(this.stateManager.userId);
            this.ui.renderMemoryGrid(memories);
        } catch (error) {
            console.warn('[Memory] Load failed:', error);
            grid.innerHTML = '<div class="empty-state">Memory vault is offline — it will fill in once the backend plugs in.</div>';
        } finally {
            this._loadingMemory = false;
        }
    }

    // ─── Speech Labs config (sliders now reach the TTS engine) ──

    updateSpeechConfig() {
        const rateRange  = this.ui.elements.ttsRateRange;
        const pitchRange = this.ui.elements.ttsPitchRange;
        const rate  = rateRange  ? parseFloat(rateRange.value)  : this.speechConfig.rate;
        const pitch = pitchRange ? parseFloat(pitchRange.value) : this.speechConfig.pitch;
        this.speechConfig = { rate, pitch };
        if (this.voiceManager && typeof this.voiceManager.setConfig === 'function') {
            this.voiceManager.setConfig({ rate, pitch });
        }
    }

    // ─── Clear conversation ────────────────────────────────────

    clearChat() {
        if (this.stateManager.state !== 'idle') return;
        this.ui.clearChat();
        this.ui.writeConsoleLog('Chat cleared', 'system');
    }
}

// ── Boot ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    /* prefill from VIDYA × SPACE ("Ask Gini about Mars…" etc.) */
    try {
        const pre = sessionStorage.getItem('vidya-gini-prompt');
        sessionStorage.removeItem('vidya-gini-prompt');
        if (pre) {
            setTimeout(() => {
                const input = document.getElementById('message-input');
                if (input) { input.value = pre; input.focus({ preventScroll: true }); }
            }, 600);
        }
    } catch (e) { /* sessionStorage unavailable — ignore */ }
    window.app = new GiniAssistantApp();
});
