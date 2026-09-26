/**
 * GINI-AI API Client
 * Handles all communication with the backend
 */

class GiniAPIClient {
    constructor(baseURL = null) {
        if (!baseURL) {
            // Environment-driven configuration
            if (typeof window !== 'undefined') {
                const hostname = window.location.hostname;
                if (hostname === 'localhost' || hostname === '127.0.0.1') {
                    /* local development — your local intelligence backend */
                    this.baseURL = 'http://localhost:8000';
                } else {
                    /* production — same-origin serverless API layer.
                       The key lives server-side only; this file never holds it. */
                    this.baseURL = '';
                }
            } else {
                this.baseURL = '';
            }
        } else {
            this.baseURL = baseURL;
        }

        this.headers = {
            'Content-Type': 'application/json',
        };
        // 130s timeout — required for large free-tier models (e.g. Nemotron 550B)
        // which can have 60-120s queue + inference time on OpenRouter free tier
        this.timeoutMs = 130000;
        this.pendingQueue = [];
        this._currentController = null;
    }

    /**
     * Abort the in-flight request (STOP generation).
     */
    stopGeneration() {
        if (this._currentController) {
            this._currentController.abort();
            this._currentController = null;
            return true;
        }
        return false;
    }

    async _fetchWithTimeout(url, options = {}) {
        const controller = new AbortController();
        this._currentController = controller;
        const timeout = setTimeout(() => controller.abort(), this.timeoutMs);
        try {
            return await fetch(url, { ...options, signal: controller.signal });
        } finally {
            clearTimeout(timeout);
            if (this._currentController === controller) this._currentController = null;
        }
    }

    _backendDisconnectRecovery(error, request = null) {
        if (request) this.pendingQueue.push(request);
        return {
            status: 'degraded',
            failure_mode: 'backend_disconnect',
            fallback_mode: 'queue_request',
            message: 'Backend is unavailable. I queued the request and will retry when it reconnects.',
            can_retry: true,
            queued_requests: this.pendingQueue.length,
            error: error?.message || String(error),
        };
    }

    /**
     * Fetch system status
     */
    async getStatus() {
        try {
            const response = await this._fetchWithTimeout(`${this.baseURL}/status`, {
                method: 'GET',
                headers: this.headers,
            });
            if (!response.ok) throw new Error(`Status ${response.status}`);
            return await response.json();
        } catch (error) {
            console.error('Failed to get status:', error);
            return this._backendDisconnectRecovery(error);
        }
    }

    /**
     * Health check
     */
    async getHealth() {
        try {
            const response = await this._fetchWithTimeout(`${this.baseURL}/health`, {
                method: 'GET',
                headers: this.headers,
            });
            if (!response.ok) throw new Error(`Status ${response.status}`);
            return await response.json();
        } catch (error) {
            console.error('Failed to get health:', error);
            return this._backendDisconnectRecovery(error);
        }
    }

    /**
     * Send message to assistant
     */
    /**
     * GINI contract (spec §13): POST /api/gini/chat { messages:[{role,content}] }
     * Backend validates, builds GINI system instructions, calls Groq, and
     * streams or returns a clean response. The frontend never sees Groq details.
     * Falls back to the legacy /chat endpoint if the backend isn't migrated yet.
     */
    async chat(messages, { onToken = null, signal = null } = {}) {
        try {
            const response = await fetch(`${this.baseURL}/api/gini/chat`, {
                method: 'POST',
                headers: this.headers,
                body: JSON.stringify({ messages }),
                signal,
            });

            if (response.status === 404 || response.status === 405) {
                /* Backend not migrated to the GINI contract yet — legacy path */
                const last = [...messages].reverse().find(m => m.role === 'user');
                const legacy = await this.sendMessage(last ? last.content : '', 'default', null);
                return { response: legacy.response, mode: 'legacy' };
            }

            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            const ctype = response.headers.get('content-type') || '';
            if (ctype.includes('text/event-stream') && response.body && onToken) {
                /* real streaming — render progressively, never fake it */
                const reader = response.body.getReader();
                const decoder = new TextDecoder();
                let full = '';
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    const chunk = decoder.decode(value, { stream: true });
                    for (const line of chunk.split('\n')) {
                        const t = line.startsWith('data:') ? line.slice(5).trim() : line.trim();
                        if (!t || t === '[DONE]') continue;
                        try {
                            const j = JSON.parse(t);
                            const piece = j.choices?.[0]?.delta?.content ?? j.content ?? j.token ?? '';
                            if (piece) { full += piece; onToken(piece, full); }
                        } catch (e) { full += t; onToken(t, full); }
                    }
                }
                return { response: full, mode: 'stream' };
            }

            const data = await response.json();
            return {
                response: data.response ?? data.content ?? data.choices?.[0]?.message?.content ?? '',
                mode: 'json',
            };
        } catch (error) {
            if (error?.name === 'AbortError') throw error;
            console.error('GINI chat failed:', error);
            throw error;
        }
    }

    async sendMessage(message, userId = 'default', sessionId = null) {
        try {
            const payload = {
                message,
                user_id: userId,
                session_id: sessionId,
            };

            const response = await this._fetchWithTimeout(`${this.baseURL}/chat`, {
                method: 'POST',
                headers: this.headers,
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.detail || `HTTP ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('Failed to send message:', error);
            return {
                response: 'Backend is unavailable. Your message has been queued for retry.',
                emotion: 'neutral',
                user_id: userId,
                session_id: sessionId,
                recovery: this._backendDisconnectRecovery(error, {
                    endpoint: '/chat',
                    payload: { message, user_id: userId, session_id: sessionId },
                }),
            };
        }
    }

    /**
     * Execute an action
     */
    async executeAction(intent, payload = {}) {
        try {
            const response = await this._fetchWithTimeout(`${this.baseURL}/action`, {
                method: 'POST',
                headers: this.headers,
                body: JSON.stringify({
                    intent,
                    payload,
                }),
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('Failed to execute action:', error);
            return this._backendDisconnectRecovery(error, {
                endpoint: '/action',
                payload: { intent, payload },
            });
        }
    }

    /**
     * Fetch all memories from SQLite database
     */
    async getMemories(userId = 'default') {
        try {
            const response = await this._fetchWithTimeout(`${this.baseURL}/memory?user_id=${userId}`, {
                method: 'GET',
                headers: this.headers,
            });

            if (!response.ok) throw new Error(`Status ${response.status}`);
            return await response.json();
        } catch (error) {
            console.error('Failed to get memories:', error);
            return [];
        }
    }

    /**
     * Get plugin list
     */
    async getPlugins() {
        try {
            const response = await this._fetchWithTimeout(`${this.baseURL}/plugins`, {
                method: 'GET',
                headers: this.headers,
            });

            if (!response.ok) throw new Error(`Status ${response.status}`);
            return await response.json();
        } catch (error) {
            console.error('Failed to get plugins:', error);
            return { plugins: [], recovery: this._backendDisconnectRecovery(error) };
        }
    }

    async retryQueuedRequests() {
        const queued = [...this.pendingQueue];
        this.pendingQueue = [];
        const results = [];

        for (const request of queued) {
            if (request.endpoint === '/chat') {
                const { message, user_id, session_id } = request.payload;
                results.push(await this.sendMessage(message, user_id, session_id));
            } else if (request.endpoint === '/action') {
                const { intent, payload } = request.payload;
                results.push(await this.executeAction(intent, payload));
            }
        }

        return results;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GiniAPIClient;
}
