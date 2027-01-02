/**
 * ============================================================================
 * ELECTROFRÍO V2 - GOOGLE ANALYTICS 4 (GA4) TELEMETRY ENGINE
 * ============================================================================
 * Motor centralizado en el App Shell (index.html) para aplicaciones con
 * arquitectura de pestañas/iframes.
 *
 * - ID de medición: G-HDEMWY8T7C (vinculado a Firebase project electrofriov2)
 * - Virtual page_views por módulo (/modulos/<modulo> y /login)
 * - Tiempo activo real por módulo (pausa al ocultar pestaña, flush con beacon)
 * - Eventos de negocio (auditoría, fichajes GPS, órdenes, planillas, PDF/Excel)
 * - Diagnóstico de mejoras (errores JS en shell e iframes, tiempos de carga, offline)
 * - Privacidad: cero PII (sin nombres, correos, teléfonos ni direcciones)
 * - Protección local: no contamina datos reales desde localhost salvo ?ga_debug=1
 * ============================================================================
 */
(function () {
    if (window.ElectroFrioAnalytics) return;

    const MEASUREMENT_ID = 'G-HDEMWY8T7C';
    const APP_NAME = 'ElectroFrio V2';
    const APP_VERSION = '2.3';
    const MAX_ERRORS_PER_SESSION = 15;
    const MIN_ENGAGEMENT_SECONDS = 2;
    const MAX_ENGAGEMENT_SECONDS = 7200;

    // Catálogo de módulos del sistema para URLs virtuales y agrupación mensual
    const MODULE_META = {
        dashboard:          { slug: 'dashboard',           title: 'Dashboard',                     group: 'general' },
        fichajes:           { slug: 'fichajes',            title: 'Fichajes',                      group: 'operaciones' },
        ordenes:            { slug: 'ordenes',             title: 'Órdenes de Trabajo',            group: 'operaciones' },
        database:           { slug: 'planillas',           title: 'Planillas de Trabajo',          group: 'operaciones' },
        planillas:          { slug: 'planillas',           title: 'Planillas de Trabajo',          group: 'operaciones' },
        tareas:             { slug: 'tareas',              title: 'Tareas',                        group: 'operaciones' },
        auditoria:          { slug: 'panel-administrativo', title: 'Panel Administrativo',         group: 'operaciones' },
        paneladministrativo:{ slug: 'panel-administrativo', title: 'Panel Administrativo',         group: 'operaciones' },
        crm:                { slug: 'crm',                 title: 'CRM Clientes',                  group: 'comercial' },
        presupuesto:        { slug: 'presupuestos',        title: 'Presupuestos',                  group: 'comercial' },
        presupuestos:       { slug: 'presupuestos',        title: 'Presupuestos',                  group: 'comercial' },
        simulador:          { slug: 'simulador',           title: 'Simulador de Financiación',     group: 'comercial' },
        cobros:             { slug: 'cobros',              title: 'Cobranza',                      group: 'comercial' },
        marketing:          { slug: 'marketing',           title: 'Marketing y Redes',             group: 'comercial' },
        calendario:         { slug: 'calendario',          title: 'Calendario',                    group: 'logistica' },
        mapa:               { slug: 'mapa',                title: 'Mapa Técnicos',                 group: 'logistica' },
        vehiculos:          { slug: 'vehiculos',           title: 'Vehículos',                     group: 'logistica' },
        herramientas:       { slug: 'herramientas',        title: 'Herramientas',                  group: 'logistica' },
        jornales:           { slug: 'jornales',            title: 'Jornales',                      group: 'finanzas' },
        registros:          { slug: 'registros',           title: 'Registro y Auditoría',          group: 'finanzas' },
        reportes:           { slug: 'reportes',            title: 'Reportes y Métricas',           group: 'finanzas' },
        colaboradores:      { slug: 'colaboradores',       title: 'Colaboradores',                 group: 'base_datos' },
        clientes:           { slug: 'clientes',            title: 'Clientes',                      group: 'base_datos' },
        equipos:            { slug: 'equipos',             title: 'Equipos',                       group: 'base_datos' },
        materiales:         { slug: 'materiales',          title: 'Materiales',                    group: 'base_datos' },
        manodeobra:         { slug: 'mano-de-obra',        title: 'Mano de Obra',                  group: 'base_datos' },
        importaciones:      { slug: 'importaciones',       title: 'Historial Importaciones',       group: 'base_datos' },
        proveedores:        { slug: 'proveedores',         title: 'Proveedores',                   group: 'base_datos' },
        informes:           { slug: 'informes',            title: 'Generador de Informes',         group: 'utilidades' },
        diagnostico:        { slug: 'diagnostico',         title: 'Diagnóstico de Equipos',        group: 'utilidades' },
        'analizador-precios': { slug: 'analizador-precios', title: 'Analizador de Precios',        group: 'utilidades' },
        biblioteca:         { slug: 'biblioteca',          title: 'Biblioteca Técnica',            group: 'utilidades' },
        constancia:         { slug: 'constancia',          title: 'Constancia Electrodomésticos',  group: 'utilidades' },
        configuracion:      { slug: 'configuracion',       title: 'Configuración',                 group: 'utilidades' }
    };

    // Estado interno del motor
    let initialized = false;
    let enabled = false;
    let debugMode = false;
    let currentScreenKey = null; // ej. 'login' o 'planillas'
    let activeModuleMeta = null;
    let activeAccumulatedMs = 0;
    let activeSegmentStartMs = null;
    let lastUserId = null;
    let lastUserRole = null;
    let errorCountThisSession = 0;
    const seenErrorKeys = new Set();
    const seenAuditIds = new Set();
    const instrumentedIframes = new WeakSet();
    const debugLog = [];

    // ------------------------------------------------------------------------
    // UTILIDADES
    // ------------------------------------------------------------------------
    function isLocalDevHost() {
        try {
            if (window.location.protocol === 'file:') return true;
            const host = (window.location.hostname || '').toLowerCase();
            if (!host || host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]' || host === '0.0.0.0') {
                return true;
            }
            if (/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(host)) return true;
            return false;
        } catch (e) {
            return true;
        }
    }

    function detectDebugFlag() {
        try {
            const params = new URLSearchParams(window.location.search || '');
            if (params.get('ga_debug') === '1') {
                localStorage.setItem('electrofrio_ga_debug', 'true');
                return true;
            }
            if (params.get('ga_debug') === '0') {
                localStorage.removeItem('electrofrio_ga_debug');
                return false;
            }
            return localStorage.getItem('electrofrio_ga_debug') === 'true';
        } catch (e) {
            return false;
        }
    }

    function getDeviceType() {
        const w = window.innerWidth || screen.width || 1024;
        if (w <= 768) return 'mobile';
        if (w <= 1024) return 'tablet';
        return 'desktop';
    }

    function getDisplayMode() {
        try {
            const standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
                window.navigator.standalone === true;
            return standalone ? 'pwa_standalone' : 'browser';
        } catch (e) {
            return 'browser';
        }
    }

    function getUserRoleNormalized() {
        try {
            const isLogged = localStorage.getItem('electrofrio_session') === 'true';
            if (!isLogged) return 'anonimo';
            const role = (localStorage.getItem('electrofrio_role') || 'Colaborador').trim().toLowerCase();
            const isPremium = localStorage.getItem('electrofrio_premium') === 'true';
            if (role === 'administrador') return 'administrador';
            if (isPremium) return 'colaborador_premium';
            return 'colaborador';
        } catch (e) {
            return 'anonimo';
        }
    }

    function getThemePref() {
        try {
            return localStorage.getItem('electrofrio_theme') === 'light' ? 'light' : 'dark';
        } catch (e) {
            return 'dark';
        }
    }

    function sanitizeEventName(name) {
        let clean = String(name || 'custom_event')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/[^a-z0-9_]+/g, '_')
            .replace(/^_+|_+$/g, '');
        if (!clean || !/^[a-z]/.test(clean)) clean = 'ev_' + clean;
        return clean.slice(0, 40);
    }

    function sanitizeParamValue(val) {
        if (val === null || val === undefined) return undefined;
        if (typeof val === 'number') return Number.isFinite(val) ? val : undefined;
        if (typeof val === 'boolean') return val;
        // Eliminar posibles emails o teléfonos largos por precaución (no PII)
        return String(val)
            .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted]')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 100);
    }

    function sanitizeParams(raw) {
        const out = {};
        if (!raw || typeof raw !== 'object') return out;
        Object.keys(raw).forEach(k => {
            const key = sanitizeEventName(k);
            const val = sanitizeParamValue(raw[k]);
            if (val !== undefined && val !== '') out[key] = val;
        });
        return out;
    }

    function getModuleMeta(moduleName) {
        const key = String(moduleName || 'dashboard').trim().toLowerCase();
        if (MODULE_META[key]) return MODULE_META[key];
        const slug = key.replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'otro';
        return { slug, title: moduleName || 'Módulo', group: 'otros' };
    }

    function pushDebugRecord(type, name, params) {
        if (debugLog.length >= 100) debugLog.shift();
        debugLog.push({
            at: new Date().toISOString(),
            sent: enabled,
            type,
            name,
            params
        });
        if (debugMode && typeof console !== 'undefined' && console.debug) {
            console.debug('[ElectroFrío GA4]', enabled ? 'SENT' : 'LOCAL_SKIP', type, name, params);
        }
    }

    // ------------------------------------------------------------------------
    // INICIALIZACIÓN DE GTAG.JS
    // ------------------------------------------------------------------------
    function init() {
        if (initialized) return;
        initialized = true;

        debugMode = detectDebugFlag();
        const isLocal = isLocalDevHost();
        // En producción siempre activo; en localhost solo si el usuario activó ?ga_debug=1
        enabled = !isLocal || debugMode;

        window.dataLayer = window.dataLayer || [];
        if (typeof window.gtag !== 'function') {
            window.gtag = function () {
                window.dataLayer.push(arguments);
            };
        }

        if (enabled) {
            // Cargar script oficial gtag.js de forma asíncrona (no bloquea ni rompe offline)
            const existingScript = document.querySelector('script[src*="googletagmanager.com/gtag/js"]');
            if (!existingScript) {
                const s = document.createElement('script');
                s.async = true;
                s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(MEASUREMENT_ID);
                s.onerror = function () {
                    // Modo offline o bloqueador: degradación silenciosa
                };
                document.head.appendChild(s);
            }

            window.gtag('js', new Date());
            const configOpts = {
                send_page_view: false,
                anonymize_ip: true,
                app_name: APP_NAME,
                app_version: APP_VERSION
            };
            if (debugMode) configOpts.debug_mode = true;
            window.gtag('config', MEASUREMENT_ID, configOpts);
        }

        syncUserContext();
        setupLifecycleListeners();
    }

    function sendGtagEvent(eventName, params, extraOpts) {
        const cleanName = sanitizeEventName(eventName);
        const base = {
            user_role: getUserRoleNormalized(),
            device_type: getDeviceType()
        };
        const merged = Object.assign(base, sanitizeParams(params));
        if (debugMode) merged.debug_mode = true;
        if (extraOpts && extraOpts.beacon) merged.transport_type = 'beacon';

        pushDebugRecord('event', cleanName, merged);
        if (enabled && typeof window.gtag === 'function') {
            try {
                window.gtag('event', cleanName, merged);
            } catch (e) {}
        }
    }

    // ------------------------------------------------------------------------
    // CONTEXTO DE USUARIO (SIN PII)
    // ------------------------------------------------------------------------
    function syncUserContext(uidOverride) {
        let uid = uidOverride;
        if (uid === undefined) {
            try {
                uid = localStorage.getItem('electrofrio_session') === 'true'
                    ? (localStorage.getItem('electrofrio_uid') || null)
                    : null;
            } catch (e) {
                uid = null;
            }
        }
        const role = getUserRoleNormalized();
        const props = {
            user_role: role,
            device_type: getDeviceType(),
            display_mode: getDisplayMode(),
            theme_pref: getThemePref(),
            app_version: APP_VERSION
        };

        if (enabled && typeof window.gtag === 'function') {
            try {
                if (uid !== lastUserId) {
                    window.gtag('set', { user_id: uid || null });
                    lastUserId = uid || null;
                }
                window.gtag('set', 'user_properties', props);
            } catch (e) {}
        }
        lastUserRole = role;
        pushDebugRecord('user_context', role, Object.assign({ has_uid: !!uid }, props));
    }

    // ------------------------------------------------------------------------
    // CONTROL DE TIEMPO ACTIVO EN MÓDULO
    // ------------------------------------------------------------------------
    function pauseActiveTimer() {
        if (activeSegmentStartMs !== null) {
            const elapsed = Date.now() - activeSegmentStartMs;
            if (elapsed > 0) activeAccumulatedMs += elapsed;
            activeSegmentStartMs = null;
        }
    }

    function resumeActiveTimer() {
        if (activeModuleMeta && !document.hidden && activeSegmentStartMs === null) {
            activeSegmentStartMs = Date.now();
        }
    }

    function flushModuleEngagement(useBeacon) {
        pauseActiveTimer();
        if (!activeModuleMeta) {
            activeAccumulatedMs = 0;
            return;
        }
        const seconds = Math.round(activeAccumulatedMs / 1000);
        const mod = activeModuleMeta;
        activeAccumulatedMs = 0;

        if (seconds >= MIN_ENGAGEMENT_SECONDS) {
            sendGtagEvent('module_time_spent', {
                module_name: mod.slug,
                module_group: mod.group,
                duration_seconds: Math.min(seconds, MAX_ENGAGEMENT_SECONDS)
            }, { beacon: !!useBeacon });
        }
    }

    function setupLifecycleListeners() {
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                pauseActiveTimer();
            } else {
                resumeActiveTimer();
            }
        });

        window.addEventListener('pagehide', () => {
            flushModuleEngagement(true);
        });

        window.addEventListener('offline', () => {
            sendGtagEvent('network_status', {
                status: 'offline',
                module_name: activeModuleMeta ? activeModuleMeta.slug : (currentScreenKey || 'app')
            });
        });

        window.addEventListener('online', () => {
            sendGtagEvent('network_status', {
                status: 'online',
                module_name: activeModuleMeta ? activeModuleMeta.slug : (currentScreenKey || 'app')
            });
        });

        // Captura de errores JS globales en el App Shell
        window.addEventListener('error', (event) => {
            const msg = (event && (event.message || (event.error && event.error.message))) || 'Error desconocido';
            trackError('app_shell', 'runtime', msg);
        });

        window.addEventListener('unhandledrejection', (event) => {
            const reason = event ? event.reason : '';
            const msg = (reason && reason.message) ? reason.message : String(reason || 'Promise rechazada');
            trackError('app_shell', 'promise', msg);
        });
    }

    // ------------------------------------------------------------------------
    // PANTALLAS / NAVEGACIÓN VIRTUAL
    // ------------------------------------------------------------------------
    function trackLoginView() {
        flushModuleEngagement(false);
        activeModuleMeta = null;
        if (currentScreenKey === 'login') return;
        currentScreenKey = 'login';

        syncUserContext(null);

        const path = '/login';
        const origin = (window.location && window.location.origin && window.location.origin !== 'null')
            ? window.location.origin
            : 'https://sistema.electrofriolr.com.ar';

        sendGtagEvent('page_view', {
            page_title: 'ElectroFrío - Inicio de Sesión',
            page_path: path,
            page_location: origin + path,
            module_name: 'login',
            module_group: 'auth'
        });
    }

    function trackModuleView(moduleName, navSource) {
        const meta = getModuleMeta(moduleName);
        if (currentScreenKey === meta.slug) {
            resumeActiveTimer();
            return;
        }

        flushModuleEngagement(false);

        currentScreenKey = meta.slug;
        activeModuleMeta = meta;
        activeAccumulatedMs = 0;
        activeSegmentStartMs = document.hidden ? null : Date.now();

        syncUserContext();

        const path = '/modulos/' + meta.slug;
        const origin = (window.location && window.location.origin && window.location.origin !== 'null')
            ? window.location.origin
            : 'https://sistema.electrofriolr.com.ar';

        sendGtagEvent('page_view', {
            page_title: 'ElectroFrío - ' + meta.title,
            page_path: path,
            page_location: origin + path,
            module_name: meta.slug,
            module_group: meta.group,
            nav_source: navSource || 'app_shell'
        });
    }

    // ------------------------------------------------------------------------
    // INSTRUMENTACIÓN DE IFRAMES (TIEMPOS DE CARGA + ERRORES JS)
    // ------------------------------------------------------------------------
    function attachIframeTelemetry(iframe, moduleName, loadStartMs) {
        if (!iframe || instrumentedIframes.has(iframe)) return;
        instrumentedIframes.add(iframe);

        const meta = getModuleMeta(moduleName);

        const wireIframeWindow = () => {
            if (typeof loadStartMs === 'number' && loadStartMs > 0) {
                const loadMs = Math.round(Date.now() - loadStartMs);
                if (loadMs >= 0 && loadMs < 60000) {
                    sendGtagEvent('module_load_time', {
                        module_name: meta.slug,
                        module_group: meta.group,
                        load_ms: loadMs
                    });
                }
            }
            try {
                const win = iframe.contentWindow;
                if (!win || win.__efAnalyticsWired) return;
                win.__efAnalyticsWired = true;

                win.addEventListener('error', (ev) => {
                    const msg = (ev && (ev.message || (ev.error && ev.error.message))) || 'Error en módulo';
                    trackError(meta.slug, 'runtime', msg);
                });
                win.addEventListener('unhandledrejection', (ev) => {
                    const reason = ev ? ev.reason : '';
                    const msg = (reason && reason.message) ? reason.message : String(reason || 'Promise rechazada');
                    trackError(meta.slug, 'promise', msg);
                });
            } catch (e) {
                // Si por algún motivo no es same-origin, ignorar sin romper
            }
        };

        try {
            if (iframe.contentDocument && iframe.contentDocument.readyState === 'complete' && iframe.getAttribute('src')) {
                wireIframeWindow();
            } else {
                iframe.addEventListener('load', wireIframeWindow, { once: true });
            }
        } catch (e) {
            iframe.addEventListener('load', wireIframeWindow, { once: true });
        }
    }

    // ------------------------------------------------------------------------
    // EVENTOS DE AUTENTICACIÓN, NEGOCIO Y DIAGNÓSTICO
    // ------------------------------------------------------------------------
    function trackLogin(method, uid) {
        syncUserContext(uid);
        sendGtagEvent('login', {
            method: method || 'password'
        });
    }

    function trackLoginError(errorCode) {
        sendGtagEvent('login_error', {
            error_code: errorCode || 'unknown'
        });
    }

    function trackLogout() {
        flushModuleEngagement(false);
        sendGtagEvent('logout', {});
        currentScreenKey = null;
        activeModuleMeta = null;
        syncUserContext(null);
    }

    function trackError(moduleName, errorType, message) {
        if (errorCountThisSession >= MAX_ERRORS_PER_SESSION) return;
        const cleanMsg = sanitizeParamValue(message) || 'unknown_error';
        const modSlug = getModuleMeta(moduleName).slug;
        const dedupKey = modSlug + '|' + errorType + '|' + cleanMsg.slice(0, 60);
        if (seenErrorKeys.has(dedupKey)) return;
        seenErrorKeys.add(dedupKey);
        errorCountThisSession++;

        sendGtagEvent('js_error', {
            module_name: modSlug,
            error_type: errorType || 'runtime',
            error_message: cleanMsg.slice(0, 95)
        });
    }

    // Mapeo automático de acciones de ElectroFrioAudit a eventos GA4 legibles
    function trackAuditEntry(entry) {
        if (!entry || typeof entry !== 'object') return;
        if (entry.id) {
            if (seenAuditIds.has(entry.id)) return;
            seenAuditIds.add(entry.id);
            if (seenAuditIds.size > 300) {
                const first = seenAuditIds.values().next().value;
                seenAuditIds.delete(first);
            }
        }

        const modMeta = getModuleMeta(entry.modulo);
        const accion = sanitizeEventName(entry.accion || 'accion');
        const entidadTipo = sanitizeEventName(entry.entidadTipo || modMeta.slug);

        // Evento universal (ideal para tablas cruzadas módulo × acción en GA4)
        sendGtagEvent('app_action', {
            module_name: modMeta.slug,
            module_group: modMeta.group,
            action_type: accion,
            entity_type: entidadTipo,
            has_reason: Boolean(entry.motivoCategoria || entry.motivoDetalle)
        });

        // Eventos semánticos de negocio clave para lectura directa en Reportes GA4
        const m = modMeta.slug;
        if (m === 'planillas') {
            const isDraft = /borrador/i.test(String(entry.resumen || ''));
            if (accion === 'creacion') sendGtagEvent('planilla_creada', { planilla_status: isDraft ? 'borrador' : 'enviada' });
            else if (accion === 'edicion') sendGtagEvent('planilla_editada', { planilla_status: isDraft ? 'borrador' : 'enviada' });
            else if (accion === 'eliminacion' || accion === 'anulacion') sendGtagEvent('planilla_anulada', { action_type: accion });
        } else if (m === 'ordenes') {
            if (accion === 'creacion') sendGtagEvent('orden_creada', {});
            else if (accion === 'edicion') sendGtagEvent('orden_editada', {});
            else if (accion === 'anulacion' || accion === 'eliminacion') sendGtagEvent('orden_anulada', { action_type: accion });
        } else if (m === 'clientes') {
            if (accion === 'creacion') sendGtagEvent('cliente_creado', {});
            else if (accion === 'edicion') sendGtagEvent('cliente_editado', { entity_type: entidadTipo });
            else if (accion === 'eliminacion') sendGtagEvent('cliente_eliminado', {});
        } else if (m === 'presupuestos') {
            if (accion === 'creacion') sendGtagEvent('presupuesto_creado', {});
            else if (accion === 'edicion') sendGtagEvent('presupuesto_editado', {});
        } else if (m === 'cobros' && accion === 'creacion') {
            sendGtagEvent('cobro_registrado', { entity_type: entidadTipo });
        } else if (m === 'equipos' && accion === 'creacion') {
            sendGtagEvent('equipo_creado', {});
        } else if (m === 'informes' && accion === 'creacion') {
            sendGtagEvent('informe_creado', {});
        } else if (m === 'tareas' && accion === 'creacion') {
            sendGtagEvent('tarea_creada', {});
        } else if (m === 'fichajes' && (accion === 'creacion' || accion === 'edicion')) {
            sendGtagEvent('fichaje_manual_admin', { action_type: accion });
        }
    }

    function trackBusMessage(data) {
        if (!data || typeof data !== 'object' || !data.type) return;

        switch (data.type) {
            case 'ANALYTICS_EVENT':
                if (data.eventName) {
                    sendGtagEvent(data.eventName, data.params || {});
                }
                break;

            case 'AUDIT_LOG_UPDATED':
                if (data.entry) trackAuditEntry(data.entry);
                break;

            case 'FICHAJE_UPDATED':
                // Solo fichajes en vivo (entrada/salida) traen fichajeType; los manuales van por AUDIT_LOG_UPDATED
                if (data.fichajeType) {
                    sendGtagEvent('fichaje_registrado', {
                        tipo: sanitizeEventName(data.fichajeType),
                        gps_verificado: Boolean(data.gpsVerified)
                    });
                }
                break;

            case 'ORDER_COMPLETED':
                sendGtagEvent('orden_completada', {});
                break;

            case 'OPEN_PLANILLA_FOR_ORDER':
                sendGtagEvent('planilla_desde_orden', {});
                break;

            default:
                break;
        }
    }

    // ------------------------------------------------------------------------
    // API PÚBLICA
    // ------------------------------------------------------------------------
    window.ElectroFrioAnalytics = {
        MEASUREMENT_ID,
        init,
        isEnabled: () => enabled,
        isDebugMode: () => debugMode,
        syncUserContext,
        trackLoginView,
        trackModuleView,
        trackLogin,
        trackLoginError,
        trackLogout,
        trackEvent: (name, params) => sendGtagEvent(name, params),
        trackError,
        trackAuditEntry,
        trackBusMessage,
        attachIframeTelemetry,
        flushEngagement: () => flushModuleEngagement(false),
        getDebugLog: () => debugLog.slice()
    };

    init();
})();
