/**
 * GINI-AI UI Manager — Ecosystem Portal Upgraded
 * Handles workspace tabs, Gini Core states, cursor 3D hover tracking,
 * floating bubbles, SQLite memories rendering, and settings sync.
 */

class AssistantUIManager {
    constructor() {
        this.elements = {
            // General indicators
            statusDot: document.getElementById('status-dot'),
            statusText: document.getElementById('status-text'),
            currentState: document.getElementById('current-state'),
            lastEmotion: document.getElementById('last-emotion'),
            errorDisplay: document.getElementById('error-display'),
            assistantStatus: document.getElementById('assistant-status'),
            sessionId: document.getElementById('session-id'),
            userId: document.getElementById('user-id'),

            // Chat Interface elements
            messageInput: document.getElementById('message-input'),
            sendButton: document.getElementById('send-button'),
            chatMessages: document.getElementById('chat-messages'),
            inputHint: document.getElementById('input-hint'),
            clearChatBtn: document.getElementById('clearChatBtn'),

            // Gini Core
            giniCoreContainer: document.getElementById('giniCoreContainer'),
            giniCore: document.getElementById('giniCore'),
            heroCard: document.getElementById('heroCard'),

            // Tabs / Grid
            memoryGrid: document.getElementById('memoryGrid'),
            refreshMemoryBtn: document.getElementById('refreshMemoryBtn'),
            consoleLog: document.getElementById('consoleLog'),
            
            // Speech labs controls
            ttsVoiceSelect: document.getElementById('ttsVoiceSelect'),
            ttsRateRange: document.getElementById('ttsRateRange'),
            ttsPitchRange: document.getElementById('ttsPitchRange'),
            rateVal: document.getElementById('rateVal'),
            pitchVal: document.getElementById('pitchVal'),
            labsVoiceLoopToggle: document.getElementById('labsVoiceLoopToggle'),
        };

        this.emotionEmojis = {
            positive: '😊',
            negative: '😞',
            neutral: '😐',
        };

        // Initialize UI components
        this.initTabs();
        this.initGiniCore();
        this.initSpeechSliders();
        this.initAutogrow();
        this.initQuickPrompts();
        this.initOverlays();
    }

    // ── GINI v2: quick prompts (disappear once conversation starts) ──
    initQuickPrompts() {
        const bar = document.getElementById('quickPrompts');
        if (!bar) return;
        bar.querySelectorAll('button[data-prompt]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const input = this.elements.messageInput;
                if (input) {
                    input.value = btn.dataset.prompt;
                    window.app?.handleSendMessage();
                }
            });
        });
    }

    hideQuickPrompts() {
        document.getElementById('quickPrompts')?.remove();
    }

    // ── GINI v2: textarea auto-grow ──────────────────────────
    initAutogrow() {
        const input = this.elements.messageInput;
        if (!input || input.tagName !== 'TEXTAREA') return;
        const grow = () => {
            input.style.height = 'auto';
            input.style.height = Math.min(input.scrollHeight, 180) + 'px';
        };
        input.addEventListener('input', grow);
        grow();
    }

    // ── GINI v2: command palette + new session dialog ────────
    initOverlays() {
        /* command palette */
        const palette = document.createElement('div');
        palette.className = 'cmd-palette-overlay';
        palette.id = 'cmdPalette';
        palette.innerHTML = `
            <div class="cmd-palette" role="dialog" aria-modal="true" aria-label="Command palette">
                <input type="text" id="cmdInput" placeholder="Type a command…" autocomplete="off" />
                <ul id="cmdList"></ul>
            </div>`;
        document.body.appendChild(palette);

        /* new session confirm */
        const dialog = document.createElement('div');
        dialog.className = 'cmd-palette-overlay';
        dialog.id = 'sessionDialog';
        dialog.innerHTML = `
            <div class="cmd-palette session-dialog" role="dialog" aria-modal="true" aria-label="New session">
                <p class="sd-title">Start a new session?</p>
                <p class="sd-text">This will clear the current conversation.</p>
                <div class="sd-actions">
                    <button data-sd="cancel">CANCEL</button>
                    <button data-sd="confirm" class="sd-confirm">NEW SESSION</button>
                </div>
            </div>`;
        document.body.appendChild(dialog);

        this.palette = palette;
        this.sessionDialog = dialog;

        dialog.querySelectorAll('button[data-sd]').forEach((btn) =>
            btn.addEventListener('click', () => {
                this.closeSessionDialog();
                if (btn.dataset.sd === 'confirm') window.app?.newSession();
            })
        );
        palette.addEventListener('click', (e) => {
            if (e.target === palette) this.closePalette();
        });

        /* keyboard: Ctrl/Cmd+K palette, Esc closes overlays */
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                this.togglePalette();
            }
            if (e.key === 'Escape') {
                if (palette.classList.contains('open')) this.closePalette();
                if (dialog.classList.contains('open')) this.closeSessionDialog();
            }
        });
    }

    COMMANDS = [
        { id: 'new-session', label: 'New session' },
        { id: 'focus-input', label: 'Focus input' },
        { id: 'stop-generation', label: 'Stop generation' },
        { id: 'copy-last', label: 'Copy last response' },
        { id: 'go-vidya', label: 'Go to Vidya' },
        { id: 'go-space', label: 'Go to Vidya × Space' },
    ];

    togglePalette(force) {
        const p = this.palette;
        if (!p) return;
        const willOpen = force !== undefined ? force : !p.classList.contains('open');
        if (willOpen) {
            const list = p.querySelector('#cmdList');
            list.innerHTML = this.COMMANDS.map((c) => `<li tabindex="0" data-cmd="${c.id}">${c.label}</li>`).join('');
            list.querySelectorAll('li').forEach((li) => {
                li.addEventListener('click', () => { this.closePalette(); window.app?.runCommand(li.dataset.cmd); });
            });
            p.classList.add('open');
            p.querySelector('#cmdInput')?.focus();
        } else {
            p.classList.remove('open');
        }
    }

    closePalette() { this.palette?.classList.remove('open'); }

    openSessionDialog() { this.sessionDialog?.classList.add('open'); }
    closeSessionDialog() { this.sessionDialog?.classList.remove('open'); }

    // ─── Tab Switching with Master Theme Logic ──────────
    initTabs() {
        const sidebarItems    = document.querySelectorAll('.sidebar-item');
        const bottomNavItems  = document.querySelectorAll('#bottomNav .nav-item');
        const panels          = document.querySelectorAll('.tab-panel');
        const legacyNav       = document.querySelector('.legacy-nav-items');
        const masterNav       = document.querySelector('.chat-master-nav-items');

        const switchTab = (tabId) => {
            if (!tabId) return;
            console.log(`[UI] Switching workspace tab: ${tabId}`);

            // Deactivate all nav buttons
            sidebarItems.forEach(el => {
                if (el.dataset.tab === tabId) el.classList.add('active');
                else el.classList.remove('active');
            });
            bottomNavItems.forEach(el => {
                if (el.dataset.tab === tabId) el.classList.add('active');
                else el.classList.remove('active');
            });

            // Toggle panels
            panels.forEach(p => {
                p.classList.toggle('active', p.id === `panel-${tabId}`);
            });

            // Chat Master Theme: activate when chat tab selected
            if (tabId === 'chat') {
                document.body.classList.add('chat-master-theme');
                if (legacyNav) legacyNav.style.display = 'none';
                if (masterNav) masterNav.style.display  = 'block';
                // Mirror the active state in the master nav buttons
                masterNav?.querySelectorAll('.sidebar-item').forEach(btn => {
                    btn.classList.toggle('active', btn.dataset.tab === 'chat');
                });
            } else {
                document.body.classList.remove('chat-master-theme');
                if (legacyNav) legacyNav.style.display = 'block';
                if (masterNav) masterNav.style.display  = 'none';
            }

            // Load memory vault when selected
            if (tabId === 'memory') window.app?.loadMemoryVault();
        };

        // Bind legacy sidebar tabs
        sidebarItems.forEach(item => {
            if (item.id === 'clearChatBtn') {
                // Clear button: confirm, then hand off to the app
                item.addEventListener('click', () => {
                    if (confirm('Clear this conversation?')) window.app?.clearChat();
                });
                return;
            }
            item.addEventListener('click', () => switchTab(item.dataset.tab));
        });

        // Bind mobile bottom nav
        bottomNavItems.forEach(item => {
            item.addEventListener('click', () => switchTab(item.dataset.tab));
        });

        // Portal home action buttons
        document.getElementById('heroOpenChatBtn')?.addEventListener('click', () => switchTab('chat'));
        document.getElementById('cardLaunchBtn')?.addEventListener('click',    () => switchTab('chat'));
        document.getElementById('heroExploreMemoryBtn')?.addEventListener('click', () => switchTab('memory'));

        this.switchTab = switchTab;
    }

    // ─── Gini Core Orb & Chat Parallax ──────────────────────
    initGiniCore() {
        // Set initial message time
        const initTimeEl = document.getElementById('initialMsgTime');
        if (initTimeEl) {
            initTimeEl.textContent = new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
        }

        // Master Design Orb Parallax — subtle mouse-tracking
        const chatPanel = document.getElementById('panel-chat');
        const orbBg     = document.getElementById('orbBackground');

        if (chatPanel && orbBg) {
            let targetX = 0, targetY = 0, currentX = 0, currentY = 0;
            let rafId = null;

            const tick = () => {
                currentX += (targetX - currentX) * 0.04;
                currentY += (targetY - currentY) * 0.04;
                orbBg.style.transform =
                    `translate(calc(-50% + ${currentX.toFixed(2)}px), calc(-50% + ${currentY.toFixed(2)}px))`;
                rafId = requestAnimationFrame(tick);
            };
            rafId = requestAnimationFrame(tick);

            chatPanel.addEventListener('mousemove', (e) => {
                const r = chatPanel.getBoundingClientRect();
                targetX = ((e.clientX - r.left) / r.width  - 0.5) * 22;
                targetY = ((e.clientY - r.top)  / r.height - 0.5) * 22;
            });
            chatPanel.addEventListener('mouseleave', () => { targetX = 0; targetY = 0; });
        }

        // Legacy Hero Card 3D tilt (existing functionality — unchanged)
        const container = this.elements.giniCoreContainer;
        const card      = this.elements.heroCard;
        if (!container || !card) return;

        let tX = 0, tY = 0, cX = 0, cY = 0;
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            tX = ((e.clientX - rect.left) / rect.width  - 0.5) * 2;
            tY = ((e.clientY - rect.top)  / rect.height - 0.5) * 2;
            container.classList.add('interactive-move');
        });
        card.addEventListener('mouseleave', () => {
            tX = 0; tY = 0;
            container.classList.remove('interactive-move');
        });
        const heroTick = () => {
            cX += (tX - cX) * 0.08;
            cY += (tY - cY) * 0.08;
            container.style.setProperty('--mx', cX);
            container.style.setProperty('--my', cY);
            card.style.transform = `perspective(1000px) rotateY(${cX * 6}deg) rotateX(${cY * -6}deg)`;
            requestAnimationFrame(heroTick);
        };
        heroTick();
    }




    // ─── Speech Slider Displays ────────────────────────────────
    initSpeechSliders() {
        const rateRange = this.elements.ttsRateRange;
        const pitchRange = this.elements.ttsPitchRange;

        if (rateRange) {
            rateRange.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value).toFixed(2);
                if (this.elements.rateVal) this.elements.rateVal.textContent = val;
                window.app?.updateSpeechConfig();
            });
        }

        if (pitchRange) {
            pitchRange.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value).toFixed(2);
                if (this.elements.pitchVal) this.elements.pitchVal.textContent = val;
                window.app?.updateSpeechConfig();
            });
        }
    }

    // ─── SQLite Memory Vault Visual Rendering ──────────────────
    renderMemoryGrid(memories) {
        const grid = this.elements.memoryGrid;
        if (!grid) return;

        grid.innerHTML = '';

        if (!memories || memories.length === 0) {
            grid.innerHTML = `<div class="empty-state">No facts stored in the memory database yet. Say "Remember that I prefer tea" to record one.</div>`;
            return;
        }

        memories.forEach(mem => {
            const card = document.createElement('div');
            const catClass = mem.category ? `category-${mem.category.toLowerCase()}` : '';
            card.className = `memory-card ${catClass}`;

            const addedDate = mem.added_at ? new Date(mem.added_at).toLocaleString() : 'Recent';

            card.innerHTML = `
                <div class="memory-card-header">
                    <span class="memory-category">${mem.category || 'Fact'}</span>
                    <span class="memory-time">${addedDate}</span>
                </div>
                <div class="memory-text">"${mem.value}"</div>
                <div class="memory-topic">Topic: ${mem.topic}</div>
            `;
            grid.appendChild(card);
        });
    }

    // ─── Action Console Live Feed Log ──────────────────────────
    writeConsoleLog(message, status = 'system') {
        const logFeed = this.elements.consoleLog;
        if (!logFeed) return;

        const time = new Date().toLocaleTimeString();
        const entry = document.createElement('span');
        entry.className = `log-entry ${status}`;
        entry.innerHTML = `[${time}] ${message}`;

        logFeed.appendChild(entry);
        logFeed.scrollTop = logFeed.scrollHeight;
    }

    // ─── Standard Assistant UI Callbacks ────────────────────────
    updateState(stateInfo) {
        const { state, config, emotion, error } = stateInfo;

        // Update indicators
        if (this.elements.statusDot) {
            this.elements.statusDot.className = `status-dot ${config.color}`;
        }
        if (this.elements.statusText) {
            this.elements.statusText.textContent = config.label;
        }
        if (this.elements.currentState) {
            this.elements.currentState.textContent = state;
        }

        // Update Gini Core CSS classes
        if (this.elements.giniCoreContainer) {
            this.elements.giniCoreContainer.className = 'gini-core-container';
            this.elements.giniCoreContainer.classList.add(`state-${state}`);
        }

        // Update emotion emojis
        if (emotion && this.elements.lastEmotion) {
            const emoji = this.emotionEmojis[emotion] || '?';
            this.elements.lastEmotion.textContent = `${emoji} ${emotion}`;
        }

        // Input lockouts based on core state configs
        if (this.elements.messageInput) {
            this.elements.messageInput.disabled = !config.inputEnabled;
        }
        if (this.elements.sendButton) {
            this.elements.sendButton.disabled = !config.canSendMessage;
        }
        if (this.elements.inputHint) {
            this.elements.inputHint.textContent = config.hint;
        }

        // Handle error displays
        if (error) {
            this.showError(error);
        } else {
            this.hideError();
        }
    }

    addMessage(content, role = 'user') {
        if (!this.elements.chatMessages) return;

        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${role}`;

        const p = document.createElement('p');
        // Sanitize content and render line breaks
        p.textContent = content;
        messageDiv.appendChild(p);

        // Timestamp
        const timeEl = document.createElement('span');
        timeEl.className = 'message-time';
        timeEl.textContent = new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
        messageDiv.appendChild(timeEl);

        // Action bar for assistant messages — COPY + REGENERATE (monochrome set)
        if (role === 'assistant') {
            const actions = document.createElement('div');
            actions.className = 'message-actions';
            actions.innerHTML = [
                `<button title="Copy" aria-label="Copy message">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                    </svg>
                </button>`,
                `<button title="Regenerate" aria-label="Regenerate response">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="23 4 23 10 17 10"/>
                        <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
                    </svg>
                </button>`,
            ].join('');

            const [copyBtn, regenBtn] = actions.querySelectorAll('button');
            copyBtn.addEventListener('click', () => {
                navigator.clipboard?.writeText(content).then(() => {
                    copyBtn.classList.add('active');
                    setTimeout(() => copyBtn.classList.remove('active'), 1500);
                });
            });
            regenBtn.addEventListener('click', () => {
                window.app?.regenerate();
            });

            messageDiv.appendChild(actions);
        }

        this.elements.chatMessages.appendChild(messageDiv);
        messageDiv.classList.add('entering');
        setTimeout(() => messageDiv.classList.remove('entering'), 450);
        if (role === 'user') this.hideQuickPrompts();
        this.smoothScrollChat();
    }

    smoothScrollChat() {
        const chat = this.elements.chatMessages;
        if (!chat) return;
        if (typeof chat.scrollTo === 'function') {
            chat.scrollTo({ top: chat.scrollHeight, behavior: 'smooth' });
        } else {
            chat.scrollTop = chat.scrollHeight;
        }
    }

    updateSessionInfo(userId, sessionId) {
        if (this.elements.userId) this.elements.userId.textContent = userId || 'default';
        if (this.elements.sessionId) this.elements.sessionId.textContent = sessionId || '—';
    }

    updateAssistantStatus(isRunning) {
        if (!this.elements.assistantStatus) return;
        this.elements.assistantStatus.textContent = isRunning ? '✅ Online' : '❌ Offline';
        this.elements.assistantStatus.className = isRunning ? 'online' : 'offline';
    }

    showError(errorMessage) {
        if (!this.elements.errorDisplay) return;
        this.elements.errorDisplay.textContent = `⚠️ Error: ${errorMessage}`;
        this.elements.errorDisplay.style.display = 'block';
    }

    hideError() {
        if (!this.elements.errorDisplay) return;
        this.elements.errorDisplay.style.display = 'none';
        this.elements.errorDisplay.textContent = '';
    }

    clearChat() {
        if (this.elements.chatMessages) {
            this.elements.chatMessages.innerHTML = `
                <div class="chat-date-divider"><span>Today</span></div>
                <div class="message assistant">
                    <p>Hi! I'm Gini.</p>
                    <p>How can I help you today?</p>
                    <span class="message-time">${new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</span>
                </div>
            `;
            /* restore the v2 empty state */
            const display = this.elements.chatMessages.parentElement;
            if (display && !document.getElementById('quickPrompts')) {
                const wrap = document.createElement('div');
                wrap.className = 'quick-prompts';
                wrap.id = 'quickPrompts';
                wrap.innerHTML = `
                    <button data-prompt="Explain something">Explain something</button>
                    <button data-prompt="Research something">Research something</button>
                    <button data-prompt="Build something">Build something</button>
                                <button data-prompt="Solve something">Solve something</button>
                                <button data-prompt="Explore an idea">Explore an idea</button>`;
                display.appendChild(wrap);
                wrap.querySelectorAll('button[data-prompt]').forEach((btn) =>
                    btn.addEventListener('click', () => {
                        const input = this.elements.messageInput;
                        if (input) {
                            input.value = btn.dataset.prompt;
                            window.app?.handleSendMessage();
                        }
                    })
                );
            }
        }
    }

    getInputAndClear() {
        if (!this.elements.messageInput) return '';
        const value = this.elements.messageInput.value.trim();
        this.elements.messageInput.value = '';
        return value;
    }

    focusInput() {
        this.elements.messageInput?.focus();
    }

    showLoadingIndicator() {
        if (!this.elements.chatMessages) return;
        const loadingDiv = document.createElement('div');
        loadingDiv.className = 'cloud-loader';
        loadingDiv.id = 'loading-indicator';
        loadingDiv.innerHTML =
            '<div class="cloud-stage">' +
            '<div class="cl-p cl-red"><i></i></div>' +
            '<div class="cl-p cl-blue"><i></i></div>' +
            '<div class="cl-p cl-yellow"><i></i></div>' +
            '<div class="cl-p cl-green"><i></i></div>' +
            '<span class="cl-label">GINI IS THINKING</span>' +
            '</div>';
        this.elements.chatMessages.appendChild(loadingDiv);
        this.smoothScrollChat();
    }

    removeLoadingIndicator() {
        const loading = document.getElementById('loading-indicator');
        if (loading) loading.remove();
    }

    // ── GINI v2: direct-talk status + offline panel ────────────

    setStatusText(text) {
        const el = this.elements.statusText;
        if (el) el.textContent = 'GINI · ' + text;
    }

    showOfflinePanel() {
        const display = this.elements.chatMessages?.parentElement;
        if (!display || document.getElementById('offlinePanel')) return;
        this.elements.chatMessages.style.visibility = 'hidden';
        const qp = document.getElementById('quickPrompts');
        if (qp) qp.style.display = 'none';
        const panel = document.createElement('div');
        panel.className = 'offline-panel';
        panel.id = 'offlinePanel';
        const title = document.createElement('p');
        title.className = 'op-title';
        title.textContent = "GINI IS CURRENTLY UNAVAILABLE";
        const head = document.createElement('p');
        head.className = 'op-head';
        head.textContent = 'GINI could not connect to its intelligence service.';
        const text = document.createElement('p');
        text.className = 'op-text';
        text.textContent = 'Start the local intelligence service, or wait — GINI retries automatically every 15 seconds.';
        const retry = document.createElement('button');
        retry.className = 'op-retry';
        retry.textContent = "TRY AGAIN";
        retry.addEventListener('click', () => window.app?._checkBackendHealth());
        panel.appendChild(title);
        panel.appendChild(head);
        panel.appendChild(text);
        panel.appendChild(retry);
        display.appendChild(panel);
    }

    hideOfflinePanel() {
        document.getElementById('offlinePanel')?.remove();
        if (this.elements.chatMessages) this.elements.chatMessages.style.visibility = '';
        const qp = document.getElementById('quickPrompts');
        if (qp) qp.style.removeProperty('display');
    }
}

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AssistantUIManager;
}
