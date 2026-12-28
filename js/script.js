// =========================================================
// Ferretería Baret — Lógica Principal de la Tienda
// Mantiene la lógica original (Supabase + localStorage + Carrito + WhatsApp)
// con diseño Workshop Cobalt y protección anti-XSS
// =========================================================
document.addEventListener('DOMContentLoaded', () => {
    const Sec = window.BaretSecurity;
    const esc = (v) => Sec ? Sec.escapeHTML(v) : String(v ?? '');
    const safeUrl = (u) => Sec ? Sec.safeUrl(u) : '';
    const safeIcon = (i) => Sec ? Sec.safeIcon(i) : 'fa-box';
    const sanitizeText = (s, n) => Sec ? Sec.sanitizeText(s, n) : String(s ?? '').trim();

    const WHATSAPP_NUMBER = '18095988068';

    // Catálogo base (fallback cuando Supabase no devuelve filas y localStorage está vacío)
    const DEFAULT_PRODUCTS = [
        {
            id: 1,
            sku: 'BAR-HER-001',
            name: 'Set de Llaves Profesionales',
            category: 'Herramientas',
            price: 45.00,
            discountPrice: null,
            isOffer: false,
            isRecommended: true,
            icon: 'fa-wrench',
            image: 'img/set-llaves.png',
            description: 'Juego completo de llaves combinadas en acero cromo-vanadio con acabado pulido resistente a la corrosión.'
        },
        {
            id: 2,
            sku: 'BAR-PLM-014',
            name: 'Fregadero de Acero Inoxidable',
            category: 'Plomería',
            price: 120.00,
            discountPrice: 99.00,
            isOffer: true,
            isRecommended: true,
            icon: 'fa-sink',
            image: 'img/fregadero.png',
            gallery: ['img/fregadero.png', 'img/fregadero-instalado.png'],
            description: 'Fregadero de cocina fabricado en acero inoxidable calibre 18 resistente a la corrosión y rayaduras. Incluye canastilla de desagüe y acabado satinado fácil de limpiar.',
            specs: [
                ['Material', 'Acero inoxidable 304'],
                ['Calibre', '18 (1.2 mm)'],
                ['Dimensiones', '80 × 50 × 22 cm'],
                ['Tipo de instalación', 'Empotrable o submontar']
            ],
            includes: [
                'Fregadero de acero inoxidable de una tina profunda',
                'Canastilla coladora de acero inoxidable con tapón',
                'Kit de clips de fijación para meseta'
            ]
        },
        {
            id: 3,
            sku: 'BAR-PIN-008',
            name: 'Cubeta de Pintura Acrílica (Blanco)',
            category: 'Pinturas',
            price: 55.00,
            discountPrice: null,
            isOffer: false,
            isRecommended: true,
            icon: 'fa-paint-roller',
            image: 'img/pintura-acrilica.png',
            description: 'Pintura acrílica lavable de alto cubrimiento para interiores y exteriores, secado rápido y acabado uniforme.'
        },
        {
            id: 4,
            sku: 'BAR-PLM-022',
            name: 'Kit de Reparación de Tuberías',
            category: 'Plomería',
            price: 25.00,
            discountPrice: 18.00,
            isOffer: true,
            isRecommended: true,
            icon: 'fa-screwdriver-wrench',
            image: 'img/kit-tuberias.png',
            description: 'Juego completo con conectores de bronce, válvulas PVC, cinta teflón y llave ajustable para reparaciones rápidas.'
        },
        {
            id: 5,
            sku: 'BAR-HER-019',
            name: 'Taladro Percutor Inalámbrico 20V',
            category: 'Herramientas',
            price: 105.00,
            discountPrice: 89.00,
            isOffer: true,
            isRecommended: false,
            icon: 'fa-screwdriver',
            image: 'img/taladro-percutor.png',
            description: 'Taladro percutor brushless de 20V con batería de ion-litio, cargador rápido y mandril metálico de 1/2 pulgada.'
        },
        {
            id: 6,
            sku: 'BAR-PLM-031',
            name: 'Grifo Mezclador de Cocina',
            category: 'Plomería',
            price: 38.00,
            discountPrice: null,
            isOffer: false,
            isRecommended: false,
            icon: 'fa-faucet-drip',
            image: 'img/grifo-cocina.png',
            description: 'Mezcladora monomando de cuello alto en acero inoxidable cepillado con cartucho cerámico de alta durabilidad.'
        },
        {
            id: 7,
            sku: 'BAR-MAT-005',
            name: 'Funda de Cemento Gris 42.5 kg',
            category: 'Materiales',
            price: 11.50,
            discountPrice: null,
            isOffer: false,
            isRecommended: false,
            icon: 'fa-cubes',
            image: 'img/cemento-gris.png',
            description: 'Cemento Portland gris tipo I/II de alta resistencia estructural ideal para vaciados, bloques y pañetes.'
        },
        {
            id: 8,
            sku: 'BAR-HER-027',
            name: 'Nivel Magnético + Cinta Métrica 5m',
            category: 'Herramientas',
            price: 24.00,
            discountPrice: null,
            isOffer: false,
            isRecommended: false,
            icon: 'fa-ruler-combined',
            image: 'img/nivel-cinta.png',
            description: 'Combo de nivel de aluminio con base magnética de precisión y cinta métrica reforzada de 5 metros.'
        }
    ];

    // Mapeo de imágenes locales por nombre (no sobrescribe si el producto ya tiene imagen)
    const LOCAL_IMAGE_MAP = {
        'set de llaves profesionales': 'img/set-llaves.png',
        'fregadero de acero inoxidable': 'img/fregadero.png',
        'cubeta de pintura acrílica (blanco)': 'img/pintura-acrilica.png',
        'cubeta de pintura acrilica (blanco)': 'img/pintura-acrilica.png',
        'kit de reparación de tuberías': 'img/kit-tuberias.png',
        'kit de reparacion de tuberias': 'img/kit-tuberias.png',
        'taladro percutor inalámbrico 20v': 'img/taladro-percutor.png',
        'grifo mezclador de cocina': 'img/grifo-cocina.png',
        'funda de cemento gris 42.5 kg': 'img/cemento-gris.png',
        'nivel magnético + cinta métrica 5m': 'img/nivel-cinta.png'
    };

    function normalizeProduct(p) {
        const name = String(p.name || p.nombre || 'Producto');
        const category = String(p.category || p.categoria || 'General');
        const rawImage = p.image || p.imagen || '';
        const mappedFallback = LOCAL_IMAGE_MAP[name.trim().toLowerCase()] || '';
        const image = safeUrl(rawImage) || mappedFallback;
        const price = Math.max(0, parseFloat(p.price ?? p.precio ?? 0) || 0);
        const rawDiscount = p.discountPrice ?? p.precio_oferta ?? null;
        const discountPrice = (rawDiscount !== null && rawDiscount !== '' && !isNaN(parseFloat(rawDiscount)))
            ? Math.max(0, parseFloat(rawDiscount))
            : null;
        const isOffer = !!(p.isOffer || p.onSale || p.oferta);
        const isRecommended = !!(p.isRecommended || p.recommended || p.destacado || p.popular);
        const defaultMatch = DEFAULT_PRODUCTS.find(d => String(d.id) === String(p.id) || d.name.toLowerCase() === name.toLowerCase());

        return {
            id: p.id,
            sku: p.sku || (defaultMatch ? defaultMatch.sku : `BAR-${String(category).slice(0, 3).toUpperCase()}-${String(p.id).padStart(3, '0')}`),
            name,
            category,
            price,
            discountPrice,
            isOffer,
            isRecommended,
            icon: safeIcon(p.icon || (defaultMatch ? defaultMatch.icon : 'fa-box')),
            image,
            gallery: p.gallery || (defaultMatch && defaultMatch.gallery ? defaultMatch.gallery : (image ? [image] : [])),
            description: p.description || p.descripcion || (defaultMatch ? defaultMatch.description : `Producto de calidad disponible en Ferretería Baret dentro de la categoría ${category}. Retiro inmediato en Frailes II o envío a la zona.`),
            specs: p.specs || (defaultMatch && defaultMatch.specs ? defaultMatch.specs : [
                ['Categoría', category],
                ['Disponibilidad', 'En tienda (Frailes II)'],
                ['Garantía', '30 días con factura'],
                ['Retiro / Envío', 'Tienda o entrega en la zona']
            ]),
            includes: p.includes || (defaultMatch && defaultMatch.includes ? defaultMatch.includes : [
                name,
                'Garantía oficial de tienda Ferretería Baret',
                'Asesoría técnica en mostrador'
            ])
        };
    }

    function normalizeCategory(str) {
        return String(str || '')
            .trim()
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
    }

    function getDiscountPercent(price, discountPrice) {
        if (!price || !discountPrice || discountPrice >= price) return 0;
        return Math.round(((price - discountPrice) / price) * 100);
    }

    // Referencias Generales
    const header = document.querySelector('.site-header');
    const mobileToggle = document.getElementById('mobile-toggle');
    const navLinks = document.getElementById('nav-links');
    const toast = document.getElementById('toast');

    // Referencias del Carrito
    const cartCountEl = document.getElementById('cart-count');
    const cartIcon = document.getElementById('open-cart-btn') || document.querySelector('.cart-btn');
    const cartSidebar = document.getElementById('cart-sidebar');
    const cartOverlay = document.getElementById('cart-overlay');
    const closeCartBtn = document.getElementById('close-cart');
    const cartItemsContainer = document.getElementById('cart-items');
    const cartTotalPrice = document.getElementById('cart-total-price');
    const btnCotizar = document.getElementById('btn-cotizar');
    const btnFactura = document.getElementById('btn-factura');
    const checkoutForm = document.getElementById('checkout-form');
    const checkoutNombre = document.getElementById('checkout-nombre');
    const checkoutApellido = document.getElementById('checkout-apellido');
    const checkoutTelefono = document.getElementById('checkout-telefono');

    let cartItemsList = [];
    try {
        const storedCart = JSON.parse(localStorage.getItem('ferreteria_carrito'));
        if (Array.isArray(storedCart)) {
            cartItemsList = storedCart.map(item => ({
                name: sanitizeText(item.name, 140),
                price: Math.max(0, parseFloat(item.price) || 0),
                qty: Math.max(1, parseInt(item.qty, 10) || 1)
            }));
        }
    } catch (_) {
        cartItemsList = [];
    }

    // Scroll Shadow en Header
    if (header) {
        window.addEventListener('scroll', () => {
            header.classList.toggle('scrolled', window.scrollY > 8);
        }, { passive: true });
    }

    // Menú Móvil
    if (mobileToggle && navLinks) {
        mobileToggle.addEventListener('click', () => {
            const isOpen = navLinks.classList.toggle('active');
            mobileToggle.setAttribute('aria-expanded', String(isOpen));
            const icon = mobileToggle.querySelector('.material-symbols-outlined');
            if (icon) icon.textContent = isOpen ? 'close' : 'menu';
        });

        navLinks.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                navLinks.classList.remove('active');
                mobileToggle.setAttribute('aria-expanded', 'false');
                const icon = mobileToggle.querySelector('.material-symbols-outlined');
                if (icon) icon.textContent = 'menu';
            });
        });
    }

    // ========================
    // Toast Seguro (sin innerHTML)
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

        const text = document.createElement('span');
        text.textContent = message;

        toast.appendChild(icon);
        toast.appendChild(text);
        toast.classList.add('show');

        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
    }

    // ========================
    // Carrito
    // ========================
    function getCartTotalCount() {
        return cartItemsList.reduce((sum, item) => sum + (item.qty || 1), 0);
    }

    function saveCart() {
        localStorage.setItem('ferreteria_carrito', JSON.stringify(cartItemsList));
        if (cartCountEl) {
            cartCountEl.textContent = String(getCartTotalCount());
        }
    }

    function addToCart(productName, price, qty = 1) {
        const cleanName = sanitizeText(productName, 140);
        const cleanPrice = Math.max(0, parseFloat(price) || 0);
        const cleanQty = Math.max(1, Math.min(99, parseInt(qty, 10) || 1));

        for (let i = 0; i < cleanQty; i++) {
            cartItemsList.push({ name: cleanName, price: cleanPrice, qty: 1 });
        }

        saveCart();
        if (cartCountEl) {
            cartCountEl.classList.remove('pulse-anim');
            void cartCountEl.offsetWidth;
            cartCountEl.classList.add('pulse-anim');
        }
        renderCart();
        showToast(`"${cleanName}"${cleanQty > 1 ? ` (×${cleanQty})` : ''} añadido al carrito`);
    }

    function toggleCart(forceOpen) {
        if (!cartSidebar || !cartOverlay) return;
        const willOpen = typeof forceOpen === 'boolean'
            ? forceOpen
            : !cartSidebar.classList.contains('active');

        cartSidebar.classList.toggle('active', willOpen);
        if (willOpen) {
            cartOverlay.style.display = 'block';
            requestAnimationFrame(() => cartOverlay.classList.add('active'));
        } else {
            cartOverlay.classList.remove('active');
            setTimeout(() => {
                if (!cartSidebar.classList.contains('active')) {
                    cartOverlay.style.display = 'none';
                }
            }, 220);
        }
    }

    if (cartIcon) cartIcon.addEventListener('click', (e) => { e.preventDefault(); toggleCart(); });
    if (closeCartBtn) closeCartBtn.addEventListener('click', () => toggleCart(false));
    if (cartOverlay) cartOverlay.addEventListener('click', () => toggleCart(false));

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && cartSidebar && cartSidebar.classList.contains('active')) {
            toggleCart(false);
        }
    });

    function renderCart() {
        if (!cartItemsContainer || !cartTotalPrice) return;
        cartItemsContainer.textContent = '';
        let total = 0;

        if (cartItemsList.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'empty-cart-msg';
            const ic = document.createElement('span');
            ic.className = 'material-symbols-outlined';
            ic.textContent = 'shopping_cart';
            const txt = document.createElement('span');
            txt.textContent = 'Tu carrito está vacío';
            empty.appendChild(ic);
            empty.appendChild(txt);
            cartItemsContainer.appendChild(empty);
        } else {
            cartItemsList.forEach((item, index) => {
                const qty = item.qty || 1;
                total += item.price * qty;

                const row = document.createElement('div');
                row.className = 'cart-item';

                const info = document.createElement('div');
                info.className = 'cart-item-info';
                const title = document.createElement('h4');
                title.textContent = qty > 1 ? `${item.name} × ${qty}` : item.name;
                const priceEl = document.createElement('div');
                priceEl.className = 'cart-item-price';
                priceEl.textContent = `$${(item.price * qty).toFixed(2)}`;
                info.appendChild(title);
                info.appendChild(priceEl);

                const removeBtn = document.createElement('button');
                removeBtn.type = 'button';
                removeBtn.className = 'remove-item';
                removeBtn.setAttribute('aria-label', `Quitar ${item.name}`);
                removeBtn.dataset.index = String(index);
                const trashIcon = document.createElement('span');
                trashIcon.className = 'material-symbols-outlined';
                trashIcon.style.fontSize = '19px';
                trashIcon.textContent = 'delete';
                removeBtn.appendChild(trashIcon);

                removeBtn.addEventListener('click', () => {
                    cartItemsList.splice(index, 1);
                    saveCart();
                    renderCart();
                });

                row.appendChild(info);
                row.appendChild(removeBtn);
                cartItemsContainer.appendChild(row);
            });
        }

        cartTotalPrice.textContent = `$${total.toFixed(2)}`;
    }

    // Procesar pedido por WhatsApp (Cotización / Factura)
    function procesarPedido(tipo) {
        if (cartItemsList.length === 0) {
            showToast('El carrito está vacío', true);
            return;
        }
        if (!checkoutForm) return;

        if (checkoutForm.style.display === 'none' || !checkoutForm.style.display) {
            checkoutForm.style.display = 'flex';
            checkoutForm.dataset.tipo = tipo;
            if (checkoutNombre) checkoutNombre.focus();
            return;
        }

        const nombre = sanitizeText(checkoutNombre ? checkoutNombre.value : '', 80);
        const apellido = sanitizeText(checkoutApellido ? checkoutApellido.value : '', 80);
        const telefono = sanitizeText(checkoutTelefono ? checkoutTelefono.value : '', 30);

        if (!nombre || !apellido || !telefono) {
            showToast('Por favor, completa tus datos', true);
            return;
        }

        const tipoActual = checkoutForm.dataset.tipo || tipo;
        const tipoTexto = tipoActual === 'factura' ? '🧾 *SOLICITUD DE FACTURA*' : '📋 *SOLICITUD DE COTIZACIÓN*';

        let mensaje = `${tipoTexto} — Ferretería Baret\n\n`;
        mensaje += `*Cliente:* ${nombre} ${apellido}\n`;
        mensaje += `*Teléfono:* ${telefono}\n`;
        mensaje += `*Retiro:* Presencial en tienda\n\n`;
        mensaje += `*Productos solicitados:*\n`;

        let totalPedido = 0;
        cartItemsList.forEach(item => {
            const qty = item.qty || 1;
            const lineTotal = item.price * qty;
            mensaje += `- ${qty}x ${item.name} ($${lineTotal.toFixed(2)})\n`;
            totalPedido += lineTotal;
        });

        mensaje += `\n*Total: $${totalPedido.toFixed(2)}*`;

        window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(mensaje)}`, '_blank', 'noopener,noreferrer');

        cartItemsList = [];
        saveCart();
        renderCart();
        checkoutForm.style.display = 'none';
        if (checkoutNombre) checkoutNombre.value = '';
        if (checkoutApellido) checkoutApellido.value = '';
        if (checkoutTelefono) checkoutTelefono.value = '';
        toggleCart(false);
        showToast('¡Solicitud enviada por WhatsApp!');
    }

    if (btnCotizar) btnCotizar.addEventListener('click', () => procesarPedido('cotizar'));
    if (btnFactura) btnFactura.addEventListener('click', () => procesarPedido('factura'));

    // Event delegation global para botones "Añadir al carrito"
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('.add-to-cart');
        if (!btn) return;
        e.preventDefault();
        addToCart(btn.getAttribute('data-name'), btn.getAttribute('data-price'), btn.getAttribute('data-qty') || 1);
    });

    // ========================
    // Generación Segura de Tarjetas
    // ========================
    function createMediaHTML(product) {
        if (product.image) {
            return `<img src="${esc(product.image)}" alt="${esc(product.name)}" loading="lazy">`;
        }
        return `<div class="placeholder-img"><i class="fa-solid ${esc(product.icon)}"></i></div>`;
    }

    function createOfferCardHTML(product) {
        const hasDiscount = product.isOffer && product.discountPrice !== null && product.discountPrice < product.price;
        const pct = hasDiscount ? getDiscountPercent(product.price, product.discountPrice) : 0;
        const displayPrice = hasDiscount ? product.discountPrice : product.price;
        const detailHref = `producto.html?id=${encodeURIComponent(product.id)}`;

        const badgeHTML = hasDiscount
            ? `<div class="card-badges"><span class="badge badge-offer">Oferta${pct > 0 ? ` -${pct}%` : ''}</span></div>`
            : `<div class="card-badges"><span class="badge badge-offer">Oferta</span></div>`;

        const priceHTML = hasDiscount
            ? `<div class="price-block">
                    <span class="price-oferta">$${displayPrice.toFixed(2)}</span>
                    <span class="price-original">$${product.price.toFixed(2)}</span>
               </div>`
            : `<div class="price-block"><span class="price">$${product.price.toFixed(2)}</span></div>`;

        return `
            <article class="offer-card">
                <a href="${esc(detailHref)}" class="offer-card-media" aria-label="Ver ${esc(product.name)}">
                    ${createMediaHTML(product)}
                    ${badgeHTML}
                </a>
                <div class="offer-card-body">
                    <div>
                        <span class="product-cat-label">${esc(product.category)}</span>
                        <h3><a href="${esc(detailHref)}" class="product-title-link" style="font-size:18px; line-height:24px; margin-top:4px;">${esc(product.name)}</a></h3>
                        <p class="offer-card-desc">${esc(product.description)}</p>
                    </div>
                    <div class="product-card-footer">
                        ${priceHTML}
                        <button type="button" class="btn btn-primary w-100 add-to-cart"
                            data-name="${esc(product.name)}"
                            data-price="${esc(displayPrice.toFixed(2))}">
                            <span class="material-symbols-outlined" style="font-size:18px;" aria-hidden="true">add_shopping_cart</span>
                            <span>Añadir al carrito</span>
                        </button>
                    </div>
                </div>
            </article>
        `;
    }

    function createProductCardHTML(product, inlineAction = false) {
        const hasDiscount = product.isOffer && product.discountPrice !== null && product.discountPrice < product.price;
        const pct = hasDiscount ? getDiscountPercent(product.price, product.discountPrice) : 0;
        const displayPrice = hasDiscount ? product.discountPrice : product.price;
        const detailHref = `producto.html?id=${encodeURIComponent(product.id)}`;

        const badgeHTML = product.isOffer
            ? `<div class="card-badges"><span class="badge badge-offer">Oferta${pct > 0 ? ` -${pct}%` : ''}</span></div>`
            : '';

        const priceHTML = hasDiscount
            ? `<div class="price-block">
                    <span class="price-oferta">$${displayPrice.toFixed(2)}</span>
                    <span class="price-original">$${product.price.toFixed(2)}</span>
               </div>`
            : `<div class="price-block"><span class="price">$${product.price.toFixed(2)}</span></div>`;

        const footerClass = inlineAction ? 'product-card-footer inline-action' : 'product-card-footer';
        const btnHTML = inlineAction
            ? `<button type="button" class="btn btn-primary btn-sm add-to-cart"
                    data-name="${esc(product.name)}"
                    data-price="${esc(displayPrice.toFixed(2))}">Añadir</button>`
            : `<button type="button" class="btn btn-primary w-100 add-to-cart"
                    data-name="${esc(product.name)}"
                    data-price="${esc(displayPrice.toFixed(2))}">
                    <span class="material-symbols-outlined" style="font-size:18px;" aria-hidden="true">add_shopping_cart</span>
                    <span>Añadir al carrito</span>
               </button>`;

        return `
            <article class="product-card">
                <a href="${esc(detailHref)}" class="product-image" aria-label="Ver ${esc(product.name)}">
                    ${createMediaHTML(product)}
                    ${badgeHTML}
                </a>
                <div class="product-info">
                    <div>
                        <span class="product-cat-label">${esc(product.category)}</span>
                        <h3 style="margin-top:4px;"><a href="${esc(detailHref)}" class="product-title-link">${esc(product.name)}</a></h3>
                    </div>
                    <div class="${footerClass}">
                        ${priceHTML}
                        ${btnHTML}
                    </div>
                </div>
            </article>
        `;
    }

    // Fallback de imágenes fallidas sin inline onerror
    function attachImageFallbacks(container) {
        if (!container) return;
        container.querySelectorAll('img').forEach(img => {
            img.addEventListener('error', () => {
                const wrapper = document.createElement('div');
                wrapper.className = 'placeholder-img';
                const icon = document.createElement('i');
                icon.className = 'fa-solid fa-box';
                wrapper.appendChild(icon);
                img.replaceWith(wrapper);
            }, { once: true });
        });
    }

    // ========================
    // Carga de Productos (Supabase -> localStorage -> defaults)
    // ========================
    async function loadAllProducts() {
        let products = [];

        if (window.supabaseClient) {
            try {
                const { data, error } = await window.supabaseClient
                    .from('productos')
                    .select('*')
                    .order('created_at', { ascending: false });

                if (!error && Array.isArray(data) && data.length > 0) {
                    products = data.map(p => normalizeProduct(p));
                }
            } catch (err) {
                console.error('Error al obtener productos de Supabase:', err);
            }
        }

        if (products.length === 0) {
            try {
                const localRaw = JSON.parse(localStorage.getItem('ferreteria_productos'));
                if (Array.isArray(localRaw) && localRaw.length > 0) {
                    products = localRaw.map(p => normalizeProduct(p));
                }
            } catch (_) {
                products = [];
            }

            if (products.length === 0) {
                products = DEFAULT_PRODUCTS.map(p => normalizeProduct(p));
                localStorage.setItem('ferreteria_productos', JSON.stringify(products));
            }
        }

        let inventoryItems = [];
        try {
            const rawInv = JSON.parse(localStorage.getItem('ferreteria_inventario'));
            if (Array.isArray(rawInv)) {
                inventoryItems = rawInv.map(p => normalizeProduct({ ...p, id: `inv-${p.id}` }));
            }
        } catch (_) {
            inventoryItems = [];
        }

        return { products, allProducts: [...products, ...inventoryItems] };
    }

    // ========================
    // Inicio: Ofertas y Recomendados con Pestañas
    // ========================
    function renderOfertas(products) {
        const grid = document.getElementById('ofertas-grid');
        const section = document.getElementById('ofertas');
        if (!grid) return;

        const ofertas = products.filter(p => p.isOffer);
        if (ofertas.length === 0) {
            if (section) section.style.display = 'none';
            return;
        }
        if (section) section.style.display = '';
        grid.innerHTML = ofertas.map(createOfferCardHTML).join('');
        attachImageFallbacks(grid);
    }

    function renderRecomendados(products) {
        const grid = document.getElementById('recomendados-grid');
        const tabsContainer = document.getElementById('recomendados-tabs');
        const section = document.getElementById('recomendados');
        if (!grid) return;

        const recomendados = products.filter(p => p.isRecommended);
        if (recomendados.length === 0) {
            if (section) section.style.display = 'none';
            return;
        }
        if (section) section.style.display = '';

        // Construir pestañas de categoría dinámicamente con contadores
        if (tabsContainer) {
            const catCounts = {};
            recomendados.forEach(p => {
                catCounts[p.category] = (catCounts[p.category] || 0) + 1;
            });

            tabsContainer.textContent = '';
            const allTab = document.createElement('button');
            allTab.type = 'button';
            allTab.className = 'tab-pill active';
            allTab.setAttribute('role', 'tab');
            allTab.setAttribute('aria-selected', 'true');
            allTab.dataset.category = 'all';
            allTab.textContent = `Todos (${recomendados.length})`;
            tabsContainer.appendChild(allTab);

            Object.keys(catCounts).sort().forEach(cat => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'tab-pill';
                btn.setAttribute('role', 'tab');
                btn.setAttribute('aria-selected', 'false');
                btn.dataset.category = normalizeCategory(cat);
                btn.textContent = `${cat} (${catCounts[cat]})`;
                tabsContainer.appendChild(btn);
            });

            tabsContainer.addEventListener('click', (e) => {
                const pill = e.target.closest('.tab-pill');
                if (!pill) return;
                tabsContainer.querySelectorAll('.tab-pill').forEach(b => {
                    b.classList.remove('active');
                    b.setAttribute('aria-selected', 'false');
                });
                pill.classList.add('active');
                pill.setAttribute('aria-selected', 'true');
                const selected = pill.dataset.category;
                const filtered = selected === 'all'
                    ? recomendados
                    : recomendados.filter(p => normalizeCategory(p.category) === selected);
                grid.innerHTML = filtered.map(p => createProductCardHTML(p)).join('');
                attachImageFallbacks(grid);
            });
        }

        grid.innerHTML = recomendados.map(p => createProductCardHTML(p)).join('');
        attachImageFallbacks(grid);
    }

    // ========================
    // Catálogo Completo (productos.html)
    // ========================
    function initCatalogPage(allProducts) {
        const grid = document.getElementById('product-grid');
        if (!grid) return;

        const searchInput = document.getElementById('search-input');
        const sortSelect = document.getElementById('sort-select');
        const categoryList = document.getElementById('category-filters');
        const offerCheckbox = document.getElementById('offer-only-checkbox');
        const resetBtn = document.getElementById('reset-filters-btn');
        const resultsCount = document.getElementById('results-count');

        let activeCategory = 'all';
        let activePrice = 'all';
        let offerOnly = false;
        let searchQuery = '';
        let sortMode = 'featured';

        // Construir filtros de categoría dinámicos con contadores reales
        if (categoryList) {
            const catMap = new Map();
            allProducts.forEach(p => {
                const key = normalizeCategory(p.category);
                if (!catMap.has(key)) catMap.set(key, { label: p.category, count: 0 });
                catMap.get(key).count += 1;
            });

            categoryList.textContent = '';

            const addRadio = (value, label, count, checked) => {
                const lbl = document.createElement('label');
                lbl.className = 'filter-option';
                const left = document.createElement('span');
                left.className = 'filter-option-left';
                const input = document.createElement('input');
                input.type = 'radio';
                input.name = 'category';
                input.value = value;
                input.checked = checked;
                const nameSpan = document.createElement('span');
                nameSpan.textContent = label;
                left.appendChild(input);
                left.appendChild(nameSpan);

                const countSpan = document.createElement('span');
                countSpan.className = 'filter-count';
                countSpan.textContent = String(count);

                lbl.appendChild(left);
                lbl.appendChild(countSpan);
                categoryList.appendChild(lbl);
            };

            addRadio('all', 'Todas', allProducts.length, true);
            Array.from(catMap.entries()).forEach(([key, info]) => {
                addRadio(key, info.label, info.count, false);
            });

            categoryList.addEventListener('change', (e) => {
                if (e.target.name === 'category') {
                    activeCategory = e.target.value;
                    applyFilters();
                }
            });
        }

        // Filtro por rango de precio
        document.querySelectorAll('input[name="price"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                activePrice = e.target.value;
                applyFilters();
            });
        });

        if (offerCheckbox) {
            offerCheckbox.addEventListener('change', (e) => {
                offerOnly = e.target.checked;
                applyFilters();
            });
        }

        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                searchQuery = normalizeCategory(e.target.value);
                applyFilters();
            });
        }

        if (sortSelect) {
            sortSelect.addEventListener('change', (e) => {
                sortMode = e.target.value;
                applyFilters();
            });
        }

        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                activeCategory = 'all';
                activePrice = 'all';
                offerOnly = false;
                searchQuery = '';
                sortMode = 'featured';
                if (searchInput) searchInput.value = '';
                if (sortSelect) sortSelect.value = 'featured';
                if (offerCheckbox) offerCheckbox.checked = false;
                const catAll = document.querySelector('input[name="category"][value="all"]');
                if (catAll) catAll.checked = true;
                const priceAll = document.querySelector('input[name="price"][value="all"]');
                if (priceAll) priceAll.checked = true;
                applyFilters();
            });
        }

        function getEffectivePrice(p) {
            return (p.isOffer && p.discountPrice !== null && p.discountPrice < p.price)
                ? p.discountPrice
                : p.price;
        }

        function applyFilters() {
            let filtered = allProducts.filter(p => {
                const matchCat = activeCategory === 'all' || normalizeCategory(p.category) === activeCategory;
                const matchSearch = !searchQuery
                    || normalizeCategory(p.name).includes(searchQuery)
                    || normalizeCategory(p.category).includes(searchQuery)
                    || normalizeCategory(p.sku).includes(searchQuery);
                const matchOffer = !offerOnly || p.isOffer;
                const effPrice = getEffectivePrice(p);
                let matchPrice = true;
                if (activePrice === 'under-30') matchPrice = effPrice < 30;
                else if (activePrice === '30-60') matchPrice = effPrice >= 30 && effPrice <= 60;
                else if (activePrice === 'over-60') matchPrice = effPrice > 60;

                return matchCat && matchSearch && matchOffer && matchPrice;
            });

            if (sortMode === 'price-asc') {
                filtered = [...filtered].sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
            } else if (sortMode === 'price-desc') {
                filtered = [...filtered].sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
            } else if (sortMode === 'offers') {
                filtered = [...filtered].sort((a, b) => (b.isOffer ? 1 : 0) - (a.isOffer ? 1 : 0));
            }

            if (resultsCount) {
                resultsCount.textContent = `Mostrando ${filtered.length} de ${allProducts.length} productos`;
            }

            if (filtered.length === 0) {
                grid.innerHTML = `<div class="empty-section-msg"><span class="material-symbols-outlined">search_off</span><p>No encontramos productos que coincidan con tus filtros.</p></div>`;
                return;
            }

            grid.innerHTML = filtered.map(p => createProductCardHTML(p)).join('');
            attachImageFallbacks(grid);
        }

        applyFilters();
    }

    // ========================
    // Página de Detalle (producto.html)
    // ========================
    function initProductDetailPage(allProducts) {
        const detailRoot = document.getElementById('product-detail-root');
        if (!detailRoot) return;

        const params = new URLSearchParams(window.location.search);
        const requestedId = params.get('id');

        const product = allProducts.find(p => String(p.id) === String(requestedId))
            || allProducts.find(p => p.isOffer)
            || allProducts[0];

        if (!product) {
            detailRoot.innerHTML = `<div class="empty-section-msg"><span class="material-symbols-outlined">inventory_2</span><p>Producto no encontrado.</p><a href="productos.html" class="btn btn-primary">Volver al catálogo</a></div>`;
            return;
        }

        const hasDiscount = product.isOffer && product.discountPrice !== null && product.discountPrice < product.price;
        const pct = hasDiscount ? getDiscountPercent(product.price, product.discountPrice) : 0;
        const displayPrice = hasDiscount ? product.discountPrice : product.price;
        const savings = hasDiscount ? (product.price - product.discountPrice) : 0;

        document.title = `${product.name} | Ferretería Baret`;

        const breadcrumbCurrent = document.getElementById('breadcrumb-product-name');
        if (breadcrumbCurrent) breadcrumbCurrent.textContent = product.name;

        const mainImg = document.getElementById('main-product-img');
        const mainBadge = document.getElementById('detail-offer-badge');
        const thumbsContainer = document.getElementById('detail-thumbs');
        const catEl = document.getElementById('detail-category');
        const skuEl = document.getElementById('detail-sku');
        const titleEl = document.getElementById('detail-title');
        const descEl = document.getElementById('detail-description');
        const priceMainEl = document.getElementById('detail-price-main');
        const priceOldEl = document.getElementById('detail-price-original');
        const savingsEl = document.getElementById('detail-savings-badge');
        const addBtn = document.getElementById('detail-add-btn');
        const waBtn = document.getElementById('detail-wa-btn');
        const qtyMinus = document.getElementById('qty-minus');
        const qtyPlus = document.getElementById('qty-plus');
        const qtyVal = document.getElementById('qty-value');
        const specDl = document.getElementById('detail-specs-dl');
        const includesList = document.getElementById('detail-includes-list');
        const relatedGrid = document.getElementById('related-products-grid');

        if (catEl) catEl.textContent = product.category;
        if (skuEl) skuEl.textContent = `SKU: ${product.sku}`;
        if (titleEl) titleEl.textContent = product.name;
        if (descEl) descEl.textContent = product.description;
        if (priceMainEl) priceMainEl.textContent = `$${displayPrice.toFixed(2)}`;

        if (priceOldEl) {
            if (hasDiscount) {
                priceOldEl.textContent = `$${product.price.toFixed(2)}`;
                priceOldEl.hidden = false;
            } else {
                priceOldEl.hidden = true;
            }
        }

        if (savingsEl) {
            if (hasDiscount && savings > 0) {
                savingsEl.textContent = `Ahorras $${savings.toFixed(2)}`;
                savingsEl.hidden = false;
            } else {
                savingsEl.hidden = true;
            }
        }

        if (mainBadge) {
            if (hasDiscount) {
                mainBadge.textContent = `Oferta${pct > 0 ? ` -${pct}%` : ''}`;
                mainBadge.hidden = false;
            } else if (product.isOffer) {
                mainBadge.textContent = 'Oferta';
                mainBadge.hidden = false;
            } else {
                mainBadge.hidden = true;
            }
        }

        // Imagen principal y galería
        const gallery = (product.gallery && product.gallery.length > 0)
            ? product.gallery.map(safeUrl).filter(Boolean)
            : (product.image ? [product.image] : []);

        if (mainImg) {
            if (gallery.length > 0) {
                mainImg.src = gallery[0];
                mainImg.alt = product.name;
                mainImg.addEventListener('error', () => {
                    mainImg.parentElement.innerHTML = `<div class="placeholder-img"><i class="fa-solid ${esc(product.icon)}"></i></div>`;
                }, { once: true });
            } else {
                mainImg.parentElement.innerHTML = `<div class="placeholder-img"><i class="fa-solid ${esc(product.icon)}"></i></div>`;
            }
        }

        if (thumbsContainer) {
            if (gallery.length > 1) {
                thumbsContainer.hidden = false;
                thumbsContainer.textContent = '';
                gallery.forEach((src, idx) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = `thumb-btn${idx === 0 ? ' active' : ''}`;
                    btn.setAttribute('aria-pressed', String(idx === 0));
                    const img = document.createElement('img');
                    img.src = src;
                    img.alt = `${product.name} vista ${idx + 1}`;
                    btn.appendChild(img);
                    btn.addEventListener('click', () => {
                        if (mainImg) mainImg.src = src;
                        thumbsContainer.querySelectorAll('.thumb-btn').forEach(b => {
                            b.classList.remove('active');
                            b.setAttribute('aria-pressed', 'false');
                        });
                        btn.classList.add('active');
                        btn.setAttribute('aria-pressed', 'true');
                    });
                    thumbsContainer.appendChild(btn);
                });
            } else {
                thumbsContainer.hidden = true;
            }
        }

        // Cantidad y botones
        let qty = 1;
        function updateQtyUI() {
            if (qtyVal) qtyVal.textContent = String(qty);
            if (addBtn) {
                addBtn.setAttribute('data-name', product.name);
                addBtn.setAttribute('data-price', displayPrice.toFixed(2));
                addBtn.setAttribute('data-qty', String(qty));
            }
            if (waBtn) {
                const msg = `Hola Ferretería Baret, quiero cotizar ${qty}x ${product.name} (SKU: ${product.sku}) - $${(displayPrice * qty).toFixed(2)}`;
                waBtn.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
            }
        }
        updateQtyUI();

        if (qtyMinus) qtyMinus.addEventListener('click', () => { if (qty > 1) { qty -= 1; updateQtyUI(); } });
        if (qtyPlus) qtyPlus.addEventListener('click', () => { if (qty < 99) { qty += 1; updateQtyUI(); } });

        // Pestañas de especificaciones
        const specTabs = document.querySelectorAll('.spec-tab');
        const specPanels = document.querySelectorAll('.spec-panel');
        specTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                specTabs.forEach(t => {
                    t.classList.remove('active');
                    t.setAttribute('aria-selected', 'false');
                });
                specPanels.forEach(p => { p.hidden = true; });
                tab.classList.add('active');
                tab.setAttribute('aria-selected', 'true');
                const panel = document.getElementById(tab.getAttribute('aria-controls'));
                if (panel) panel.hidden = false;
            });
        });

        if (specDl && Array.isArray(product.specs)) {
            specDl.innerHTML = product.specs.map(([k, v]) => `
                <div class="spec-row">
                    <dt>${esc(k)}</dt>
                    <dd>${esc(v)}</dd>
                </div>
            `).join('');
        }

        if (includesList && Array.isArray(product.includes)) {
            includesList.innerHTML = product.includes.map(item => `
                <li style="display:flex; align-items:center; gap:8px; padding:6px 0;">
                    <span class="material-symbols-outlined text-success" style="font-size:19px;" aria-hidden="true">check_circle</span>
                    <span>${esc(item)}</span>
                </li>
            `).join('');
        }

        if (relatedGrid) {
            const related = allProducts.filter(p => String(p.id) !== String(product.id)).slice(0, 3);
            relatedGrid.innerHTML = related.map(p => createProductCardHTML(p, true)).join('');
            attachImageFallbacks(relatedGrid);
        }
    }

    // ========================
    // Marcas (Supabase -> localStorage)
    // ========================
    async function renderBrands() {
        const container = document.getElementById('brands-container');
        const section = document.getElementById('marcas');
        if (!container) return;

        let brands = [];
        if (window.supabaseClient) {
            try {
                const { data, error } = await window.supabaseClient
                    .from('marcas')
                    .select('*')
                    .order('created_at', { ascending: false });
                if (!error && Array.isArray(data) && data.length > 0) {
                    brands = data.map(b => ({ name: b.nombre, logo: safeUrl(b.logo) }));
                }
            } catch (_) {
                brands = [];
            }
        }

        if (brands.length === 0) {
            try {
                const localBrands = JSON.parse(localStorage.getItem('ferreteria_marcas'));
                if (Array.isArray(localBrands)) {
                    brands = localBrands.map(b => ({ name: b.name, logo: safeUrl(b.logo) }));
                }
            } catch (_) {
                brands = [];
            }
        }

        if (brands.length === 0) {
            if (section) section.style.display = 'none';
            return;
        }

        if (section) section.style.display = '';
        container.innerHTML = brands.map(brand => {
            const logoHTML = brand.logo
                ? `<img src="${esc(brand.logo)}" alt="Logo ${esc(brand.name)}" loading="lazy">`
                : `<i class="fa-solid fa-industry" aria-hidden="true"></i>`;
            return `
                <div class="brand-card">
                    ${logoHTML}
                    <span class="brand-name">${esc(brand.name)}</span>
                </div>
            `;
        }).join('');

        container.querySelectorAll('img').forEach(img => {
            img.addEventListener('error', () => {
                const fallback = document.createElement('i');
                fallback.className = 'fa-solid fa-industry';
                img.replaceWith(fallback);
            }, { once: true });
        });
    }

    // ========================
    // Formulario de Presupuesto (servicios.html)
    // ========================
    const formPresupuesto = document.getElementById('form-presupuesto');
    if (formPresupuesto) {
        formPresupuesto.addEventListener('submit', (e) => {
            e.preventDefault();
            const nombre = sanitizeText(document.getElementById('pres-nombre').value, 100);
            const telefono = sanitizeText(document.getElementById('pres-telefono').value, 30);
            const servicio = sanitizeText(document.getElementById('pres-servicio').value, 80);
            const detalles = sanitizeText(document.getElementById('pres-detalles').value, 1000);

            if (!nombre || !telefono || !detalles) {
                showToast('Por favor, completa todos los campos requeridos', true);
                return;
            }

            let mensaje = `*Solicitud de Presupuesto - Ferretería Baret*\n\n`;
            mensaje += `*Nombre:* ${nombre}\n`;
            mensaje += `*Teléfono:* ${telefono}\n`;
            mensaje += `*Servicio de Interés:* ${servicio}\n\n`;
            mensaje += `*Detalles / Materiales a cotizar:*\n${detalles}\n`;

            window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(mensaje)}`, '_blank', 'noopener,noreferrer');
            formPresupuesto.reset();
            showToast('¡Solicitud de presupuesto enviada!');
        });
    }

    // ========================
    // Inicializar
    // ========================
    if (cartCountEl) cartCountEl.textContent = String(getCartTotalCount());
    renderCart();
    renderBrands();

    loadAllProducts().then(({ products, allProducts }) => {
        renderOfertas(products);
        renderRecomendados(products);
        initCatalogPage(allProducts);
        initProductDetailPage(allProducts);
    });
});
