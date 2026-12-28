// =========================================================
// Ferretería Baret — Panel Administrativo Seguro
// Auth Supabase (principal) + Respaldo Local PBKDF2-SHA256
// Anti fuerza bruta, expiración por inactividad, anti-XSS
// =========================================================
document.addEventListener('DOMContentLoaded', () => {
    const Sec = window.BaretSecurity;
    const esc = (v) => Sec.escapeHTML(v);
    const safeUrl = (u) => Sec.safeUrl(u);
    const safeIcon = (i) => Sec.safeIcon(i);
    const sanitizeText = (s, n) => Sec.sanitizeText(s, n);

    const SESSION_KEY = 'ferreteria_admin_session';
    const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutos

    // Cuenta inicial cifrada (PBKDF2-SHA256, 100,000 iteraciones — sin contraseña en texto plano)
    const INITIAL_ADMIN_RECORD = {
        name: 'Administrador Principal',
        user: 'baret_admin',
        salt: 'fa8fef294f787588378b43b89d64143a',
        hash: '0ebdd4655971a4b03e940f86dacc7fa6a80b7d3e037dd81a92bd394a19bade40',
        iterations: 100000
    };

    // UI References
    const loginSection = document.getElementById('login-section');
    const dashboardSection = document.getElementById('dashboard-section');
    const formLogin = document.getElementById('form-login');
    const loginUser = document.getElementById('login-user');
    const loginPass = document.getElementById('login-pass');
    const toggleLoginPass = document.getElementById('toggle-login-pass');
    const btnLoginSubmit = document.getElementById('btn-login-submit');
    const loginError = document.getElementById('login-error');
    const loginErrorText = document.getElementById('login-error-text');
    const loginLockout = document.getElementById('login-lockout');
    const loginLockoutText = document.getElementById('login-lockout-text');

    const btnLogout = document.getElementById('btn-logout');
    const currentAdminName = document.getElementById('current-admin-name');
    const authModeBadge = document.getElementById('auth-mode-badge');
    const connStatusBadge = document.getElementById('conn-status-badge');
    const connStatusText = document.getElementById('conn-status-text');
    const localAuthBanner = document.getElementById('local-auth-banner');
    const sessionTimerText = document.getElementById('session-timer-text');

    const adminTabs = document.querySelectorAll('.admin-tab');
    const adminSections = document.querySelectorAll('.admin-section');
    const toast = document.getElementById('toast');

    // KPIs
    const kpiProducts = document.getElementById('kpi-products');
    const kpiOffers = document.getElementById('kpi-offers');
    const kpiInventory = document.getElementById('kpi-inventory');
    const kpiBrands = document.getElementById('kpi-brands');

    // Productos UI
    const formProduct = document.getElementById('form-product');
    const adminProductList = document.getElementById('admin-product-list');
    const btnCancelProd = document.getElementById('btn-cancel-prod');
    const productFormTitle = document.getElementById('product-form-title');
    const prodOffer = document.getElementById('prod-offer');
    const offerPriceGroup = document.getElementById('offer-price-group');
    const prodImageUrl = document.getElementById('prod-image-url');
    const prodImageFile = document.getElementById('prod-image-file');
    const prodImagePreviewContainer = document.getElementById('prod-image-preview-container');
    const prodImagePreview = document.getElementById('prod-image-preview');
    const prodImageName = document.getElementById('prod-image-name');
    const btnRemoveProdImage = document.getElementById('btn-remove-prod-image');

    // Inventario UI
    const formInventario = document.getElementById('form-inventario');
    const adminInventoryList = document.getElementById('admin-inventory-list');
    const btnCancelInv = document.getElementById('btn-cancel-inv');
    const invFormTitle = document.getElementById('inv-form-title');
    const invImageUrl = document.getElementById('inv-image-url');
    const invImageFile = document.getElementById('inv-image-file');
    const invImagePreviewContainer = document.getElementById('inv-image-preview-container');
    const invImagePreview = document.getElementById('inv-image-preview');
    const invImageName = document.getElementById('inv-image-name');
    const btnRemoveInvImage = document.getElementById('btn-remove-inv-image');

    // Marcas UI
    const formBrand = document.getElementById('form-brand');
    const adminBrandList = document.getElementById('admin-brand-list');
    const btnCancelBrand = document.getElementById('btn-cancel-brand');
    const brandFormTitle = document.getElementById('brand-form-title');
    const brandLogo = document.getElementById('brand-logo');
    const brandLogoFile = document.getElementById('brand-logo-file');
    const brandLogoPreviewContainer = document.getElementById('brand-logo-preview-container');
    const brandLogoPreview = document.getElementById('brand-logo-preview');
    const brandLogoName = document.getElementById('brand-logo-name');
    const btnRemoveBrandLogo = document.getElementById('btn-remove-brand-logo');

    // Admins & Seguridad UI
    const formAdmin = document.getElementById('form-admin');
    const adminUserList = document.getElementById('admin-user-list');
    const formChangePass = document.getElementById('form-change-pass');
    const chgPassMsg = document.getElementById('chg-pass-msg');

    // State
    let currentProductImageBase64 = '';
    let currentBrandLogoBase64 = '';
    let currentInvImageBase64 = '';
    let lockoutTimerId = null;
    let inactivityTimerId = null;
    let sessionCountdownId = null;

    let admins = [];
    let products = [];
    let brands = [];
    let inventory = [];

    // ========================
    // Toast Seguro
    // ========================
    let toastTimer = null;
    function showToast(message, isError = false) {
        if (!toast) return;
        toast.textContent = '';
        toast.classList.toggle('toast-error', isError);
        const icon = document.createElement('span');
        icon.className = 'material-symbols-outlined';
        icon.style.fontSize = '18px';
        icon.textContent = isError ? 'error' : 'check_circle';
        const span = document.createElement('span');
        span.textContent = message;
        toast.appendChild(icon);
        toast.appendChild(span);
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
    }

    // ========================
    // Inicialización y Migración Segura de Admins
    // ========================
    async function initAdminsStore() {
        let raw = [];
        try {
            const stored = JSON.parse(localStorage.getItem('ferreteria_admins'));
            if (Array.isArray(stored)) raw = stored;
        } catch (_) {
            raw = [];
        }

        const migrated = [];
        for (const a of raw) {
            if (!a || !a.user) continue;
            // Eliminar automáticamente la cuenta insegura por defecto admin/admin
            if (String(a.user).toLowerCase() === 'admin' && a.pass === 'admin') {
                continue;
            }
            // Si ya tiene hash PBKDF2, conservarla
            if (a.hash && a.salt) {
                migrated.push({
                    name: sanitizeText(a.name || a.user, 100),
                    user: sanitizeText(a.user, 50),
                    salt: String(a.salt),
                    hash: String(a.hash),
                    iterations: Number(a.iterations) || 100000
                });
            } else if (a.pass && typeof a.pass === 'string' && a.pass.length > 0) {
                // Migrar contraseña en texto plano a PBKDF2-SHA256
                try {
                    const hashed = await Sec.hashPasswordPBKDF2(a.pass);
                    migrated.push({
                        name: sanitizeText(a.name || a.user, 100),
                        user: sanitizeText(a.user, 50),
                        salt: hashed.salt,
                        hash: hashed.hash,
                        iterations: hashed.iterations
                    });
                } catch (_) {
                    // Ignorar si Web Crypto no está disponible
                }
            }
        }

        if (migrated.length === 0) {
            migrated.push({ ...INITIAL_ADMIN_RECORD });
        }

        admins = migrated;
        localStorage.setItem('ferreteria_admins', JSON.stringify(admins));
    }

    function initLocalCatalogStores() {
        try {
            const p = JSON.parse(localStorage.getItem('ferreteria_productos'));
            products = Array.isArray(p) ? p : [];
        } catch (_) {
            products = [];
        }
        try {
            const b = JSON.parse(localStorage.getItem('ferreteria_marcas'));
            brands = Array.isArray(b) ? b : [];
        } catch (_) {
            brands = [];
        }
        try {
            const inv = JSON.parse(localStorage.getItem('ferreteria_inventario'));
            inventory = Array.isArray(inv) ? inv : [];
        } catch (_) {
            inventory = [];
        }
    }

    // ========================
    // Gestión de Sesión y Expiración
    // ========================
    function getSession() {
        try {
            const raw = sessionStorage.getItem(SESSION_KEY);
            if (!raw) return null;
            const sess = JSON.parse(raw);
            if (!sess || !sess.user || !sess.token || !sess.expiresAt) return null;
            if (Date.now() > sess.expiresAt) {
                clearSession();
                return null;
            }
            return sess;
        } catch (_) {
            return null;
        }
    }

    function setSession(user, name, mode) {
        const sess = {
            user,
            name: sanitizeText(name || user, 100),
            mode, // 'supabase' | 'local'
            token: Sec.generateSessionToken(),
            expiresAt: Date.now() + INACTIVITY_TIMEOUT_MS
        };
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(sess));
        // Limpiar clave heredada insegura si existiera
        sessionStorage.removeItem('ferreteria_logged_in');
        resetInactivityTimer();
    }

    function touchSession() {
        const sess = getSession();
        if (!sess) return;
        sess.expiresAt = Date.now() + INACTIVITY_TIMEOUT_MS;
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(sess));
    }

    function clearSession() {
        sessionStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem('ferreteria_logged_in');
        clearTimeout(inactivityTimerId);
        clearInterval(sessionCountdownId);
    }

    function resetInactivityTimer() {
        clearTimeout(inactivityTimerId);
        clearInterval(sessionCountdownId);
        const sess = getSession();
        if (!sess) return;

        touchSession();

        inactivityTimerId = setTimeout(async () => {
            await performLogout('Sesión cerrada por inactividad (30 min).');
        }, INACTIVITY_TIMEOUT_MS);

        sessionCountdownId = setInterval(() => {
            const cur = getSession();
            if (!cur) {
                clearInterval(sessionCountdownId);
                return;
            }
            const minsLeft = Math.max(1, Math.ceil((cur.expiresAt - Date.now()) / 60000));
            if (sessionTimerText) sessionTimerText.textContent = `Expira en ${minsLeft}m`;
        }, 15000);

        if (sessionTimerText) sessionTimerText.textContent = 'Expira en 30m';
    }

    ['click', 'keydown', 'mousemove'].forEach(evt => {
        document.addEventListener(evt, () => {
            if (getSession()) resetInactivityTimer();
        }, { passive: true });
    });

    async function performLogout(noticeMsg) {
        clearSession();
        if (window.supabaseClient) {
            try {
                await window.supabaseClient.auth.signOut();
            } catch (_) {}
        }
        await checkAuth();
        if (noticeMsg) showToast(noticeMsg);
    }

    // ========================
    // Bloqueo Anti Fuerza Bruta (UI Countdown)
    // ========================
    function updateLockoutUI() {
        clearInterval(lockoutTimerId);
        const status = Sec.rateLimiter.check();
        if (!status.locked) {
            if (loginLockout) loginLockout.style.display = 'none';
            if (btnLoginSubmit) btnLoginSubmit.disabled = false;
            return;
        }

        if (btnLoginSubmit) btnLoginSubmit.disabled = true;
        if (loginError) loginError.style.display = 'none';
        if (loginLockout) loginLockout.style.display = 'flex';

        const tick = () => {
            const s = Sec.rateLimiter.check();
            if (!s.locked) {
                clearInterval(lockoutTimerId);
                if (loginLockout) loginLockout.style.display = 'none';
                if (btnLoginSubmit) btnLoginSubmit.disabled = false;
                return;
            }
            const secs = Math.ceil(s.remainingMs / 1000);
            const mins = Math.floor(secs / 60);
            const remSecs = String(secs % 60).padStart(2, '0');
            if (loginLockoutText) {
                loginLockoutText.textContent = `Acceso bloqueado temporalmente por seguridad. Intenta nuevamente en ${mins}:${remSecs}.`;
            }
        };
        tick();
        lockoutTimerId = setInterval(tick, 1000);
    }

    if (toggleLoginPass && loginPass) {
        toggleLoginPass.addEventListener('click', () => {
            const isPass = loginPass.type === 'password';
            loginPass.type = isPass ? 'text' : 'password';
            const icon = toggleLoginPass.querySelector('.material-symbols-outlined');
            if (icon) icon.textContent = isPass ? 'visibility_off' : 'visibility';
        });
    }

    // ========================
    // Compresión y Validación Segura de Imágenes
    // ========================
    function compressImage(file, maxWidth = 800, maxHeight = 800, quality = 0.8) {
        return new Promise((resolve, reject) => {
            const validation = Sec.validateImageFile(file);
            if (!validation.ok) {
                reject(new Error(validation.error));
                return;
            }
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = (event) => {
                const img = new Image();
                img.src = event.target.result;
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    let width = img.width;
                    let height = img.height;
                    if (width > height && width > maxWidth) {
                        height = Math.round((height * maxWidth) / width);
                        width = maxWidth;
                    } else if (height > maxHeight) {
                        width = Math.round((width * maxHeight) / height);
                        height = maxHeight;
                    }
                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);
                    resolve(canvas.toDataURL('image/jpeg', quality));
                };
                img.onerror = () => reject(new Error('No se pudo leer la imagen.'));
            };
            reader.onerror = () => reject(new Error('Error al cargar el archivo.'));
        });
    }

    function setupImageUploader(urlInput, fileInput, previewWrap, previewImg, previewName, removeBtn, setBase64) {
        const show = (src, name) => {
            const clean = safeUrl(src);
            if (!clean) return;
            previewImg.src = clean;
            previewName.textContent = sanitizeText(name, 80);
            previewWrap.style.display = 'flex';
            if (!clean.startsWith('data:')) {
                urlInput.value = clean;
            } else {
                urlInput.value = '';
            }
        };
        const clear = () => {
            setBase64('');
            fileInput.value = '';
            urlInput.value = '';
            previewImg.src = '';
            previewName.textContent = '';
            previewWrap.style.display = 'none';
        };
        fileInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            try {
                const b64 = await compressImage(file);
                setBase64(b64);
                show(b64, file.name);
            } catch (err) {
                showToast(err.message || 'Archivo de imagen no válido.', true);
                clear();
            }
        });
        urlInput.addEventListener('input', (e) => {
            const val = e.target.value.trim();
            if (val) {
                const valid = safeUrl(val);
                if (valid) {
                    setBase64('');
                    show(valid, 'Imagen desde URL');
                }
            } else {
                clear();
            }
        });
        removeBtn.addEventListener('click', clear);
        return { show, clear };
    }

    const prodUploader = setupImageUploader(
        prodImageUrl, prodImageFile, prodImagePreviewContainer, prodImagePreview, prodImageName, btnRemoveProdImage,
        (v) => { currentProductImageBase64 = v; }
    );
    const invUploader = setupImageUploader(
        invImageUrl, invImageFile, invImagePreviewContainer, invImagePreview, invImageName, btnRemoveInvImage,
        (v) => { currentInvImageBase64 = v; }
    );
    const brandUploader = setupImageUploader(
        brandLogo, brandLogoFile, brandLogoPreviewContainer, brandLogoPreview, brandLogoName, btnRemoveBrandLogo,
        (v) => { currentBrandLogoBase64 = v; }
    );

    // ========================
    // Supabase Sync
    // ========================
    async function fetchProductsFromSupabase() {
        if (!window.supabaseClient) return;
        try {
            const { data, error } = await window.supabaseClient
                .from('productos')
                .select('*')
                .order('created_at', { ascending: false });
            if (!error && Array.isArray(data)) {
                products = data.map(p => ({
                    id: p.id,
                    name: p.nombre,
                    category: p.categoria,
                    price: parseFloat(p.precio) || 0,
                    discountPrice: p.precio_oferta ? parseFloat(p.precio_oferta) : null,
                    isOffer: !!p.oferta,
                    isRecommended: !!p.destacado || !!p.popular,
                    image: safeUrl(p.imagen || ''),
                    icon: 'fa-box'
                }));
                localStorage.setItem('ferreteria_productos', JSON.stringify(products));
            }
        } catch (err) {
            console.error('Error al cargar productos de Supabase:', err);
        }
    }

    async function fetchBrandsFromSupabase() {
        if (!window.supabaseClient) return;
        try {
            const { data, error } = await window.supabaseClient
                .from('marcas')
                .select('*')
                .order('created_at', { ascending: false });
            if (!error && Array.isArray(data)) {
                brands = data.map(b => ({
                    id: b.id,
                    name: b.nombre,
                    logo: safeUrl(b.logo || '')
                }));
                localStorage.setItem('ferreteria_marcas', JSON.stringify(brands));
            }
        } catch (err) {
            console.error('Error al cargar marcas de Supabase:', err);
        }
    }

    function updateKPIs() {
        if (kpiProducts) kpiProducts.textContent = String(products.length);
        if (kpiOffers) kpiOffers.textContent = String(products.filter(p => p.isOffer).length);
        if (kpiInventory) kpiInventory.textContent = String(inventory.length);
        if (kpiBrands) kpiBrands.textContent = String(brands.length);
    }

    // ========================
    // Auth Check & Login Handler
    // ========================
    async function checkAuth() {
        const sess = getSession();

        // Si estaba en modo supabase, verificar que la sesión siga vigente
        if (sess && sess.mode === 'supabase' && window.supabaseClient) {
            try {
                const { data } = await window.supabaseClient.auth.getSession();
                if (!data || !data.session) {
                    clearSession();
                }
            } catch (_) {}
        }

        const activeSess = getSession();
        if (activeSess) {
            loginSection.style.display = 'none';
            dashboardSection.style.display = 'block';
            connStatusBadge.style.display = 'inline-flex';
            connStatusText.textContent = activeSess.mode === 'supabase' ? 'Supabase Auth Activo' : 'Sesión Local Cifrada';
            currentAdminName.textContent = activeSess.name;

            if (authModeBadge) {
                authModeBadge.textContent = activeSess.mode === 'supabase' ? 'Supabase Auth' : 'Local PBKDF2';
                authModeBadge.className = activeSess.mode === 'supabase' ? 'badge badge-success' : 'badge badge-amber-soft';
            }
            if (localAuthBanner) {
                localAuthBanner.style.display = activeSess.mode === 'supabase' ? 'none' : 'flex';
            }

            renderProducts();
            renderAdmins();
            renderBrands();
            renderInventory();
            updateKPIs();
            resetInactivityTimer();

            await fetchProductsFromSupabase();
            renderProducts();
            await fetchBrandsFromSupabase();
            renderBrands();
            updateKPIs();
        } else {
            loginSection.style.display = 'flex';
            dashboardSection.style.display = 'none';
            connStatusBadge.style.display = 'none';
            updateLockoutUI();
        }
    }

    if (window.supabaseClient) {
        window.supabaseClient.auth.onAuthStateChange((event) => {
            if (event === 'SIGNED_OUT') {
                const sess = getSession();
                if (sess && sess.mode === 'supabase') {
                    clearSession();
                    checkAuth();
                }
            }
        });
    }

    formLogin.addEventListener('submit', async (e) => {
        e.preventDefault();
        const lockState = Sec.rateLimiter.check();
        if (lockState.locked) {
            updateLockoutUI();
            return;
        }

        const user = loginUser.value.trim().toLowerCase();
        const pass = loginPass.value;

        btnLoginSubmit.disabled = true;

        try {
            // 1. Prioridad: Supabase Auth (cuando se usa un correo electrónico)
            if (window.supabaseClient && user.includes('@')) {
                try {
                    const { data, error } = await window.supabaseClient.auth.signInWithPassword({
                        email: user,
                        password: pass
                    });
                    if (!error && data && data.user) {
                        Sec.rateLimiter.reset();
                        loginError.style.display = 'none';
                        setSession(data.user.email, data.user.email.split('@')[0], 'supabase');
                        formLogin.reset();
                        await checkAuth();
                        showToast('Sesión iniciada con Supabase Auth.');
                        return;
                    }
                } catch (_) {
                    // Continuar con validación local si no existe en Supabase
                }
            }

            // 2. Respaldo local cifrado con PBKDF2-SHA256
            const candidate = admins.find(a => a.user.toLowerCase() === user);
            let verified = false;
            if (candidate) {
                verified = await Sec.verifyPasswordPBKDF2(pass, candidate);
            } else {
                // Hash dummy para mitigar enumeración por tiempo de respuesta
                await Sec.hashPasswordPBKDF2(pass, INITIAL_ADMIN_RECORD.salt, INITIAL_ADMIN_RECORD.iterations);
            }

            if (verified && candidate) {
                Sec.rateLimiter.reset();
                loginError.style.display = 'none';
                setSession(candidate.user, candidate.name, 'local');
                formLogin.reset();
                await checkAuth();
                showToast(`Bienvenido, ${candidate.name}`);
            } else {
                const fail = Sec.rateLimiter.registerFailure();
                if (fail.locked) {
                    updateLockoutUI();
                } else {
                    loginError.style.display = 'flex';
                    loginErrorText.textContent = `Credenciales incorrectas. Te quedan ${fail.attemptsLeft} intento(s) antes del bloqueo temporal.`;
                }
                loginPass.value = '';
            }
        } finally {
            if (!Sec.rateLimiter.check().locked) {
                btnLoginSubmit.disabled = false;
            }
        }
    });

    btnLogout.addEventListener('click', () => performLogout('Sesión cerrada correctamente.'));

    // ========================
    // Navegación de Pestañas
    // ========================
    adminTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            adminTabs.forEach(t => {
                t.classList.remove('active');
                t.setAttribute('aria-selected', 'false');
            });
            adminSections.forEach(s => s.classList.remove('active'));
            tab.classList.add('active');
            tab.setAttribute('aria-selected', 'true');
            const target = document.getElementById(tab.getAttribute('data-target'));
            if (target) target.classList.add('active');
        });
    });

    prodOffer.addEventListener('change', () => {
        offerPriceGroup.style.display = prodOffer.checked ? 'block' : 'none';
    });

    // Helper para celda con imagen o ícono (sin XSS)
    function createThumbCellHTML(name, image, icon) {
        const cleanImg = safeUrl(image);
        const media = cleanImg
            ? `<img src="${esc(cleanImg)}" class="table-thumb" alt="">`
            : `<span class="table-icon-box"><i class="fa-solid ${esc(safeIcon(icon))}" aria-hidden="true"></i></span>`;
        return `<div class="table-prod-cell">${media}<span>${esc(name)}</span></div>`;
    }

    // ========================
    // PRODUCTOS CRUD
    // ========================
    function renderProducts() {
        adminProductList.textContent = '';
        if (products.length === 0) {
            adminProductList.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:28px; color:var(--on-surface-variant);">No hay productos registrados.</td></tr>`;
            updateKPIs();
            return;
        }

        adminProductList.innerHTML = products.map(p => {
            const badges = [];
            if (p.isRecommended) badges.push('<span class="badge badge-cobalt-soft">Recomendado</span>');
            if (p.isOffer) badges.push('<span class="badge badge-amber-soft">Oferta</span>');

            const priceHTML = (p.isOffer && p.discountPrice)
                ? `<span style="text-decoration:line-through; color:var(--on-surface-variant); font-size:12px;" class="font-mono">$${parseFloat(p.price).toFixed(2)}</span><br><strong class="font-mono text-primary">$${parseFloat(p.discountPrice).toFixed(2)}</strong>`
                : `<strong class="font-mono">$${parseFloat(p.price).toFixed(2)}</strong>`;

            return `
                <tr>
                    <td class="font-mono" style="font-size:13px;">#${esc(p.id)}</td>
                    <td>
                        <strong>${createThumbCellHTML(p.name, p.image, p.icon)}</strong>
                        ${badges.length ? `<div style="display:flex; gap:6px; margin-top:6px; padding-left:48px; flex-wrap:wrap;">${badges.join('')}</div>` : ''}
                    </td>
                    <td><span class="badge badge-neutral">${esc(p.category)}</span></td>
                    <td>${priceHTML}</td>
                    <td style="white-space:nowrap;">
                        <button type="button" class="action-btn btn-edit" data-action="edit-product" data-id="${esc(p.id)}" title="Editar" aria-label="Editar">
                            <span class="material-symbols-outlined" style="font-size:18px;" aria-hidden="true">edit</span>
                        </button>
                        <button type="button" class="action-btn btn-delete" data-action="delete-product" data-id="${esc(p.id)}" title="Eliminar" aria-label="Eliminar">
                            <span class="material-symbols-outlined" style="font-size:18px;" aria-hidden="true">delete</span>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        updateKPIs();
    }

    adminProductList.addEventListener('click', async (e) => {
        const btn = e.target.closest('button[data-action]');
        if (!btn) return;
        const id = btn.dataset.id;
        if (btn.dataset.action === 'edit-product') {
            const product = products.find(p => String(p.id) === String(id));
            if (!product) return;
            document.getElementById('prod-id').value = product.id;
            document.getElementById('prod-name').value = product.name;
            document.getElementById('prod-price').value = product.price;
            document.getElementById('prod-category').value = product.category;
            document.getElementById('prod-icon').value = product.icon || 'fa-box';
            document.getElementById('prod-recommended').checked = !!product.isRecommended;
            document.getElementById('prod-offer').checked = !!product.isOffer;
            document.getElementById('prod-discount-price').value = product.discountPrice || '';
            offerPriceGroup.style.display = product.isOffer ? 'block' : 'none';
            productFormTitle.textContent = 'Editar Producto';
            btnCancelProd.style.display = 'inline-flex';

            if (product.image) {
                currentProductImageBase64 = product.image.startsWith('data:') ? product.image : '';
                prodUploader.show(product.image, currentProductImageBase64 ? 'Imagen subida' : 'Imagen desde URL');
            } else {
                prodUploader.clear();
            }
            document.getElementById('prod-name').focus();
        } else if (btn.dataset.action === 'delete-product') {
            if (!confirm('¿Estás seguro de que deseas eliminar este producto?')) return;
            if (window.supabaseClient) {
                try {
                    const { error } = await window.supabaseClient.from('productos').delete().eq('id', parseInt(id, 10));
                    if (error) {
                        showToast('Error de permisos en Supabase: ' + error.message, true);
                        return;
                    }
                    await fetchProductsFromSupabase();
                } catch (err) {
                    showToast('Error al eliminar en Supabase.', true);
                    return;
                }
            } else {
                products = products.filter(p => String(p.id) !== String(id));
            }
            localStorage.setItem('ferreteria_productos', JSON.stringify(products));
            renderProducts();
            if (document.getElementById('prod-id').value === String(id)) resetProductForm();
            showToast('Producto eliminado.');
        }
    });

    formProduct.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('prod-id').value;
        const name = sanitizeText(document.getElementById('prod-name').value, 120);
        const price = Math.max(0, parseFloat(document.getElementById('prod-price').value) || 0);
        const category = sanitizeText(document.getElementById('prod-category').value, 60);
        const icon = safeIcon(document.getElementById('prod-icon').value || 'fa-box');
        const isRecommended = document.getElementById('prod-recommended').checked;
        const isOffer = document.getElementById('prod-offer').checked;
        const discountPrice = isOffer ? (parseFloat(document.getElementById('prod-discount-price').value) || null) : null;

        if (isOffer && discountPrice !== null && discountPrice >= price) {
            showToast('El precio de oferta debe ser menor al precio regular.', true);
            return;
        }

        const imageUrl = safeUrl(prodImageUrl.value.trim());
        const image = currentProductImageBase64 || imageUrl || null;
        const productData = { name, price, category, icon, isRecommended, isOffer, discountPrice, image };

        if (window.supabaseClient) {
            try {
                const payload = {
                    nombre: name,
                    categoria: category,
                    precio: price,
                    precio_oferta: discountPrice,
                    oferta: isOffer,
                    destacado: isRecommended,
                    imagen: image
                };
                const res = id
                    ? await window.supabaseClient.from('productos').update(payload).eq('id', parseInt(id, 10))
                    : await window.supabaseClient.from('productos').insert([payload]);

                if (res.error) {
                    showToast('Error al guardar en Supabase: ' + res.error.message, true);
                    return;
                }
                await fetchProductsFromSupabase();
            } catch (err) {
                showToast('Error de conexión con Supabase.', true);
                return;
            }
        } else {
            if (id) {
                const idx = products.findIndex(p => String(p.id) === String(id));
                if (idx !== -1) products[idx] = { id: parseInt(id, 10), ...productData };
            } else {
                const newId = products.length > 0 ? Math.max(...products.map(p => Number(p.id) || 0)) + 1 : 1;
                products.push({ id: newId, ...productData });
            }
        }

        localStorage.setItem('ferreteria_productos', JSON.stringify(products));
        renderProducts();
        resetProductForm();
        showToast(id ? 'Producto actualizado.' : 'Producto añadido.');
    });

    function resetProductForm() {
        formProduct.reset();
        document.getElementById('prod-id').value = '';
        document.getElementById('prod-icon').value = 'fa-box';
        offerPriceGroup.style.display = 'none';
        productFormTitle.textContent = 'Añadir Nuevo Producto';
        btnCancelProd.style.display = 'none';
        prodUploader.clear();
    }
    btnCancelProd.addEventListener('click', resetProductForm);

    // ========================
    // INVENTARIO LOCAL CRUD
    // ========================
    function renderInventory() {
        adminInventoryList.textContent = '';
        if (inventory.length === 0) {
            adminInventoryList.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:28px; color:var(--on-surface-variant);">No hay artículos en inventario local.</td></tr>`;
            updateKPIs();
            return;
        }
        adminInventoryList.innerHTML = inventory.map(p => `
            <tr>
                <td class="font-mono" style="font-size:13px;">#${esc(p.id)}</td>
                <td><strong>${createThumbCellHTML(p.name, p.image, p.icon)}</strong></td>
                <td><span class="badge badge-neutral">${esc(p.category)}</span></td>
                <td class="font-mono"><strong>$${parseFloat(p.price).toFixed(2)}</strong></td>
                <td style="white-space:nowrap;">
                    <button type="button" class="action-btn btn-edit" data-action="edit-inv" data-id="${esc(p.id)}" title="Editar" aria-label="Editar">
                        <span class="material-symbols-outlined" style="font-size:18px;" aria-hidden="true">edit</span>
                    </button>
                    <button type="button" class="action-btn btn-delete" data-action="delete-inv" data-id="${esc(p.id)}" title="Eliminar" aria-label="Eliminar">
                        <span class="material-symbols-outlined" style="font-size:18px;" aria-hidden="true">delete</span>
                    </button>
                </td>
            </tr>
        `).join('');
        updateKPIs();
    }

    adminInventoryList.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-action]');
        if (!btn) return;
        const id = btn.dataset.id;
        if (btn.dataset.action === 'edit-inv') {
            const item = inventory.find(p => String(p.id) === String(id));
            if (!item) return;
            document.getElementById('inv-id').value = item.id;
            document.getElementById('inv-name').value = item.name;
            document.getElementById('inv-price').value = item.price;
            document.getElementById('inv-category').value = item.category;
            document.getElementById('inv-icon').value = item.icon || 'fa-box';
            invFormTitle.textContent = 'Editar Producto de Inventario';
            btnCancelInv.style.display = 'inline-flex';
            if (item.image) {
                currentInvImageBase64 = item.image.startsWith('data:') ? item.image : '';
                invUploader.show(item.image, currentInvImageBase64 ? 'Imagen subida' : 'Imagen desde URL');
            } else {
                invUploader.clear();
            }
            document.getElementById('inv-name').focus();
        } else if (btn.dataset.action === 'delete-inv') {
            if (!confirm('¿Eliminar este producto del inventario?')) return;
            inventory = inventory.filter(p => String(p.id) !== String(id));
            localStorage.setItem('ferreteria_inventario', JSON.stringify(inventory));
            renderInventory();
            if (document.getElementById('inv-id').value === String(id)) resetInvForm();
            showToast('Artículo eliminado del inventario.');
        }
    });

    formInventario.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = document.getElementById('inv-id').value;
        const name = sanitizeText(document.getElementById('inv-name').value, 120);
        const price = Math.max(0, parseFloat(document.getElementById('inv-price').value) || 0);
        const category = sanitizeText(document.getElementById('inv-category').value, 60);
        const icon = safeIcon(document.getElementById('inv-icon').value || 'fa-box');
        const image = currentInvImageBase64 || safeUrl(invImageUrl.value.trim()) || null;
        const item = { name, price, category, icon, image, isRecommended: false, isOffer: false, discountPrice: null };

        if (id) {
            const idx = inventory.findIndex(p => String(p.id) === String(id));
            if (idx !== -1) inventory[idx] = { id: parseInt(id, 10), ...item };
        } else {
            const newId = inventory.length > 0 ? Math.max(...inventory.map(p => Number(p.id) || 0)) + 1 : 1;
            inventory.push({ id: newId, ...item });
        }
        localStorage.setItem('ferreteria_inventario', JSON.stringify(inventory));
        renderInventory();
        resetInvForm();
        showToast(id ? 'Inventario actualizado.' : 'Agregado al inventario.');
    });

    function resetInvForm() {
        formInventario.reset();
        document.getElementById('inv-id').value = '';
        document.getElementById('inv-icon').value = 'fa-box';
        invFormTitle.textContent = 'Agregar al Inventario';
        btnCancelInv.style.display = 'none';
        invUploader.clear();
    }
    btnCancelInv.addEventListener('click', resetInvForm);

    // ========================
    // MARCAS CRUD
    // ========================
    function renderBrands() {
        adminBrandList.textContent = '';
        if (brands.length === 0) {
            adminBrandList.innerHTML = `<tr><td colspan="2" style="text-align:center; padding:28px; color:var(--on-surface-variant);">No hay marcas registradas.</td></tr>`;
            updateKPIs();
            return;
        }
        adminBrandList.innerHTML = brands.map(b => `
            <tr>
                <td><strong>${createThumbCellHTML(b.name, b.logo, 'fa-industry')}</strong></td>
                <td style="white-space:nowrap;">
                    <button type="button" class="action-btn btn-edit" data-action="edit-brand" data-id="${esc(b.id)}" title="Editar" aria-label="Editar">
                        <span class="material-symbols-outlined" style="font-size:18px;" aria-hidden="true">edit</span>
                    </button>
                    <button type="button" class="action-btn btn-delete" data-action="delete-brand" data-id="${esc(b.id)}" title="Eliminar" aria-label="Eliminar">
                        <span class="material-symbols-outlined" style="font-size:18px;" aria-hidden="true">delete</span>
                    </button>
                </td>
            </tr>
        `).join('');
        updateKPIs();
    }

    adminBrandList.addEventListener('click', async (e) => {
        const btn = e.target.closest('button[data-action]');
        if (!btn) return;
        const id = btn.dataset.id;
        if (btn.dataset.action === 'edit-brand') {
            const brand = brands.find(b => String(b.id) === String(id));
            if (!brand) return;
            document.getElementById('brand-id').value = brand.id;
            document.getElementById('brand-name').value = brand.name;
            brandFormTitle.textContent = 'Editar Marca';
            btnCancelBrand.style.display = 'inline-flex';
            if (brand.logo) {
                currentBrandLogoBase64 = brand.logo.startsWith('data:') ? brand.logo : '';
                brandUploader.show(brand.logo, currentBrandLogoBase64 ? 'Logo subido' : 'Logo desde URL');
            } else {
                brandUploader.clear();
            }
        } else if (btn.dataset.action === 'delete-brand') {
            if (!confirm('¿Eliminar esta marca?')) return;
            if (window.supabaseClient) {
                try {
                    const { error } = await window.supabaseClient.from('marcas').delete().eq('id', parseInt(id, 10));
                    if (error) {
                        showToast('Error de permisos en Supabase: ' + error.message, true);
                        return;
                    }
                    await fetchBrandsFromSupabase();
                } catch (_) {
                    showToast('Error al eliminar marca.', true);
                    return;
                }
            } else {
                brands = brands.filter(b => String(b.id) !== String(id));
            }
            localStorage.setItem('ferreteria_marcas', JSON.stringify(brands));
            renderBrands();
            showToast('Marca eliminada.');
        }
    });

    formBrand.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('brand-id').value;
        const name = sanitizeText(document.getElementById('brand-name').value, 80);
        const logo = currentBrandLogoBase64 || safeUrl(brandLogo.value.trim()) || '';

        if (window.supabaseClient) {
            try {
                const payload = { nombre: name, categoria: 'General', logo };
                const res = id
                    ? await window.supabaseClient.from('marcas').update(payload).eq('id', parseInt(id, 10))
                    : await window.supabaseClient.from('marcas').insert([payload]);
                if (res.error) {
                    showToast('Error al guardar marca en Supabase: ' + res.error.message, true);
                    return;
                }
                await fetchBrandsFromSupabase();
            } catch (_) {
                showToast('Error de conexión con Supabase.', true);
                return;
            }
        } else {
            if (id) {
                const idx = brands.findIndex(b => String(b.id) === String(id));
                if (idx !== -1) brands[idx] = { id: parseInt(id, 10), name, logo };
            } else {
                const newId = brands.length > 0 ? Math.max(...brands.map(b => Number(b.id) || 0)) + 1 : 1;
                brands.push({ id: newId, name, logo });
            }
        }
        localStorage.setItem('ferreteria_marcas', JSON.stringify(brands));
        renderBrands();
        resetBrandForm();
        showToast(id ? 'Marca actualizada.' : 'Marca añadida.');
    });

    function resetBrandForm() {
        formBrand.reset();
        document.getElementById('brand-id').value = '';
        brandFormTitle.textContent = 'Añadir Marca';
        btnCancelBrand.style.display = 'none';
        brandUploader.clear();
    }
    btnCancelBrand.addEventListener('click', resetBrandForm);

    // ========================
    // ADMINISTRADORES LOCALES (PBKDF2)
    // ========================
    function renderAdmins() {
        adminUserList.textContent = '';
        const sess = getSession();
        adminUserList.innerHTML = admins.map(a => {
            const isCurrent = sess && sess.user === a.user;
            return `
                <tr>
                    <td>
                        <strong>${esc(a.name)}</strong>
                        ${isCurrent ? '<span class="badge badge-success" style="margin-left:6px;">Tú</span>' : ''}
                    </td>
                    <td class="font-mono">@${esc(a.user)}</td>
                    <td><span class="badge badge-cobalt-soft">PBKDF2-SHA256</span></td>
                    <td>
                        <button type="button" class="action-btn btn-delete" data-action="delete-admin" data-user="${esc(a.user)}" title="Eliminar" ${admins.length <= 1 ? 'disabled' : ''}>
                            <span class="material-symbols-outlined" style="font-size:18px;" aria-hidden="true">delete</span>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    adminUserList.addEventListener('click', async (e) => {
        const btn = e.target.closest('button[data-action="delete-admin"]');
        if (!btn) return;
        const user = btn.dataset.user;
        if (admins.length <= 1) {
            showToast('No puedes eliminar al último administrador.', true);
            return;
        }
        const sess = getSession();
        const isCurrent = sess && sess.user === user;
        const msg = isCurrent
            ? 'Estás a punto de eliminar tu propia cuenta. Serás desconectado. ¿Continuar?'
            : `¿Eliminar al administrador "@${user}"?`;
        if (!confirm(msg)) return;

        admins = admins.filter(a => a.user !== user);
        localStorage.setItem('ferreteria_admins', JSON.stringify(admins));
        renderAdmins();
        showToast('Administrador eliminado.');
        if (isCurrent) await performLogout();
    });

    formAdmin.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = sanitizeText(document.getElementById('adm-name').value, 100);
        const user = sanitizeText(document.getElementById('adm-user').value, 50).toLowerCase();
        const pass = document.getElementById('adm-pass').value;

        if (!/^[a-z0-9._-]{4,50}$/.test(user)) {
            showToast('Usuario inválido (4-50 caracteres: letras, números, . _ -).', true);
            return;
        }
        if (admins.some(a => a.user.toLowerCase() === user)) {
            showToast('Este nombre de usuario ya existe.', true);
            return;
        }
        const strength = Sec.validatePasswordStrength(pass);
        if (!strength.valid) {
            showToast(strength.message, true);
            return;
        }

        try {
            const hashed = await Sec.hashPasswordPBKDF2(pass);
            admins.push({ name, user, salt: hashed.salt, hash: hashed.hash, iterations: hashed.iterations });
            localStorage.setItem('ferreteria_admins', JSON.stringify(admins));
            renderAdmins();
            formAdmin.reset();
            showToast('Administrador creado con cifrado PBKDF2-SHA256.');
        } catch (err) {
            showToast(err.message || 'No se pudo cifrar la contraseña.', true);
        }
    });

    // ========================
    // CAMBIAR CONTRASEÑA (Seguridad)
    // ========================
    if (formChangePass) {
        formChangePass.addEventListener('submit', async (e) => {
            e.preventDefault();
            const currentPass = document.getElementById('chg-current-pass').value;
            const newPass = document.getElementById('chg-new-pass').value;
            const confirmPass = document.getElementById('chg-confirm-pass').value;

            const showMsg = (text, isErr) => {
                chgPassMsg.className = `alert-box ${isErr ? 'alert-error' : 'alert-success'}`;
                chgPassMsg.textContent = text;
                chgPassMsg.style.display = 'flex';
            };

            const sess = getSession();
            if (!sess) return;

            if (newPass !== confirmPass) {
                showMsg('La nueva contraseña y su confirmación no coinciden.', true);
                return;
            }
            const strength = Sec.validatePasswordStrength(newPass);
            if (!strength.valid) {
                showMsg(strength.message, true);
                return;
            }

            if (sess.mode === 'supabase' && window.supabaseClient) {
                const { error } = await window.supabaseClient.auth.updateUser({ password: newPass });
                if (error) {
                    showMsg('Error en Supabase: ' + error.message, true);
                } else {
                    formChangePass.reset();
                    showMsg('Contraseña actualizada en Supabase Auth.', false);
                }
                return;
            }

            const admin = admins.find(a => a.user === sess.user);
            if (!admin) {
                showMsg('No se encontró la cuenta activa.', true);
                return;
            }

            const validOld = await Sec.verifyPasswordPBKDF2(currentPass, admin);
            if (!validOld) {
                showMsg('La contraseña actual es incorrecta.', true);
                return;
            }

            const hashed = await Sec.hashPasswordPBKDF2(newPass);
            admin.salt = hashed.salt;
            admin.hash = hashed.hash;
            admin.iterations = hashed.iterations;
            localStorage.setItem('ferreteria_admins', JSON.stringify(admins));
            formChangePass.reset();
            showMsg('Contraseña actualizada y cifrada con PBKDF2-SHA256.', false);
        });
    }

    // Boot
    (async () => {
        initLocalCatalogStores();
        await initAdminsStore();
        await checkAuth();
    })();
});
