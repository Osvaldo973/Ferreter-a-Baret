// =====================================================
// Ferretería Baret — Utilidades de Seguridad (XSS, Auth, Validación)
// =====================================================
(function (global) {
    'use strict';

    const BaretSecurity = {
        /**
         * Escapa caracteres peligrosos para prevenir XSS en HTML y atributos.
         */
        escapeHTML(value) {
            if (value === null || value === undefined) return '';
            return String(value)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        },

        /**
         * Valida URLs de imágenes/enlaces permitiendo solo http, https, rutas relativas
         * y data URLs de imagen seguras (excluye SVG para evitar XSS incrustado).
         */
        safeUrl(url) {
            if (!url || typeof url !== 'string') return '';
            const trimmed = url.trim();
            if (!trimmed) return '';

            // Data URL solo para formatos raster seguros
            if (/^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=]+$/i.test(trimmed)) {
                return trimmed;
            }

            // Bloquear esquemas peligrosos
            if (/^(javascript|vbscript|data|file):/i.test(trimmed)) {
                return '';
            }

            // Rutas relativas seguras
            if (/^(img\/|\.\/|\/(?!\/))/i.test(trimmed) || /^[a-z0-9_\-./]+\.(png|jpe?g|webp|gif|svg)$/i.test(trimmed)) {
                if (trimmed.includes('..')) return '';
                return trimmed;
            }

            try {
                const parsed = new URL(trimmed, global.location.origin);
                if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
                    return parsed.href;
                }
            } catch (_) {
                return '';
            }
            return '';
        },

        /**
         * Permite únicamente nombres de iconos FontAwesome válidos.
         */
        safeIcon(icon) {
            if (!icon || typeof icon !== 'string') return 'fa-box';
            const clean = icon.trim().replace(/^fa-solid\s+/i, '');
            return /^fa-[a-z0-9-]+$/i.test(clean) ? clean : 'fa-box';
        },

        /**
         * Limpia un texto eliminando caracteres de control y aplicando longitud máxima.
         */
        sanitizeText(str, maxLength = 200) {
            if (str === null || str === undefined) return '';
            return String(str)
                .replace(/[\u0000-\u001F\u007F]/g, '')
                .trim()
                .slice(0, maxLength);
        },

        /**
         * Valida archivos de imagen antes de procesarlos.
         */
        validateImageFile(file) {
            const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
            const maxBytes = 5 * 1024 * 1024; // 5 MB
            if (!file) return { ok: false, error: 'No se seleccionó ningún archivo.' };
            if (!allowedTypes.includes(file.type)) {
                return { ok: false, error: 'Formato no permitido. Usa JPG, PNG, WebP o GIF (SVG bloqueado por seguridad).' };
            }
            if (file.size > maxBytes) {
                return { ok: false, error: 'La imagen supera el límite máximo de 5 MB.' };
            }
            return { ok: true };
        },

        /**
         * Evalúa la fortaleza de una contraseña de administrador.
         */
        validatePasswordStrength(password) {
            const p = String(password || '');
            const issues = [];
            if (p.length < 10) issues.push('mínimo 10 caracteres');
            if (!/[A-Z]/.test(p)) issues.push('una mayúscula');
            if (!/[a-z]/.test(p)) issues.push('una minúscula');
            if (!/[0-9]/.test(p)) issues.push('un número');
            if (!/[^A-Za-z0-9]/.test(p)) issues.push('un símbolo (!@#$%...)');
            return {
                valid: issues.length === 0,
                message: issues.length === 0
                    ? 'Contraseña segura'
                    : 'La contraseña debe incluir: ' + issues.join(', ') + '.'
            };
        },

        /**
         * Convierte Uint8Array a string hexadecimal.
         */
        bytesToHex(bytes) {
            return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
        },

        /**
         * Convierte string hexadecimal a Uint8Array.
         */
        hexToBytes(hex) {
            const clean = String(hex || '').trim();
            const len = clean.length / 2;
            const out = new Uint8Array(len);
            for (let i = 0; i < len; i++) {
                out[i] = parseInt(clean.substr(i * 2, 2), 16);
            }
            return out;
        },

        /**
         * Comparación en tiempo constante para evitar timing attacks.
         */
        timingSafeEqual(a, b) {
            const sa = String(a || '');
            const sb = String(b || '');
            if (sa.length !== sb.length) return false;
            let diff = 0;
            for (let i = 0; i < sa.length; i++) {
                diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
            }
            return diff === 0;
        },

        /**
         * Genera una sal aleatoria criptográficamente segura.
         */
        generateSalt(byteLength = 16) {
            const bytes = new Uint8Array(byteLength);
            global.crypto.getRandomValues(bytes);
            return this.bytesToHex(bytes);
        },

        /**
         * Genera un token aleatorio seguro de sesión.
         */
        generateSessionToken() {
            const bytes = new Uint8Array(32);
            global.crypto.getRandomValues(bytes);
            return this.bytesToHex(bytes);
        },

        /**
         * Genera hash PBKDF2-SHA256 con Web Crypto API.
         */
        async hashPasswordPBKDF2(password, saltHex, iterations = 100000) {
            if (!global.crypto || !global.crypto.subtle) {
                throw new Error('Web Crypto API no está disponible. Abre el sitio mediante HTTPS o localhost.');
            }
            const enc = new TextEncoder();
            const salt = saltHex ? this.hexToBytes(saltHex) : this.hexToBytes(this.generateSalt(16));
            const finalSaltHex = this.bytesToHex(salt);

            const keyMaterial = await global.crypto.subtle.importKey(
                'raw',
                enc.encode(String(password)),
                { name: 'PBKDF2' },
                false,
                ['deriveBits']
            );

            const derivedBits = await global.crypto.subtle.deriveBits(
                {
                    name: 'PBKDF2',
                    salt: salt,
                    iterations: iterations,
                    hash: 'SHA-256'
                },
                keyMaterial,
                256
            );

            return {
                salt: finalSaltHex,
                hash: this.bytesToHex(new Uint8Array(derivedBits)),
                iterations: iterations
            };
        },

        /**
         * Verifica una contraseña contra un registro PBKDF2 { salt, hash, iterations }.
         */
        async verifyPasswordPBKDF2(password, record) {
            if (!record || !record.salt || !record.hash) return false;
            const iterations = Number(record.iterations) || 100000;
            const computed = await this.hashPasswordPBKDF2(password, record.salt, iterations);
            return this.timingSafeEqual(computed.hash, record.hash);
        },

        /**
         * Control anti fuerza bruta (Rate Limiting + Lockout).
         */
        rateLimiter: {
            STORAGE_KEY: 'ferreteria_login_attempts',
            MAX_ATTEMPTS: 5,
            LOCK_DURATION_MS: 5 * 60 * 1000, // 5 minutos

            getState() {
                try {
                    const raw = localStorage.getItem(this.STORAGE_KEY);
                    if (!raw) return { count: 0, lockedUntil: 0, lastAttempt: 0 };
                    const parsed = JSON.parse(raw);
                    return {
                        count: Number(parsed.count) || 0,
                        lockedUntil: Number(parsed.lockedUntil) || 0,
                        lastAttempt: Number(parsed.lastAttempt) || 0
                    };
                } catch (_) {
                    return { count: 0, lockedUntil: 0, lastAttempt: 0 };
                }
            },

            check() {
                const state = this.getState();
                const now = Date.now();
                if (state.lockedUntil > now) {
                    return {
                        locked: true,
                        remainingMs: state.lockedUntil - now,
                        attemptsLeft: 0
                    };
                }
                if (state.lockedUntil > 0 && state.lockedUntil <= now) {
                    this.reset();
                    return { locked: false, remainingMs: 0, attemptsLeft: this.MAX_ATTEMPTS };
                }
                return {
                    locked: false,
                    remainingMs: 0,
                    attemptsLeft: Math.max(0, this.MAX_ATTEMPTS - state.count)
                };
            },

            registerFailure() {
                const state = this.getState();
                const now = Date.now();
                const count = state.count + 1;
                const lockedUntil = count >= this.MAX_ATTEMPTS ? now + this.LOCK_DURATION_MS : 0;
                const next = { count, lockedUntil, lastAttempt: now };
                localStorage.setItem(this.STORAGE_KEY, JSON.stringify(next));
                return {
                    count,
                    locked: lockedUntil > now,
                    remainingMs: lockedUntil > now ? this.LOCK_DURATION_MS : 0,
                    attemptsLeft: Math.max(0, this.MAX_ATTEMPTS - count)
                };
            },

            reset() {
                localStorage.removeItem(this.STORAGE_KEY);
            }
        }
    };

    global.BaretSecurity = BaretSecurity;
})(window);
