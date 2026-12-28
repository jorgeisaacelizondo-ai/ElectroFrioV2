/**
 * ============================================================================
 * ELECTROFRÍO V2 - SISTEMA INTEGRAL DE REGISTRO, AUDITORÍA Y ANULACIONES
 * ============================================================================
 * Motor compartido, autocontenido (CSS + UI + Firestore + localStorage + Bus)
 * Compatible con Modo Oscuro, Modo Claro, Mobile-First y Modo Seguro.
 * ============================================================================
 */
(function () {
    if (window.ElectroFrioAudit) return;

    const STORAGE_KEY = 'electrofrio_audit_log';
    const FIRESTORE_COLLECTION = 'registro_auditoria';
    const ADMIN_PIN = '123';
    const MAX_LOCAL_ENTRIES = 350;

    // ------------------------------------------------------------------------
    // 1. CATÁLOGO DE MÓDULOS Y MOTIVOS PREDEFINIDOS
    // ------------------------------------------------------------------------
    const MODULES = {
        ordenes: {
            key: 'ordenes',
            label: 'Órdenes de Trabajo',
            shortLabel: 'Órdenes',
            icon: '📋',
            collection: 'ordenes',
            localStorageKey: 'electrofrio_workorders',
            broadcastEvent: 'ORDER_UPDATED',
            motivos: [
                'Cancelado por el cliente',
                'Carga duplicada',
                'Error de datos / dirección',
                'Trabajo no realizado',
                'Reprogramado en otra orden',
                'Prueba del sistema',
                'Otro motivo'
            ]
        },
        planillas: {
            key: 'planillas',
            label: 'Planillas de Trabajo (PDT)',
            shortLabel: 'Planillas PDT',
            icon: '📄',
            collection: 'planillas',
            localStorageKey: 'electrofrio_worksheets',
            broadcastEvent: 'PLANILLA_UPDATED',
            motivos: [
                'Planilla duplicada',
                'Error en datos / importes',
                'Trabajo anulado por cliente',
                'Reemplazada por nueva PDT',
                'Carga de prueba',
                'Otro motivo'
            ]
        },
        fichajes: {
            key: 'fichajes',
            label: 'Fichajes y Asistencia',
            shortLabel: 'Fichajes',
            icon: '⏱️',
            collection: 'fichajes',
            localStorageKey: 'electrofrio_fichajes',
            broadcastEvent: 'FICHAJE_UPDATED',
            motivos: [
                'Fichaje duplicado por error',
                'Error de horario / técnico',
                'Fichaje accidental fuera de turno',
                'Corrección administrativa',
                'Prueba de GPS / sistema',
                'Otro motivo'
            ]
        },
        clientes: {
            key: 'clientes',
            label: 'Clientes',
            shortLabel: 'Clientes',
            icon: '👥',
            collection: 'clientes',
            localStorageKey: 'electrofrio_clients',
            broadcastEvent: 'CLIENT_UPDATED',
            motivos: [
                'Cliente duplicado',
                'Datos incorrectos / incompletos',
                'Solicitud de baja',
                'Registro de prueba',
                'Otro motivo'
            ]
        },
        cobros: {
            key: 'cobros',
            label: 'Cobranza y Ctas. Ctes.',
            shortLabel: 'Cobranza',
            icon: '💰',
            collection: 'cobros_movimientos',
            localStorageKey: 'electrofrio_cobros_movs',
            broadcastEvent: 'COBROS_UPDATED',
            motivos: [
                'Movimiento duplicado',
                'Error de importe / concepto',
                'Pago rechazado o revertido',
                'Bonificación / nota de crédito',
                'Error de cliente asignado',
                'Otro motivo'
            ]
        },
        presupuestos: {
            key: 'presupuestos',
            label: 'Presupuestos',
            shortLabel: 'Presupuestos',
            icon: '🧾',
            collection: 'presupuestos',
            localStorageKey: 'electrofrio_presupuestos',
            broadcastEvent: 'PRESUPUESTO_UPDATED',
            motivos: [
                'Rechazado por el cliente',
                'Presupuesto vencido',
                'Reemplazado por nueva versión',
                'Error de precios / ítems',
                'Carga duplicada',
                'Otro motivo'
            ]
        },
        paneladministrativo: {
            key: 'paneladministrativo',
            label: 'Panel Administrativo',
            shortLabel: 'Panel Admin',
            icon: '🛡️',
            collection: 'planillas',
            localStorageKey: 'electrofrio_worksheets',
            broadcastEvent: 'PLANILLA_UPDATED',
            motivos: [
                'Corrección administrativa',
                'Reorganización de broches',
                'Cambio de estado por cliente',
                'Otro motivo'
            ]
        },
        crm: {
            key: 'crm',
            label: 'CRM Clientes y Prospectos',
            shortLabel: 'CRM',
            icon: '🎯',
            collection: 'clientes',
            localStorageKey: 'electrofrio_clients',
            broadcastEvent: 'CLIENT_UPDATED',
            motivos: [
                'Contacto duplicado',
                'Prospecto descartado / sin respuesta',
                'Datos erróneos',
                'Registro de prueba',
                'Otro motivo'
            ]
        },
        tareas: {
            key: 'tareas',
            label: 'Tareas',
            shortLabel: 'Tareas',
            icon: '✅',
            collection: 'tareas',
            localStorageKey: 'electrofrio_tareas',
            broadcastEvent: 'TAREA_UPDATED',
            motivos: [
                'Tarea duplicada',
                'Tarea cancelada / ya no aplica',
                'Error de asignación',
                'Otro motivo'
            ]
        },
        colaboradores: {
            key: 'colaboradores',
            label: 'Colaboradores',
            shortLabel: 'Colaboradores',
            icon: '👷',
            collection: 'usuarios',
            localStorageKey: 'electrofrio_collaborators',
            broadcastEvent: 'COLLABORATOR_UPDATED',
            motivos: [
                'Baja de personal',
                'Usuario duplicado',
                'Cuenta de prueba',
                'Otro motivo'
            ]
        },
        equipos: {
            key: 'equipos',
            label: 'Equipos',
            shortLabel: 'Equipos',
            icon: '❄️',
            collection: 'equipos',
            localStorageKey: 'electrofrio_equipos',
            broadcastEvent: 'EQUIPO_UPDATED',
            motivos: [
                'Equipo duplicado en catálogo',
                'Modelo discontinuado / erróneo',
                'Registro de prueba',
                'Otro motivo'
            ]
        },
        materiales: {
            key: 'materiales',
            label: 'Materiales e Insumos',
            shortLabel: 'Materiales',
            icon: '📦',
            collection: 'materiales',
            localStorageKey: 'electrofrio_materiales',
            broadcastEvent: 'MATERIAL_UPDATED',
            motivos: [
                'Ítem duplicado',
                'Insumo discontinuado',
                'Reemplazo masivo de lista de precios',
                'Error de carga',
                'Otro motivo'
            ]
        },
        manodeobra: {
            key: 'manodeobra',
            label: 'Mano de Obra',
            shortLabel: 'Mano de Obra',
            icon: '🔧',
            collection: 'mano_obra',
            localStorageKey: 'electrofrio_mano_obra',
            broadcastEvent: 'MANO_OBRA_UPDATED',
            motivos: [
                'Servicio duplicado',
                'Tarifa discontinuada',
                'Actualización masiva de tarifario',
                'Error de carga',
                'Otro motivo'
            ]
        },
        informes: {
            key: 'informes',
            label: 'Generador de Informes',
            shortLabel: 'Informes',
            icon: '📑',
            collection: 'informes',
            localStorageKey: 'electrofrio_informes',
            broadcastEvent: 'INFORME_UPDATED',
            motivos: [
                'Informe duplicado',
                'Error técnico / redacción',
                'Reemplazado por nueva emisión',
                'Solicitud del cliente',
                'Otro motivo'
            ]
        },
        configuracion: {
            key: 'configuracion',
            label: 'Configuración y Backups',
            shortLabel: 'Configuración',
            icon: '⚙️',
            collection: 'configuracion',
            localStorageKey: null,
            broadcastEvent: null,
            motivos: [
                'Actualización de parámetros',
                'Resguardo / Restauración',
                'Otro motivo'
            ]
        },
        jornales: {
            key: 'jornales',
            label: 'Jornales',
            shortLabel: 'Jornales',
            icon: '💵',
            collection: null,
            localStorageKey: null,
            broadcastEvent: null,
            motivos: ['Corrección de liquidación', 'Otro motivo']
        },
        marketing: {
            key: 'marketing',
            label: 'Marketing & Redes',
            shortLabel: 'Marketing',
            icon: '📣',
            collection: null,
            localStorageKey: 'ef_marketing_tasks_v1',
            broadcastEvent: null,
            motivos: [
                'Contenido descartado',
                'Tarea duplicada',
                'Reinicio de tablero',
                'Otro motivo'
            ]
        },
        proveedores: {
            key: 'proveedores',
            label: 'Proveedores',
            shortLabel: 'Proveedores',
            icon: '🚚',
            collection: null,
            localStorageKey: null,
            broadcastEvent: null,
            motivos: [
                'Fila / producto obsoleto',
                'Columna innecesaria',
                'Error en planilla',
                'Otro motivo'
            ]
        }
    };

    const ACTION_META = {
        ELIMINACION: { label: 'Eliminado', icon: '🗑️', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.14)', border: 'rgba(239, 68, 68, 0.42)' },
        ELIMINACION_MASIVA: { label: 'Elim. Masiva', icon: '💥', color: '#dc2626', bg: 'rgba(220, 38, 38, 0.18)', border: 'rgba(220, 38, 38, 0.5)' },
        ANULACION: { label: 'Anulado', icon: '🚫', color: '#f97316', bg: 'rgba(249, 115, 22, 0.15)', border: 'rgba(249, 115, 22, 0.45)' },
        EDICION: { label: 'Editado', icon: '✏️', color: '#eab308', bg: 'rgba(234, 179, 8, 0.14)', border: 'rgba(234, 179, 8, 0.42)' },
        CAMBIO_ESTADO: { label: 'Estado', icon: '🔄', color: '#a855f7', bg: 'rgba(168, 85, 247, 0.15)', border: 'rgba(168, 85, 247, 0.42)' },
        CREACION: { label: 'Creado', icon: '➕', color: '#10b981', bg: 'rgba(16, 185, 129, 0.14)', border: 'rgba(16, 185, 129, 0.42)' },
        RESTAURACION: { label: 'Restaurado', icon: '♻️', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.15)', border: 'rgba(56, 189, 248, 0.45)' },
        ACCION: { label: 'Acción', icon: '⚡', color: '#64748b', bg: 'rgba(100, 116, 139, 0.15)', border: 'rgba(100, 116, 139, 0.4)' }
    };

    const SNAPSHOT_FIELD_LABELS = {
        id: 'ID Interno',
        code: 'Código',
        codigo: 'Código',
        clientCode: 'Código Cliente',
        number: 'Número',
        pdtCode: 'Código PDT',
        name: 'Nombre',
        nombre: 'Nombre',
        client: 'Cliente',
        clientName: 'Cliente',
        cliente: 'Cliente',
        cuit: 'CUIT / DNI',
        phone: 'Teléfono',
        telefono: 'Teléfono',
        email: 'Email',
        address: 'Dirección',
        domicilio: 'Domicilio',
        addresses: 'Domicilios',
        date: 'Fecha',
        fecha: 'Fecha',
        time: 'Horario',
        hora: 'Hora',
        horario: 'Horario',
        status: 'Estado',
        estado: 'Estado',
        estadoPDT: 'Estado PDT',
        estadoTecnico: 'Estado Técnico',
        type: 'Tipo',
        tipo: 'Tipo',
        priority: 'Prioridad',
        prioridad: 'Prioridad',
        assignee: 'Técnico',
        assignees: 'Técnicos Asignados',
        tecnicos: 'Técnicos',
        colaborador: 'Colaborador',
        username: 'Usuario',
        role: 'Rol',
        hourlyRate: 'Valor Hora',
        amount: 'Importe',
        monto: 'Monto',
        total: 'Total',
        precio: 'Precio',
        precioCosto: 'Precio Costo',
        precioVenta: 'Precio Venta',
        stock: 'Stock',
        producto: 'Producto',
        descripcion: 'Descripción',
        description: 'Descripción',
        detalle: 'Detalle',
        concept: 'Concepto',
        concepto: 'Concepto',
        paymentMethod: 'Medio de Pago',
        marca: 'Marca',
        modelo: 'Modelo',
        categoria: 'Categoría',
        rubro: 'Rubro',
        observations: 'Observaciones',
        observaciones: 'Observaciones',
        notes: 'Notas',
        motivoAnulacion: 'Motivo de Anulación',
        anuladaPor: 'Anulado Por',
        anuladoPor: 'Anulado Por',
        brocheId: 'Broche',
        items: 'Ítems / Detalle',
        materiales: 'Materiales',
        manoDeObra: 'Mano de Obra',
        manoObra: 'Mano de Obra'
    };

    // ------------------------------------------------------------------------
    // 2. HELPERS BASE
    // ------------------------------------------------------------------------
    function escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function getCurrentUser() {
        return {
            uid: localStorage.getItem('electrofrio_uid') || '',
            username: localStorage.getItem('electrofrio_user') || 'sistema',
            nombre: localStorage.getItem('electrofrio_name') || localStorage.getItem('electrofrio_user') || 'Usuario',
            rol: localStorage.getItem('electrofrio_role') || 'Colaborador'
        };
    }

    function isAdmin() {
        return String(localStorage.getItem('electrofrio_role') || '').trim().toLowerCase() === 'administrador';
    }

    function getDb() {
        if (window.db && typeof window.db.collection === 'function') return window.db;
        try {
            if (window.firebase && window.firebase.apps && window.firebase.apps.length > 0 && typeof window.firebase.firestore === 'function') {
                return window.firebase.firestore();
            }
        } catch (e) {}
        return null;
    }

    function getModuleMeta(moduloKey) {
        const key = String(moduloKey || 'general').toLowerCase().trim();
        return MODULES[key] || {
            key,
            label: key.charAt(0).toUpperCase() + key.slice(1),
            shortLabel: key,
            icon: '📌',
            collection: null,
            localStorageKey: null,
            broadcastEvent: null,
            motivos: ['Error de carga', 'Registro duplicado', 'Cancelado', 'Otro motivo']
        };
    }

    function getActionMeta(accion) {
        const key = String(accion || 'ACCION').toUpperCase().trim();
        return ACTION_META[key] || ACTION_META.ACCION;
    }

    function generateAuditId() {
        const d = new Date();
        const pad = n => String(n).padStart(2, '0');
        const datePart = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
        const timePart = `${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
        const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
        return `AUD-${datePart}-${timePart}-${rand}`;
    }

    function formatDateTime(isoOrTs) {
        if (!isoOrTs) return '-';
        const d = new Date(isoOrTs);
        if (isNaN(d.getTime())) return String(isoOrTs);
        return d.toLocaleString('es-AR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    function notifyModalState(isOpen) {
        try {
            if (window.parent && window.parent !== window) {
                window.parent.postMessage({ type: 'MODAL_STATE_CHANGED', isOpen: !!isOpen }, '*');
            }
        } catch (e) {}
    }

    function showToastSafe(msg, type = 'info') {
        if (typeof window.showToast === 'function') {
            window.showToast(msg, type);
            return;
        }
        try {
            if (window.parent && window.parent !== window) {
                window.parent.postMessage({ type: 'SHOW_TOAST', message: msg, toastType: type }, '*');
            }
        } catch (e) {}
    }

    // ------------------------------------------------------------------------
    // 3. SANITIZACIÓN DE SNAPSHOTS Y CÁLCULO DE DIFFS
    // ------------------------------------------------------------------------
    function sanitizeValue(val, depth) {
        if (depth > 6) return '[Nivel máximo]';
        if (val === null || val === undefined) return null;
        const t = typeof val;
        if (t === 'boolean' || t === 'number') return val;
        if (t === 'string') {
            if (val.length > 16000 && (val.startsWith('data:image') || val.startsWith('data:application') || val.includes(';base64,'))) {
                return '[Imagen/Firma adjunta omitida en respaldo de auditoría]';
            }
            if (val.length > 12000) {
                return val.slice(0, 12000) + '… [texto truncado]';
            }
            return val;
        }
        if (t === 'function' || t === 'symbol') return undefined;
        if (val instanceof Date) return val.toISOString();
        if (typeof val.toDate === 'function') {
            try { return val.toDate().toISOString(); } catch (e) { return String(val); }
        }
        if (Array.isArray(val)) {
            return val.slice(0, 150).map(item => sanitizeValue(item, depth + 1)).filter(v => v !== undefined);
        }
        if (t === 'object') {
            const out = {};
            const keys = Object.keys(val);
            for (let i = 0; i < keys.length; i++) {
                const k = keys[i];
                if (k.startsWith('__proto__') || k === 'constructor') continue;
                const clean = sanitizeValue(val[k], depth + 1);
                if (clean !== undefined) out[k] = clean;
            }
            return out;
        }
        return String(val);
    }

    function sanitizeSnapshot(obj) {
        if (!obj || typeof obj !== 'object') return null;
        try {
            return sanitizeValue(obj, 0);
        } catch (e) {
            return null;
        }
    }

    function formatValueBrief(val) {
        if (val === null || val === undefined || val === '') return '(vacío)';
        if (typeof val === 'boolean') return val ? 'Sí' : 'No';
        if (typeof val === 'number') return String(val);
        if (typeof val === 'string') return val.length > 120 ? val.slice(0, 120) + '…' : val;
        if (Array.isArray(val)) {
            if (val.length === 0) return '(ninguno)';
            if (typeof val[0] === 'string' || typeof val[0] === 'number') {
                return val.join(', ').slice(0, 140);
            }
            return `${val.length} elemento${val.length !== 1 ? 's' : ''}`;
        }
        if (typeof val === 'object') {
            try {
                const s = JSON.stringify(val);
                return s.length > 120 ? s.slice(0, 120) + '…' : s;
            } catch (e) {
                return '[objeto]';
            }
        }
        return String(val);
    }

    function calcularCambios(antes, despues, camposMapa) {
        if (!antes || !despues) return [];
        const cambios = [];
        const keys = camposMapa
            ? Object.keys(camposMapa)
            : Array.from(new Set([...Object.keys(antes), ...Object.keys(despues)])).filter(k =>
                !['updatedAt', 'createdAt', 'timestamp', 'lastUpdated', 'estadoHistorial', 'signature', 'firma', 'firmaCliente', 'firmaTecnico'].includes(k)
            );

        for (const k of keys) {
            const label = (camposMapa && camposMapa[k]) || SNAPSHOT_FIELD_LABELS[k] || k;
            const vA = antes[k];
            const vB = despues[k];
            const sA = JSON.stringify(vA === undefined ? null : vA);
            const sB = JSON.stringify(vB === undefined ? null : vB);
            if (sA !== sB) {
                cambios.push({
                    campo: label,
                    antes: formatValueBrief(vA),
                    despues: formatValueBrief(vB)
                });
            }
            if (cambios.length >= 25) break;
        }
        return cambios;
    }

    // ------------------------------------------------------------------------
    // 4. ALMACENAMIENTO LOCAL + CLOUD FIRESTORE + SINCRONIZACIÓN
    // ------------------------------------------------------------------------
    function readLocalLog() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            return [];
        }
    }

    function writeLocalLog(list) {
        const sorted = [...list]
            .filter(Boolean)
            .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
            .slice(0, MAX_LOCAL_ENTRIES);

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(sorted));
            return true;
        } catch (e) {
            // Si localStorage está al límite de cuota, guardar versiones más livianas sin snapshots pesados en caché local (Firestore conserva todo)
            try {
                const lite = sorted.slice(0, 120).map(item => {
                    const copy = { ...item };
                    if (copy.snapshot && JSON.stringify(copy.snapshot).length > 4000) {
                        copy._snapshotTrimmedLocal = true;
                        delete copy.snapshot;
                    }
                    return copy;
                });
                localStorage.setItem(STORAGE_KEY, JSON.stringify(lite));
                return true;
            } catch (e2) {
                console.warn('[Audit] No se pudo persistir caché local:', e2);
                return false;
            }
        }
    }

    function upsertLocalEntry(entry) {
        if (!entry || !entry.id) return;
        const list = readLocalLog();
        const idx = list.findIndex(x => x && x.id === entry.id);
        if (idx >= 0) {
            list[idx] = { ...list[idx], ...entry };
        } else {
            list.unshift(entry);
        }
        writeLocalLog(list);
    }

    function mergeEntries(baseList, incomingList) {
        const map = new Map();
        (baseList || []).forEach(e => { if (e && e.id) map.set(e.id, e); });
        (incomingList || []).forEach(e => {
            if (!e || !e.id) return;
            const prev = map.get(e.id);
            map.set(e.id, prev ? { ...prev, ...e, snapshot: e.snapshot || prev.snapshot } : e);
        });
        return Array.from(map.values()).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    }

    async function registrarEvento(opts) {
        const o = opts || {};
        const mod = getModuleMeta(o.modulo);
        const user = getCurrentUser();
        const now = new Date();
        const accion = String(o.accion || 'ACCION').toUpperCase().trim();
        const motivoCat = (o.motivoCategoria || '').trim();
        const motivoDet = (o.motivoDetalle || '').trim();
        const motivoCompleto = (o.motivoCompleto || [motivoCat, motivoDet].filter(Boolean).join(' — ')).trim();
        const cleanSnapshot = o.snapshot ? sanitizeSnapshot(o.snapshot) : null;

        const isDestructive = accion === 'ELIMINACION' || accion === 'ANULACION';
        const restaurable = o.restaurable !== undefined
            ? !!o.restaurable
            : (isDestructive && !!cleanSnapshot && !!(o.coleccion || mod.collection || mod.localStorageKey) && !!(o.entidadId || (cleanSnapshot && cleanSnapshot.id)));

        const entry = {
            id: o.id || generateAuditId(),
            modulo: mod.key,
            moduloLabel: mod.label,
            accion,
            entidadTipo: o.entidadTipo || mod.shortLabel,
            entidadId: o.entidadId ? String(o.entidadId) : (cleanSnapshot && cleanSnapshot.id ? String(cleanSnapshot.id) : ''),
            entidadCodigo: o.entidadCodigo ? String(o.entidadCodigo) : (o.entidadId ? String(o.entidadId) : ''),
            entidadTitulo: o.entidadTitulo ? String(o.entidadTitulo) : '',
            coleccion: o.coleccion || mod.collection || '',
            motivoCategoria: motivoCat,
            motivoDetalle: motivoDet,
            motivoCompleto: motivoCompleto,
            resumen: o.resumen || `${getActionMeta(accion).label}: ${o.entidadCodigo || o.entidadTitulo || mod.shortLabel}`,
            cambios: Array.isArray(o.cambios) ? o.cambios : [],
            snapshot: cleanSnapshot,
            restaurable,
            restaurado: false,
            restauradoAt: null,
            restauradoPor: null,
            usuario: user,
            fechaIso: now.toISOString(),
            timestamp: now.getTime()
        };

        // 1. Offline-first localStorage inmediato
        upsertLocalEntry(entry);

        // 2. Cloud Firestore (o delegación al App Shell si el módulo no carga Firebase)
        const db = getDb();
        let needsCloudSync = false;
        if (db) {
            try {
                await db.collection(FIRESTORE_COLLECTION).doc(entry.id).set(entry, { merge: true });
            } catch (err) {
                console.warn('[Audit] Error guardando en Firestore:', err);
                needsCloudSync = true;
            }
        } else {
            needsCloudSync = true;
        }

        // 3. Notificar por Event Bus al App Shell y demás iframes
        try {
            if (window.parent && window.parent !== window) {
                window.parent.postMessage({ type: 'AUDIT_LOG_UPDATED', entry, needsCloudSync }, '*');
            }
        } catch (e) {}

        refreshBadges();
        return entry;
    }

    async function cargarRegistros(opts) {
        const o = opts || {};
        const modulo = o.modulo && o.modulo !== 'ALL' ? String(o.modulo).toLowerCase() : null;
        const limit = o.limit || 250;
        let combined = readLocalLog();

        const db = getDb();
        if (db && o.forceRemote !== false) {
            try {
                const snap = await db.collection(FIRESTORE_COLLECTION)
                    .orderBy('timestamp', 'desc')
                    .limit(limit)
                    .get();
                const remote = [];
                snap.forEach(doc => remote.push({ id: doc.id, ...doc.data() }));
                combined = mergeEntries(combined, remote);

                // Si se pide un módulo específico y hay pocos resultados en la ventana global, buscar también filtrado por módulo (sin índice compuesto)
                if (modulo) {
                    const modCount = combined.filter(x => x.modulo === modulo).length;
                    if (modCount < 30) {
                        try {
                            const modSnap = await db.collection(FIRESTORE_COLLECTION)
                                .where('modulo', '==', modulo)
                                .limit(150)
                                .get();
                            const modRemote = [];
                            modSnap.forEach(doc => modRemote.push({ id: doc.id, ...doc.data() }));
                            combined = mergeEntries(combined, modRemote);
                        } catch (e2) {}
                    }
                }

                writeLocalLog(combined);
            } catch (err) {
                console.warn('[Audit] Leyendo desde caché local (Firestore no disponible):', err);
            }
        }

        if (modulo) {
            return combined.filter(x => x && x.modulo === modulo);
        }
        return combined;
    }

    async function obtenerRegistroPorId(auditId) {
        const local = readLocalLog().find(x => x && x.id === auditId);
        if (local && (!local._snapshotTrimmedLocal || local.snapshot)) return local;
        const db = getDb();
        if (db) {
            try {
                const doc = await db.collection(FIRESTORE_COLLECTION).doc(auditId).get();
                if (doc.exists) {
                    const full = { id: doc.id, ...doc.data() };
                    upsertLocalEntry(full);
                    return full;
                }
            } catch (e) {}
        }
        return local || null;
    }

    // ------------------------------------------------------------------------
    // 5. MOTOR DE RESTAURACIÓN DE REGISTROS ELIMINADOS / ANULADOS
    // ------------------------------------------------------------------------
    async function restaurarRegistro(auditIdOrEntry, onRestoredCallback) {
        if (!isAdmin()) {
            showToastSafe('Solo el Administrador puede restaurar registros.', 'error');
            return false;
        }

        const entry = typeof auditIdOrEntry === 'string'
            ? await obtenerRegistroPorId(auditIdOrEntry)
            : auditIdOrEntry;

        if (!entry) {
            showToastSafe('No se encontró el registro de auditoría.', 'error');
            return false;
        }
        if (entry.restaurado) {
            showToastSafe('Este registro ya fue restaurado anteriormente.', 'info');
            return false;
        }
        if (!entry.snapshot) {
            showToastSafe('Este evento no contiene una copia restaurable.', 'error');
            return false;
        }

        const mod = getModuleMeta(entry.modulo);
        const confirmRes = await confirmarRestauracionModal(entry);
        if (!confirmRes) return false;

        const db = getDb();
        const user = getCurrentUser();
        const nowIso = new Date().toISOString();
        const snap = JSON.parse(JSON.stringify(entry.snapshot));
        const colName = entry.coleccion || mod.collection;

        try {
            // Caso 1: Eliminación de turno completo en Fichajes (2 registros)
            if (entry.modulo === 'fichajes' && Array.isArray(snap.__turno)) {
                const restoredItems = snap.__turno.map(item => {
                    const clean = { ...item };
                    delete clean.anulado;
                    delete clean.motivoAnulacion;
                    return clean;
                });
                if (db && colName) {
                    for (const rec of restoredItems) {
                        const docId = rec.id || `fich_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
                        rec.id = docId;
                        await db.collection(colName).doc(docId).set(rec, { merge: true });
                    }
                }
                if (mod.localStorageKey) {
                    try {
                        const arr = JSON.parse(localStorage.getItem(mod.localStorageKey) || '[]');
                        restoredItems.forEach(rec => {
                            const i = arr.findIndex(x => x && x.id === rec.id);
                            if (i >= 0) arr[i] = rec; else arr.unshift(rec);
                        });
                        localStorage.setItem(mod.localStorageKey, JSON.stringify(arr));
                    } catch (e) {}
                }
            }
            // Caso 2: Marketing (almacenamiento local)
            else if (entry.modulo === 'marketing') {
                const lsKey = mod.localStorageKey || 'ef_marketing_tasks_v1';
                try {
                    const arr = JSON.parse(localStorage.getItem(lsKey) || '[]');
                    if (Array.isArray(snap.__allTasks)) {
                        localStorage.setItem(lsKey, JSON.stringify(snap.__allTasks));
                    } else {
                        const idx = arr.findIndex(x => x && x.id === snap.id);
                        if (idx >= 0) arr[idx] = snap; else arr.unshift(snap);
                        localStorage.setItem(lsKey, JSON.stringify(arr));
                    }
                } catch (e) {}
            }
            // Caso 3: Documento estándar en Firestore + localStorage
            else {
                const docId = entry.entidadId || snap.id;
                if (!docId) throw new Error('No se encontró el identificador del documento a restaurar.');

                // Limpiar banderas de anulación para devolverlo al estado previo
                delete snap.anulada;
                delete snap.anulado;
                delete snap.motivoAnulacion;
                delete snap.anuladaPor;
                delete snap.anuladoPor;
                delete snap.anuladaFecha;
                delete snap.anuladoFecha;
                snap.restauradoAt = nowIso;
                snap.restauradoPor = user.nombre;

                // Si era un cliente eliminado, limpiar tombstones locales para que no vuelva a ocultarse
                if (entry.modulo === 'clientes' || entry.modulo === 'crm') {
                    try {
                        const tombKey = 'electrofrio_deleted_clients';
                        const tombs = JSON.parse(localStorage.getItem(tombKey) || '[]');
                        if (Array.isArray(tombs)) {
                            const filtered = tombs.filter(t => t !== docId && t !== snap.id && t !== snap.clientCode);
                            localStorage.setItem(tombKey, JSON.stringify(filtered));
                        }
                    } catch (e) {}
                }

                if (db && colName) {
                    await db.collection(colName).doc(String(docId)).set(snap, { merge: true });
                }

                if (mod.localStorageKey) {
                    try {
                        const raw = localStorage.getItem(mod.localStorageKey);
                        const arr = raw ? JSON.parse(raw) : [];
                        if (Array.isArray(arr)) {
                            const idx = arr.findIndex(x => x && (x.id === docId || (snap.clientCode && x.clientCode === snap.clientCode)));
                            if (idx >= 0) arr[idx] = snap; else arr.unshift(snap);
                            localStorage.setItem(mod.localStorageKey, JSON.stringify(arr));
                        }
                    } catch (e) {}
                }
            }

            // Marcar el registro de auditoría original como restaurado
            const patch = {
                restaurado: true,
                restauradoAt: nowIso,
                restauradoPor: user.nombre,
                restauradoMotivo: confirmRes.motivo || 'Restaurado por Administrador'
            };
            upsertLocalEntry({ ...entry, ...patch });
            if (db) {
                try {
                    await db.collection(FIRESTORE_COLLECTION).doc(entry.id).set(patch, { merge: true });
                } catch (e) {}
            }

            // Registrar nuevo evento de RESTAURACION
            await registrarEvento({
                modulo: entry.modulo,
                accion: 'RESTAURACION',
                entidadTipo: entry.entidadTipo,
                entidadId: entry.entidadId,
                entidadCodigo: entry.entidadCodigo,
                entidadTitulo: entry.entidadTitulo,
                coleccion: colName,
                motivoCategoria: 'Restauración administrativa',
                motivoDetalle: confirmRes.motivo || `Restaurado desde registro ${entry.id}`,
                resumen: `Restauró ${entry.entidadCodigo || entry.entidadTitulo} (origen: ${entry.id})`,
                restaurable: false
            });

            // Broadcast de actualización del módulo afectado + actualización de auditoría
            try {
                if (window.parent && window.parent !== window) {
                    if (mod.broadcastEvent) {
                        window.parent.postMessage({ type: mod.broadcastEvent, restoredId: entry.entidadId }, '*');
                    }
                    window.parent.postMessage({ type: 'AUDIT_LOG_UPDATED', entry: { ...entry, ...patch } }, '*');
                }
            } catch (e) {}

            showToastSafe(`♻️ ${entry.entidadCodigo || entry.entidadTitulo || 'Registro'} restaurado correctamente`, 'success');
            if (typeof onRestoredCallback === 'function') onRestoredCallback(entry);
            return true;
        } catch (err) {
            console.error('[Audit] Error restaurando registro:', err);
            showToastSafe('Error al restaurar registro: ' + err.message, 'error');
            return false;
        }
    }

    // ------------------------------------------------------------------------
    // 6. INYECCIÓN DE ESTILOS ENCAPSULADOS (DARK + LIGHT + MOBILE)
    // ------------------------------------------------------------------------
    function injectStyles() {
        if (document.getElementById('ef-audit-styles')) return;
        const style = document.createElement('style');
        style.id = 'ef-audit-styles';
        style.textContent = `
            .ef-audit-btn {
                display: inline-flex;
                align-items: center;
                gap: 7px;
                padding: 8px 13px;
                border-radius: 9px;
                border: 1px solid rgba(56, 189, 248, 0.35);
                background: rgba(56, 189, 248, 0.11);
                color: #38bdf8;
                font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
                font-size: 12.5px;
                font-weight: 700;
                cursor: pointer;
                white-space: nowrap;
                transition: all 0.18s ease;
                line-height: 1.2;
            }
            .ef-audit-btn:hover {
                background: rgba(56, 189, 248, 0.22);
                border-color: #38bdf8;
                transform: translateY(-1px);
            }
            .ef-audit-btn .ef-audit-badge {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                min-width: 19px;
                height: 19px;
                padding: 0 6px;
                border-radius: 999px;
                font-size: 10.5px;
                font-weight: 800;
                background: rgba(239, 68, 68, 0.22);
                color: #fca5a5;
                border: 1px solid rgba(239, 68, 68, 0.45);
            }
            .ef-audit-btn .ef-audit-badge.zero {
                background: rgba(148, 163, 184, 0.16);
                color: #94a3b8;
                border-color: rgba(148, 163, 184, 0.3);
            }
            body.light-mode .ef-audit-btn {
                background: #e0f2fe;
                color: #0369a1;
                border-color: #7dd3fc;
            }
            body.light-mode .ef-audit-btn:hover {
                background: #bae6fd;
                border-color: #0284c7;
            }
            body.light-mode .ef-audit-btn .ef-audit-badge {
                background: #fee2e2;
                color: #b91c1c;
                border-color: #fca5a5;
            }
            body.light-mode .ef-audit-btn .ef-audit-badge.zero {
                background: #e2e8f0;
                color: #475569;
                border-color: #cbd5e1;
            }

            .ef-audit-overlay {
                position: fixed;
                inset: 0;
                z-index: 99990;
                background: rgba(4, 10, 20, 0.78);
                backdrop-filter: blur(5px);
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 16px;
                box-sizing: border-box;
                animation: efAuditFade 0.16s ease;
                font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
            }
            .ef-audit-overlay.top-layer { z-index: 99995; }
            @keyframes efAuditFade {
                from { opacity: 0; }
                to { opacity: 1; }
            }
            .ef-audit-modal {
                width: 100%;
                max-width: 540px;
                max-height: 92vh;
                background: #132038;
                color: #f1f5f9;
                border: 1px solid #263f63;
                border-radius: 16px;
                box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
                display: flex;
                flex-direction: column;
                overflow: hidden;
            }
            .ef-audit-modal.wide { max-width: 1060px; height: 88vh; }
            .ef-audit-modal.detail { max-width: 720px; }
            body.light-mode .ef-audit-modal {
                background: #ffffff;
                color: #0f172a;
                border-color: #cbd5e1;
                box-shadow: 0 20px 50px rgba(15, 23, 42, 0.22);
            }

            .ef-audit-head {
                padding: 16px 20px;
                border-bottom: 1px solid rgba(148, 163, 184, 0.18);
                display: flex;
                align-items: flex-start;
                justify-content: space-between;
                gap: 12px;
                background: rgba(0, 0, 0, 0.16);
            }
            body.light-mode .ef-audit-head {
                background: #f8fafc;
                border-bottom-color: #e2e8f0;
            }
            .ef-audit-title {
                margin: 0;
                font-size: 16.5px;
                font-weight: 700;
                display: flex;
                align-items: center;
                gap: 8px;
                line-height: 1.3;
            }
            .ef-audit-sub {
                margin: 4px 0 0;
                font-size: 12px;
                color: #94a3b8;
            }
            body.light-mode .ef-audit-sub { color: #64748b; }
            .ef-audit-close {
                background: rgba(148, 163, 184, 0.14);
                border: 1px solid rgba(148, 163, 184, 0.25);
                color: inherit;
                width: 32px;
                height: 32px;
                border-radius: 8px;
                font-size: 20px;
                line-height: 1;
                cursor: pointer;
                flex-shrink: 0;
                display: inline-flex;
                align-items: center;
                justify-content: center;
            }
            .ef-audit-close:hover { background: rgba(239, 68, 68, 0.2); border-color: #ef4444; color: #f87171; }

            .ef-audit-body {
                padding: 18px 20px;
                overflow-y: auto;
                flex: 1;
                min-height: 0;
            }
            .ef-audit-foot {
                padding: 14px 20px;
                border-top: 1px solid rgba(148, 163, 184, 0.18);
                display: flex;
                align-items: center;
                justify-content: flex-end;
                gap: 10px;
                background: rgba(0, 0, 0, 0.12);
                flex-wrap: wrap;
            }
            body.light-mode .ef-audit-foot {
                background: #f8fafc;
                border-top-color: #e2e8f0;
            }

            .ef-audit-target-card {
                background: rgba(239, 68, 68, 0.09);
                border: 1px solid rgba(239, 68, 68, 0.3);
                border-left: 4px solid #ef4444;
                border-radius: 10px;
                padding: 12px 14px;
                margin-bottom: 15px;
            }
            .ef-audit-target-card.anulacion {
                background: rgba(249, 115, 22, 0.09);
                border-color: rgba(249, 115, 22, 0.35);
                border-left-color: #f97316;
            }
            .ef-audit-target-card.restore {
                background: rgba(56, 189, 248, 0.09);
                border-color: rgba(56, 189, 248, 0.35);
                border-left-color: #38bdf8;
            }
            .ef-audit-target-code {
                font-size: 13.5px;
                font-weight: 800;
                color: #f8fafc;
                margin-bottom: 3px;
            }
            body.light-mode .ef-audit-target-code { color: #0f172a; }
            .ef-audit-target-meta { font-size: 12px; color: #94a3b8; }
            body.light-mode .ef-audit-target-meta { color: #475569; }

            .ef-audit-mode-switch {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 8px;
                margin-bottom: 14px;
            }
            .ef-audit-mode-opt {
                padding: 10px 12px;
                border-radius: 10px;
                border: 1.5px solid rgba(148, 163, 184, 0.25);
                background: rgba(255, 255, 255, 0.03);
                color: inherit;
                cursor: pointer;
                text-align: left;
                transition: all 0.15s ease;
            }
            body.light-mode .ef-audit-mode-opt { background: #f8fafc; border-color: #cbd5e1; }
            .ef-audit-mode-opt.active-anul {
                border-color: #f97316;
                background: rgba(249, 115, 22, 0.14);
            }
            .ef-audit-mode-opt.active-elim {
                border-color: #ef4444;
                background: rgba(239, 68, 68, 0.14);
            }
            .ef-audit-mode-opt strong { display: block; font-size: 12.5px; margin-bottom: 2px; }
            .ef-audit-mode-opt span { display: block; font-size: 11px; color: #94a3b8; line-height: 1.3; }
            body.light-mode .ef-audit-mode-opt span { color: #64748b; }

            .ef-audit-label {
                display: block;
                font-size: 12px;
                font-weight: 700;
                margin: 0 0 7px;
                color: #cbd5e1;
            }
            body.light-mode .ef-audit-label { color: #334155; }

            .ef-audit-chips {
                display: flex;
                flex-wrap: wrap;
                gap: 7px;
                margin-bottom: 13px;
            }
            .ef-audit-chip {
                padding: 6px 11px;
                border-radius: 999px;
                border: 1px solid rgba(148, 163, 184, 0.3);
                background: rgba(255, 255, 255, 0.04);
                color: #cbd5e1;
                font-size: 12px;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.15s ease;
            }
            body.light-mode .ef-audit-chip {
                background: #f1f5f9;
                color: #334155;
                border-color: #cbd5e1;
            }
            .ef-audit-chip:hover { border-color: #38bdf8; color: #38bdf8; }
            .ef-audit-chip.selected {
                background: rgba(56, 189, 248, 0.2);
                border-color: #38bdf8;
                color: #38bdf8;
            }
            body.light-mode .ef-audit-chip.selected {
                background: #0284c7;
                border-color: #0284c7;
                color: #ffffff;
            }

            .ef-audit-textarea, .ef-audit-input, .ef-audit-select {
                width: 100%;
                box-sizing: border-box;
                padding: 10px 12px;
                border-radius: 9px;
                border: 1px solid rgba(148, 163, 184, 0.28);
                background: #0b1424;
                color: #f8fafc;
                font-family: inherit;
                font-size: 13px;
                outline: none;
            }
            .ef-audit-textarea:focus, .ef-audit-input:focus, .ef-audit-select:focus {
                border-color: #38bdf8;
                box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.2);
            }
            body.light-mode .ef-audit-textarea,
            body.light-mode .ef-audit-input,
            body.light-mode .ef-audit-select {
                background: #f8fafc;
                color: #0f172a;
                border-color: #cbd5e1;
            }

            .ef-audit-pin-box {
                margin-top: 13px;
                padding: 11px 13px;
                border-radius: 10px;
                background: rgba(239, 68, 68, 0.08);
                border: 1px dashed rgba(239, 68, 68, 0.4);
            }
            .ef-audit-pin-input {
                text-align: center;
                letter-spacing: 5px;
                font-size: 17px;
                font-weight: 800;
            }
            .ef-audit-error {
                margin-top: 8px;
                font-size: 12px;
                font-weight: 600;
                color: #f87171;
                display: none;
            }
            .ef-audit-error.show { display: block; }
            .ef-audit-note {
                margin-top: 12px;
                font-size: 11.5px;
                color: #94a3b8;
                display: flex;
                align-items: center;
                gap: 6px;
            }

            .ef-audit-act-btn {
                padding: 9px 15px;
                border-radius: 9px;
                border: 1px solid transparent;
                font-family: inherit;
                font-size: 13px;
                font-weight: 700;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
                transition: all 0.15s ease;
            }
            .ef-audit-act-btn.ghost {
                background: transparent;
                border-color: rgba(148, 163, 184, 0.3);
                color: inherit;
            }
            .ef-audit-act-btn.ghost:hover { border-color: #38bdf8; color: #38bdf8; }
            .ef-audit-act-btn.danger { background: #dc2626; color: #fff; }
            .ef-audit-act-btn.danger:hover { background: #b91c1c; }
            .ef-audit-act-btn.warning { background: #ea580c; color: #fff; }
            .ef-audit-act-btn.warning:hover { background: #c2410c; }
            .ef-audit-act-btn.primary { background: #0284c7; color: #fff; }
            .ef-audit-act-btn.primary:hover { background: #0369a1; }
            .ef-audit-act-btn.sm { padding: 5px 10px; font-size: 11.5px; border-radius: 7px; }
            .ef-audit-act-btn:disabled { opacity: 0.45; cursor: not-allowed; }

            /* Visor modal KPIs, filtros y tabla */
            .ef-audit-kpis {
                display: grid;
                grid-template-columns: repeat(5, minmax(0, 1fr));
                gap: 8px;
                margin-bottom: 14px;
            }
            .ef-audit-kpi {
                background: rgba(255, 255, 255, 0.03);
                border: 1px solid rgba(148, 163, 184, 0.18);
                border-left: 3px solid var(--ak-c, #38bdf8);
                border-radius: 10px;
                padding: 8px 11px;
                cursor: pointer;
                transition: all 0.15s ease;
            }
            body.light-mode .ef-audit-kpi { background: #f8fafc; border-color: #e2e8f0; }
            .ef-audit-kpi:hover { transform: translateY(-1px); border-color: var(--ak-c, #38bdf8); }
            .ef-audit-kpi-lbl { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #94a3b8; }
            .ef-audit-kpi-val { font-size: 20px; font-weight: 800; color: var(--ak-c, #38bdf8); line-height: 1.15; margin-top: 2px; }

            .ef-audit-toolbar {
                display: flex;
                flex-wrap: wrap;
                gap: 8px;
                align-items: center;
                margin-bottom: 12px;
            }
            .ef-audit-tabs {
                display: flex;
                flex-wrap: wrap;
                gap: 6px;
                margin-bottom: 12px;
            }
            .ef-audit-tab {
                padding: 6px 11px;
                border-radius: 8px;
                border: 1px solid rgba(148, 163, 184, 0.25);
                background: transparent;
                color: #94a3b8;
                font-size: 12px;
                font-weight: 700;
                cursor: pointer;
            }
            .ef-audit-tab.active {
                background: rgba(56, 189, 248, 0.16);
                border-color: #38bdf8;
                color: #38bdf8;
            }
            body.light-mode .ef-audit-tab.active {
                background: #0284c7;
                border-color: #0284c7;
                color: #fff;
            }

            .ef-audit-list {
                display: flex;
                flex-direction: column;
                gap: 9px;
            }
            .ef-audit-row {
                background: rgba(255, 255, 255, 0.03);
                border: 1px solid rgba(148, 163, 184, 0.16);
                border-left: 4px solid var(--ar-c, #38bdf8);
                border-radius: 11px;
                padding: 11px 14px;
                display: flex;
                flex-direction: column;
                gap: 6px;
            }
            body.light-mode .ef-audit-row {
                background: #f8fafc;
                border-color: #e2e8f0;
            }
            .ef-audit-row-top {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                flex-wrap: wrap;
            }
            .ef-audit-pill {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                padding: 3px 9px;
                border-radius: 999px;
                font-size: 11px;
                font-weight: 800;
                border: 1px solid transparent;
            }
            .ef-audit-motivo-box {
                background: rgba(239, 68, 68, 0.09);
                border: 1px solid rgba(239, 68, 68, 0.25);
                border-radius: 8px;
                padding: 7px 10px;
                font-size: 12.5px;
                line-height: 1.4;
            }
            body.light-mode .ef-audit-motivo-box {
                background: #fef2f2;
                border-color: #fecaca;
                color: #7f1d1d;
            }
            .ef-audit-changes-mini {
                font-size: 12px;
                color: #cbd5e1;
                display: flex;
                flex-wrap: wrap;
                gap: 6px;
            }
            body.light-mode .ef-audit-changes-mini { color: #334155; }
            .ef-audit-change-tag {
                background: rgba(234, 179, 8, 0.12);
                border: 1px solid rgba(234, 179, 8, 0.3);
                border-radius: 6px;
                padding: 2px 7px;
                font-size: 11.5px;
            }
            body.light-mode .ef-audit-change-tag {
                background: #fefce8;
                border-color: #fde047;
                color: #713f12;
            }

            .ef-audit-kv-grid {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 8px;
            }
            .ef-audit-kv {
                background: rgba(255, 255, 255, 0.03);
                border: 1px solid rgba(148, 163, 184, 0.16);
                border-radius: 8px;
                padding: 8px 10px;
            }
            body.light-mode .ef-audit-kv { background: #f8fafc; border-color: #e2e8f0; }
            .ef-audit-kv-k { font-size: 10.5px; font-weight: 700; text-transform: uppercase; color: #94a3b8; margin-bottom: 2px; }
            .ef-audit-kv-v { font-size: 12.5px; word-break: break-word; white-space: pre-wrap; }

            .ef-audit-diff-table {
                width: 100%;
                border-collapse: collapse;
                font-size: 12.5px;
                margin-bottom: 14px;
            }
            .ef-audit-diff-table th, .ef-audit-diff-table td {
                padding: 8px 10px;
                border-bottom: 1px solid rgba(148, 163, 184, 0.18);
                text-align: left;
                vertical-align: top;
            }
            .ef-audit-diff-table th { font-size: 11px; text-transform: uppercase; color: #94a3b8; }

            .ef-audit-empty {
                text-align: center;
                padding: 38px 18px;
                color: #94a3b8;
                font-size: 13.5px;
            }

            @media (max-width: 768px) {
                .ef-audit-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
                .ef-audit-kv-grid { grid-template-columns: 1fr; }
                .ef-audit-mode-switch { grid-template-columns: 1fr; }
                .ef-audit-modal.wide { height: 94vh; }
                .ef-audit-overlay { padding: 8px; }
            }
        `;
        document.head.appendChild(style);
    }

    // ------------------------------------------------------------------------
    // 7. MODAL DE CONFIRMACIÓN + MOTIVO DE ANULACIÓN / ELIMINACIÓN
    // ------------------------------------------------------------------------
    function confirmarAnulacion(opts) {
        injectStyles();
        const o = opts || {};
        const mod = getModuleMeta(o.modulo);
        let modoActual = (o.accion || 'ELIMINACION').toUpperCase();
        const permitirElegir = !!o.permitirElegirModo;
        const requierePin = o.requierePin !== undefined ? !!o.requierePin : false;
        const motivos = Array.isArray(o.motivos) && o.motivos.length > 0 ? o.motivos : mod.motivos;

        return new Promise((resolve) => {
            const overlay = document.createElement('div');
            overlay.className = 'ef-audit-overlay top-layer';
            const isAnul = () => modoActual === 'ANULACION';

            const renderTitle = () => {
                if (o.titulo) return o.titulo;
                if (modoActual === 'ELIMINACION_MASIVA') return '💥 Confirmar Eliminación Masiva';
                return isAnul() ? '🚫 Motivo de Anulación' : '🗑️ Motivo de Eliminación';
            };

            overlay.innerHTML = `
                <div class="ef-audit-modal" role="dialog" aria-modal="true">
                    <div class="ef-audit-head">
                        <div>
                            <h3 class="ef-audit-title" id="efAuditConfirmTitle">${escapeHtml(renderTitle())}</h3>
                            <p class="ef-audit-sub">${mod.icon} ${escapeHtml(mod.label)} · Control de trazabilidad</p>
                        </div>
                        <button type="button" class="ef-audit-close" id="efAuditConfirmClose">&times;</button>
                    </div>
                    <div class="ef-audit-body">
                        <div class="ef-audit-target-card ${isAnul() ? 'anulacion' : ''}" id="efAuditTargetCard">
                            <div class="ef-audit-target-code">${escapeHtml(o.entidadCodigo || o.entidadTitulo || 'Registro seleccionado')}</div>
                            ${o.entidadTitulo && o.entidadTitulo !== o.entidadCodigo ? `<div class="ef-audit-target-meta" style="font-weight:600;margin-bottom:2px;">${escapeHtml(o.entidadTitulo)}</div>` : ''}
                            ${o.subtitulo ? `<div class="ef-audit-target-meta">${escapeHtml(o.subtitulo)}</div>` : ''}
                        </div>

                        ${permitirElegir ? `
                            <label class="ef-audit-label">¿Qué acción querés realizar?</label>
                            <div class="ef-audit-mode-switch">
                                <button type="button" class="ef-audit-mode-opt ${isAnul() ? 'active-anul' : ''}" data-mode="ANULACION">
                                    <strong>🚫 Anular (Recomendado)</strong>
                                    <span>Conserva el registro en estado Anulado con su motivo sin perder el correlativo.</span>
                                </button>
                                <button type="button" class="ef-audit-mode-opt ${!isAnul() ? 'active-elim' : ''}" data-mode="ELIMINACION">
                                    <strong>🗑️ Eliminar de la lista</strong>
                                    <span>Quita el registro de la tabla activa y guarda copia restaurable en Registros.</span>
                                </button>
                            </div>
                        ` : ''}

                        <label class="ef-audit-label">Seleccioná el motivo <span style="color:#f87171;">*</span></label>
                        <div class="ef-audit-chips" id="efAuditChips">
                            ${motivos.map((m, idx) => `<button type="button" class="ef-audit-chip" data-motivo="${escapeHtml(m)}" data-idx="${idx}">${escapeHtml(m)}</button>`).join('')}
                        </div>

                        <label class="ef-audit-label" for="efAuditDetalle">Detalle / Observación <span id="efAuditDetalleReq" style="color:#94a3b8;font-weight:500;">(obligatorio si elegís "Otro motivo")</span></label>
                        <textarea id="efAuditDetalle" class="ef-audit-textarea" rows="3" placeholder="Explicá brevemente por qué se anula o elimina este registro..."></textarea>

                        ${requierePin ? `
                            <div class="ef-audit-pin-box" id="efAuditPinBox">
                                <label class="ef-audit-label" for="efAuditPin" style="color:#fca5a5;">🔐 Clave de seguridad administrativa <span style="color:#f87171;">*</span></label>
                                <input type="password" id="efAuditPin" class="ef-audit-input ef-audit-pin-input" placeholder="•••" autocomplete="off">
                            </div>
                        ` : ''}

                        <div class="ef-audit-error" id="efAuditError"></div>
                        <div class="ef-audit-note">
                            <span>🛡️</span>
                            <span>Quedará guardado en <strong>Registro y Auditoría</strong> con tu usuario, fecha, motivo y copia completa del registro.</span>
                        </div>
                    </div>
                    <div class="ef-audit-foot">
                        <button type="button" class="ef-audit-act-btn ghost" id="efAuditCancelBtn">Cancelar</button>
                        <button type="button" class="ef-audit-act-btn ${isAnul() ? 'warning' : 'danger'}" id="efAuditOkBtn">${escapeHtml(o.textoConfirmar || (isAnul() ? '🚫 Confirmar Anulación' : '🗑️ Confirmar Eliminación'))}</button>
                    </div>
                </div>
            `;

            document.body.appendChild(overlay);
            notifyModalState(true);

            let selectedChip = '';
            const errEl = overlay.querySelector('#efAuditError');
            const detEl = overlay.querySelector('#efAuditDetalle');
            const pinEl = overlay.querySelector('#efAuditPin');
            const okBtn = overlay.querySelector('#efAuditOkBtn');
            const titleEl = overlay.querySelector('#efAuditConfirmTitle');
            const cardEl = overlay.querySelector('#efAuditTargetCard');
            const reqHint = overlay.querySelector('#efAuditDetalleReq');

            function cleanup(result) {
                document.removeEventListener('keydown', onKey);
                overlay.remove();
                notifyModalState(false);
                resolve(result);
            }

            function showErr(msg) {
                errEl.textContent = msg;
                errEl.classList.add('show');
            }

            function clearErr() {
                errEl.textContent = '';
                errEl.classList.remove('show');
            }

            // Selector de modo Anular / Eliminar
            overlay.querySelectorAll('.ef-audit-mode-opt').forEach(btn => {
                btn.addEventListener('click', () => {
                    modoActual = btn.getAttribute('data-mode');
                    overlay.querySelectorAll('.ef-audit-mode-opt').forEach(b => b.classList.remove('active-anul', 'active-elim'));
                    btn.classList.add(isAnul() ? 'active-anul' : 'active-elim');
                    titleEl.textContent = renderTitle();
                    cardEl.classList.toggle('anulacion', isAnul());
                    okBtn.className = `ef-audit-act-btn ${isAnul() ? 'warning' : 'danger'}`;
                    okBtn.textContent = isAnul() ? '🚫 Confirmar Anulación' : '🗑️ Confirmar Eliminación';
                    clearErr();
                });
            });

            // Chips de motivos
            overlay.querySelectorAll('.ef-audit-chip').forEach(chip => {
                chip.addEventListener('click', () => {
                    overlay.querySelectorAll('.ef-audit-chip').forEach(c => c.classList.remove('selected'));
                    chip.classList.add('selected');
                    selectedChip = chip.getAttribute('data-motivo') || '';
                    const isOtro = selectedChip.toLowerCase().includes('otro');
                    if (reqHint) {
                        reqHint.textContent = isOtro ? '(obligatorio — mín. 5 caracteres)' : '(opcional — podés agregar aclaración)';
                        reqHint.style.color = isOtro ? '#f87171' : '#94a3b8';
                    }
                    clearErr();
                    if (isOtro) detEl.focus();
                });
            });

            function submitConfirm() {
                clearErr();
                const detalle = (detEl.value || '').trim();
                const isOtro = selectedChip.toLowerCase().includes('otro');

                if (!selectedChip && detalle.length < 5) {
                    showErr('⚠️ Seleccioná un motivo o escribí una explicación (mínimo 5 caracteres).');
                    detEl.focus();
                    return;
                }
                if (isOtro && detalle.length < 5) {
                    showErr('⚠️ Por favor describí el motivo con al menos 5 caracteres.');
                    detEl.focus();
                    return;
                }
                if (requierePin) {
                    const pinVal = (pinEl && pinEl.value || '').trim();
                    if (pinVal !== ADMIN_PIN) {
                        showErr('❌ Clave de seguridad administrativa incorrecta.');
                        if (pinEl) { pinEl.value = ''; pinEl.focus(); }
                        return;
                    }
                }

                const motivoCategoria = selectedChip || 'Motivo personalizado';
                const motivoCompleto = detalle && !isOtro
                    ? `${motivoCategoria} — ${detalle}`
                    : (detalle || motivoCategoria);

                cleanup({
                    confirmado: true,
                    accion: modoActual,
                    motivoCategoria,
                    motivoDetalle: detalle,
                    motivoCompleto
                });
            }

            okBtn.addEventListener('click', submitConfirm);
            overlay.querySelector('#efAuditCancelBtn').addEventListener('click', () => cleanup(null));
            overlay.querySelector('#efAuditConfirmClose').addEventListener('click', () => cleanup(null));
            overlay.addEventListener('click', (e) => { if (e.target === overlay) cleanup(null); });

            if (pinEl) {
                pinEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submitConfirm(); } });
            }

            function onKey(e) {
                if (e.key === 'Escape') cleanup(null);
            }
            document.addEventListener('keydown', onKey);
            setTimeout(() => { detEl && detEl.focus(); }, 60);
        });
    }

    function confirmarRestauracionModal(entry) {
        injectStyles();
        const mod = getModuleMeta(entry.modulo);
        return new Promise((resolve) => {
            const overlay = document.createElement('div');
            overlay.className = 'ef-audit-overlay top-layer';
            overlay.innerHTML = `
                <div class="ef-audit-modal" role="dialog" aria-modal="true">
                    <div class="ef-audit-head">
                        <div>
                            <h3 class="ef-audit-title">♻️ Restaurar Registro</h3>
                            <p class="ef-audit-sub">${mod.icon} ${escapeHtml(mod.label)}</p>
                        </div>
                        <button type="button" class="ef-audit-close" id="efRestClose">&times;</button>
                    </div>
                    <div class="ef-audit-body">
                        <div class="ef-audit-target-card restore">
                            <div class="ef-audit-target-code">${escapeHtml(entry.entidadCodigo || entry.entidadTitulo || entry.entidadId)}</div>
                            <div class="ef-audit-target-meta">${escapeHtml(entry.entidadTitulo || '')}</div>
                            ${entry.motivoCompleto ? `<div class="ef-audit-target-meta" style="margin-top:4px;">Motivo original: <strong>${escapeHtml(entry.motivoCompleto)}</strong></div>` : ''}
                        </div>
                        <label class="ef-audit-label" for="efRestMotivo">Nota de restauración (opcional)</label>
                        <input type="text" id="efRestMotivo" class="ef-audit-input" placeholder="Ej: Se eliminó por error, se vuelve a activar...">
                    </div>
                    <div class="ef-audit-foot">
                        <button type="button" class="ef-audit-act-btn ghost" id="efRestCancel">Cancelar</button>
                        <button type="button" class="ef-audit-act-btn primary" id="efRestOk">♻️ Confirmar Restauración</button>
                    </div>
                </div>
            `;
            document.body.appendChild(overlay);
            const cleanup = (val) => { overlay.remove(); resolve(val); };
            overlay.querySelector('#efRestClose').onclick = () => cleanup(null);
            overlay.querySelector('#efRestCancel').onclick = () => cleanup(null);
            overlay.onclick = (e) => { if (e.target === overlay) cleanup(null); };
            overlay.querySelector('#efRestOk').onclick = () => {
                const motivo = (overlay.querySelector('#efRestMotivo').value || '').trim();
                cleanup({ motivo });
            };
        });
    }

    // ------------------------------------------------------------------------
    // 8. MODAL DE DETALLE COMPLETO (SNAPSHOT + DIFF)
    // ------------------------------------------------------------------------
    async function abrirDetalle(auditIdOrEntry, onRestored) {
        injectStyles();
        const entry = typeof auditIdOrEntry === 'string'
            ? await obtenerRegistroPorId(auditIdOrEntry)
            : auditIdOrEntry;
        if (!entry) {
            showToastSafe('No se encontró el detalle del registro.', 'error');
            return;
        }

        const mod = getModuleMeta(entry.modulo);
        const act = getActionMeta(entry.accion);
        const overlay = document.createElement('div');
        overlay.className = 'ef-audit-overlay top-layer';

        const snapHtml = (() => {
            if (!entry.snapshot || typeof entry.snapshot !== 'object') {
                return '<p style="font-size:12.5px;color:#94a3b8;">No hay copia de datos guardada para este evento.</p>';
            }
            const entries = Object.entries(entry.snapshot).filter(([k, v]) => v !== null && v !== undefined && v !== '');
            if (!entries.length) return '<p style="font-size:12.5px;color:#94a3b8;">Copia vacía.</p>';
            return `<div class="ef-audit-kv-grid">${entries.map(([k, v]) => {
                const label = SNAPSHOT_FIELD_LABELS[k] || k;
                const valStr = typeof v === 'object' ? JSON.stringify(v, null, 2) : String(v);
                return `
                    <div class="ef-audit-kv">
                        <div class="ef-audit-kv-k">${escapeHtml(label)}</div>
                        <div class="ef-audit-kv-v">${escapeHtml(valStr.length > 800 ? valStr.slice(0, 800) + '…' : valStr)}</div>
                    </div>
                `;
            }).join('')}</div>`;
        })();

        const cambiosHtml = (Array.isArray(entry.cambios) && entry.cambios.length > 0) ? `
            <h4 style="margin:0 0 8px;font-size:13px;color:#facc15;">✏️ Cambios realizados</h4>
            <table class="ef-audit-diff-table">
                <thead><tr><th>Campo</th><th>Antes</th><th>Después</th></tr></thead>
                <tbody>
                    ${entry.cambios.map(c => `
                        <tr>
                            <td><strong>${escapeHtml(c.campo)}</strong></td>
                            <td style="color:#f87171;">${escapeHtml(c.antes)}</td>
                            <td style="color:#4ade80;">${escapeHtml(c.despues)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        ` : '';

        overlay.innerHTML = `
            <div class="ef-audit-modal detail" role="dialog" aria-modal="true">
                <div class="ef-audit-head">
                    <div>
                        <h3 class="ef-audit-title">
                            <span>${act.icon}</span>
                            <span>${escapeHtml(entry.entidadCodigo || entry.entidadTitulo || entry.id)}</span>
                            <span class="ef-audit-pill" style="background:${act.bg};color:${act.color};border-color:${act.border};">${escapeHtml(act.label)}</span>
                        </h3>
                        <p class="ef-audit-sub">${mod.icon} ${escapeHtml(mod.label)} · ${escapeHtml(formatDateTime(entry.fechaIso || entry.timestamp))} · Por ${escapeHtml(entry.usuario?.nombre || 'Sistema')} (${escapeHtml(entry.usuario?.rol || '-')})</p>
                    </div>
                    <button type="button" class="ef-audit-close" id="efDetClose">&times;</button>
                </div>
                <div class="ef-audit-body">
                    ${entry.motivoCompleto ? `
                        <div class="ef-audit-motivo-box" style="margin-bottom:14px;">
                            <div style="font-size:11px;font-weight:800;text-transform:uppercase;opacity:0.8;margin-bottom:3px;">Motivo registrado</div>
                            <div><strong>${escapeHtml(entry.motivoCompleto)}</strong></div>
                        </div>
                    ` : ''}
                    ${entry.restaurado ? `
                        <div style="margin-bottom:14px;padding:9px 12px;border-radius:9px;background:rgba(56,189,248,0.14);border:1px solid rgba(56,189,248,0.4);font-size:12.5px;">
                            ♻️ <strong>Registro restaurado</strong> el ${escapeHtml(formatDateTime(entry.restauradoAt))} por <strong>${escapeHtml(entry.restauradoPor || 'Administrador')}</strong>
                        </div>
                    ` : ''}
                    ${cambiosHtml}
                    <h4 style="margin:0 0 8px;font-size:13px;color:#38bdf8;">🗂️ Datos guardados del registro</h4>
                    ${snapHtml}
                </div>
                <div class="ef-audit-foot">
                    ${entry.restaurable && !entry.restaurado && isAdmin() ? `<button type="button" class="ef-audit-act-btn primary" id="efDetRestore">♻️ Restaurar Registro</button>` : ''}
                    <button type="button" class="ef-audit-act-btn ghost" id="efDetCloseBtn">Cerrar</button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);
        const close = () => overlay.remove();
        overlay.querySelector('#efDetClose').onclick = close;
        overlay.querySelector('#efDetCloseBtn').onclick = close;
        overlay.onclick = (e) => { if (e.target === overlay) close(); };

        const restBtn = overlay.querySelector('#efDetRestore');
        if (restBtn) {
            restBtn.onclick = async () => {
                const ok = await restaurarRegistro(entry, onRestored);
                if (ok) close();
            };
        }
    }

    // ------------------------------------------------------------------------
    // 9. EXPORTACIÓN A CSV (COMPATIBLE EXCEL EN ESPAÑOL)
    // ------------------------------------------------------------------------
    function exportarCSV(entries, filenamePrefix) {
        const list = Array.isArray(entries) ? entries : [];
        if (!list.length) {
            showToastSafe('No hay registros para exportar con los filtros actuales.', 'info');
            return;
        }
        const headers = ['ID Auditoría', 'Fecha y Hora', 'Módulo', 'Acción', 'Código', 'Registro', 'Motivo', 'Resumen / Cambios', 'Usuario', 'Rol', 'Restaurado'];
        const csvCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
        const rows = [headers.map(csvCell).join(';')];

        list.forEach(e => {
            const cambiosTxt = Array.isArray(e.cambios) && e.cambios.length
                ? e.cambios.map(c => `${c.campo}: ${c.antes} -> ${c.despues}`).join(' | ')
                : (e.resumen || '');
            rows.push([
                e.id,
                formatDateTime(e.fechaIso || e.timestamp),
                e.moduloLabel || getModuleMeta(e.modulo).label,
                getActionMeta(e.accion).label,
                e.entidadCodigo || e.entidadId || '',
                e.entidadTitulo || '',
                e.motivoCompleto || '',
                cambiosTxt,
                e.usuario?.nombre || '',
                e.usuario?.rol || '',
                e.restaurado ? `Sí (${e.restauradoPor || ''})` : 'No'
            ].map(csvCell).join(';'));
        });

        const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const stamp = new Date().toISOString().slice(0, 10);
        a.href = url;
        a.download = `${filenamePrefix || 'registro_auditoria'}_${stamp}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToastSafe(`📥 Exportados ${list.length} registros a CSV`, 'success');
    }

    // ------------------------------------------------------------------------
    // 10. VISOR RÁPIDO MODAL POR MÓDULO (BOTÓN 📋 REGISTRO)
    // ------------------------------------------------------------------------
    async function abrirRegistro(moduloKey, opts) {
        if (!isAdmin()) {
            showToastSafe('El historial de auditoría está reservado para Administradores.', 'warning');
            return;
        }
        injectStyles();
        const o = opts || {};
        const isGlobal = !moduloKey || moduloKey === 'ALL';
        const mod = isGlobal ? { key: 'ALL', label: 'Todos los Módulos', icon: '🛡️' } : getModuleMeta(moduloKey);

        const overlay = document.createElement('div');
        overlay.className = 'ef-audit-overlay';
        overlay.innerHTML = `
            <div class="ef-audit-modal wide" role="dialog" aria-modal="true">
                <div class="ef-audit-head">
                    <div>
                        <h3 class="ef-audit-title">📋 Registro · ${mod.icon} ${escapeHtml(mod.label)}</h3>
                        <p class="ef-audit-sub">Historial de eliminaciones, anulaciones, ediciones y creaciones con respaldo completo.</p>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        <button type="button" class="ef-audit-act-btn ghost sm" id="efVisorJump" title="Abrir en el módulo completo de Registro y Auditoría">↗️ Módulo Registros</button>
                        <button type="button" class="ef-audit-act-btn ghost sm" id="efVisorExport">📥 Exportar CSV</button>
                        <button type="button" class="ef-audit-act-btn ghost sm" id="efVisorReload">🔄</button>
                        <button type="button" class="ef-audit-close" id="efVisorClose">&times;</button>
                    </div>
                </div>
                <div class="ef-audit-body">
                    <div class="ef-audit-kpis" id="efVisorKpis"></div>
                    <div class="ef-audit-tabs" id="efVisorTabs">
                        <button type="button" class="ef-audit-tab active" data-tab="ALL">📋 Todos</button>
                        <button type="button" class="ef-audit-tab" data-tab="BAJAS">🗑️ Eliminados y Anulados</button>
                        <button type="button" class="ef-audit-tab" data-tab="EDICION">✏️ Ediciones</button>
                        <button type="button" class="ef-audit-tab" data-tab="CREACION">➕ Creaciones</button>
                        <button type="button" class="ef-audit-tab" data-tab="RESTAURACION">♻️ Restaurados</button>
                    </div>
                    <div class="ef-audit-toolbar">
                        <input type="text" id="efVisorSearch" class="ef-audit-input" style="flex:2;min-width:200px;" placeholder="🔍 Buscar por código, cliente, motivo o usuario...">
                        <input type="date" id="efVisorDesde" class="ef-audit-input" style="width:auto;" title="Desde fecha">
                        <input type="date" id="efVisorHasta" class="ef-audit-input" style="width:auto;" title="Hasta fecha">
                    </div>
                    <div class="ef-audit-list" id="efVisorList">
                        <div class="ef-audit-empty">Cargando historial...</div>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);
        notifyModalState(true);

        let allEntries = [];
        let activeTab = o.initialTab || 'ALL';
        const listEl = overlay.querySelector('#efVisorList');
        const kpisEl = overlay.querySelector('#efVisorKpis');
        const searchEl = overlay.querySelector('#efVisorSearch');
        const desdeEl = overlay.querySelector('#efVisorDesde');
        const hastaEl = overlay.querySelector('#efVisorHasta');

        function cleanup() {
            document.removeEventListener('keydown', onKey);
            overlay.remove();
            notifyModalState(false);
        }
        function onKey(e) { if (e.key === 'Escape') cleanup(); }
        document.addEventListener('keydown', onKey);
        overlay.querySelector('#efVisorClose').onclick = cleanup;
        overlay.onclick = (e) => { if (e.target === overlay) cleanup(); };

        overlay.querySelector('#efVisorJump').onclick = () => {
            cleanup();
            try {
                if (window.parent && window.parent !== window) {
                    window.parent.postMessage({ type: 'OPEN_REGISTROS_MODULE', modulo: isGlobal ? 'ALL' : mod.key }, '*');
                }
            } catch (e) {}
        };

        function getFiltered() {
            const q = (searchEl.value || '').trim().toLowerCase();
            const dDesde = desdeEl.value ? new Date(desdeEl.value + 'T00:00:00').getTime() : 0;
            const dHasta = hastaEl.value ? new Date(hastaEl.value + 'T23:59:59').getTime() : Infinity;

            return allEntries.filter(e => {
                if (activeTab === 'BAJAS' && !['ELIMINACION', 'ELIMINACION_MASIVA', 'ANULACION'].includes(e.accion)) return false;
                if (activeTab === 'EDICION' && !['EDICION', 'CAMBIO_ESTADO'].includes(e.accion)) return false;
                if (activeTab === 'CREACION' && e.accion !== 'CREACION') return false;
                if (activeTab === 'RESTAURACION' && e.accion !== 'RESTAURACION' && !e.restaurado) return false;
                const ts = e.timestamp || new Date(e.fechaIso || 0).getTime();
                if (ts < dDesde || ts > dHasta) return false;
                if (q) {
                    const hay = [
                        e.entidadCodigo, e.entidadTitulo, e.motivoCompleto, e.resumen,
                        e.usuario?.nombre, e.usuario?.username, e.moduloLabel
                    ].join(' ').toLowerCase();
                    if (!hay.includes(q)) return false;
                }
                return true;
            });
        }

        function renderKpis() {
            const total = allEntries.length;
            const elim = allEntries.filter(e => e.accion === 'ELIMINACION' || e.accion === 'ELIMINACION_MASIVA').length;
            const anul = allEntries.filter(e => e.accion === 'ANULACION').length;
            const edit = allEntries.filter(e => e.accion === 'EDICION' || e.accion === 'CAMBIO_ESTADO').length;
            const crea = allEntries.filter(e => e.accion === 'CREACION').length;
            kpisEl.innerHTML = `
                <div class="ef-audit-kpi" style="--ak-c:#38bdf8;" data-k="ALL"><div class="ef-audit-kpi-lbl">Total</div><div class="ef-audit-kpi-val">${total}</div></div>
                <div class="ef-audit-kpi" style="--ak-c:#ef4444;" data-k="BAJAS"><div class="ef-audit-kpi-lbl">Eliminados</div><div class="ef-audit-kpi-val">${elim}</div></div>
                <div class="ef-audit-kpi" style="--ak-c:#f97316;" data-k="BAJAS"><div class="ef-audit-kpi-lbl">Anulados</div><div class="ef-audit-kpi-val">${anul}</div></div>
                <div class="ef-audit-kpi" style="--ak-c:#eab308;" data-k="EDICION"><div class="ef-audit-kpi-lbl">Ediciones</div><div class="ef-audit-kpi-val">${edit}</div></div>
                <div class="ef-audit-kpi" style="--ak-c:#10b981;" data-k="CREACION"><div class="ef-audit-kpi-lbl">Creaciones</div><div class="ef-audit-kpi-val">${crea}</div></div>
            `;
            kpisEl.querySelectorAll('.ef-audit-kpi').forEach(k => {
                k.onclick = () => {
                    activeTab = k.getAttribute('data-k');
                    syncTabsUI();
                    renderList();
                };
            });
        }

        function syncTabsUI() {
            overlay.querySelectorAll('.ef-audit-tab').forEach(t => {
                t.classList.toggle('active', t.getAttribute('data-tab') === activeTab);
            });
        }

        function renderList() {
            const filtered = getFiltered();
            if (!filtered.length) {
                listEl.innerHTML = `<div class="ef-audit-empty">No hay movimientos registrados para los filtros seleccionados.</div>`;
                return;
            }
            listEl.innerHTML = filtered.slice(0, 150).map(e => {
                const act = getActionMeta(e.accion);
                const m = getModuleMeta(e.modulo);
                const hasChanges = Array.isArray(e.cambios) && e.cambios.length > 0;
                return `
                    <div class="ef-audit-row" style="--ar-c:${act.color};">
                        <div class="ef-audit-row-top">
                            <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                                <span class="ef-audit-pill" style="background:${act.bg};color:${act.color};border-color:${act.border};">${act.icon} ${escapeHtml(act.label)}</span>
                                <strong style="font-size:13.5px;">${escapeHtml(e.entidadCodigo || e.entidadId || m.shortLabel)}</strong>
                                ${e.entidadTitulo ? `<span style="font-size:12.5px;opacity:0.85;">· ${escapeHtml(e.entidadTitulo)}</span>` : ''}
                                ${e.restaurado ? `<span class="ef-audit-pill" style="background:rgba(56,189,248,0.16);color:#38bdf8;border-color:rgba(56,189,248,0.4);">♻️ Restaurado</span>` : ''}
                            </div>
                            <div style="font-size:11.5px;color:#94a3b8;white-space:nowrap;">
                                ${escapeHtml(formatDateTime(e.fechaIso || e.timestamp))} · <strong>${escapeHtml(e.usuario?.nombre || 'Sistema')}</strong>
                            </div>
                        </div>
                        ${e.motivoCompleto ? `
                            <div class="ef-audit-motivo-box">
                                <strong>Motivo:</strong> ${escapeHtml(e.motivoCompleto)}
                            </div>
                        ` : (e.resumen ? `<div style="font-size:12.5px;opacity:0.85;">${escapeHtml(e.resumen)}</div>` : '')}
                        ${hasChanges ? `
                            <div class="ef-audit-changes-mini">
                                ${e.cambios.slice(0, 4).map(c => `<span class="ef-audit-change-tag"><strong>${escapeHtml(c.campo)}:</strong> ${escapeHtml(c.antes)} → ${escapeHtml(c.despues)}</span>`).join('')}
                                ${e.cambios.length > 4 ? `<span class="ef-audit-change-tag">+${e.cambios.length - 4} más</span>` : ''}
                            </div>
                        ` : ''}
                        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:2px;flex-wrap:wrap;">
                            <button type="button" class="ef-audit-act-btn ghost sm" data-act="detail" data-id="${escapeHtml(e.id)}">👁️ Ver detalle</button>
                            ${e.restaurable && !e.restaurado ? `<button type="button" class="ef-audit-act-btn primary sm" data-act="restore" data-id="${escapeHtml(e.id)}">♻️ Restaurar</button>` : ''}
                        </div>
                    </div>
                `;
            }).join('');

            listEl.querySelectorAll('[data-act="detail"]').forEach(btn => {
                btn.onclick = () => abrirDetalle(btn.getAttribute('data-id'), reloadData);
            });
            listEl.querySelectorAll('[data-act="restore"]').forEach(btn => {
                btn.onclick = () => restaurarRegistro(btn.getAttribute('data-id'), reloadData);
            });
        }

        async function reloadData() {
            listEl.innerHTML = `<div class="ef-audit-empty">Actualizando registros...</div>`;
            allEntries = await cargarRegistros({ modulo: isGlobal ? 'ALL' : mod.key, forceRemote: true });
            renderKpis();
            syncTabsUI();
            renderList();
        }

        overlay.querySelectorAll('.ef-audit-tab').forEach(tab => {
            tab.onclick = () => {
                activeTab = tab.getAttribute('data-tab');
                syncTabsUI();
                renderList();
            };
        });
        searchEl.oninput = renderList;
        desdeEl.onchange = renderList;
        hastaEl.onchange = renderList;
        overlay.querySelector('#efVisorReload').onclick = reloadData;
        overlay.querySelector('#efVisorExport').onclick = () => exportarCSV(getFiltered(), `registro_${mod.key}`);

        await reloadData();
    }

    // ------------------------------------------------------------------------
    // 11. BOTÓN 📋 REGISTRO EN CADA MÓDULO (SOLO ADMINISTRADOR)
    // ------------------------------------------------------------------------
    const mountedButtons = [];

    function countModuleBajas(moduloKey) {
        const list = readLocalLog();
        return list.filter(e =>
            e &&
            (moduloKey === 'ALL' || e.modulo === moduloKey) &&
            ['ELIMINACION', 'ELIMINACION_MASIVA', 'ANULACION'].includes(e.accion)
        ).length;
    }

    function refreshBadges() {
        mountedButtons.forEach(item => {
            if (!item.badgeEl || !document.body.contains(item.badgeEl)) return;
            const n = countModuleBajas(item.modulo);
            item.badgeEl.textContent = String(n);
            item.badgeEl.classList.toggle('zero', n === 0);
            item.badgeEl.title = `${n} eliminación(es)/anulación(es) en caché`;
        });
    }

    function crearBotonRegistro(moduloKey, targetOrOpts, maybeOpts) {
        if (!isAdmin()) return null;
        injectStyles();

        let container = null;
        let opts = {};
        if (typeof targetOrOpts === 'string') {
            container = document.querySelector(targetOrOpts);
            opts = maybeOpts || {};
        } else if (targetOrOpts instanceof HTMLElement) {
            container = targetOrOpts;
            opts = maybeOpts || {};
        } else {
            opts = targetOrOpts || {};
        }

        const mod = moduloKey === 'ALL' ? { key: 'ALL', shortLabel: 'Global' } : getModuleMeta(moduloKey);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ef-audit-btn ' + (opts.className || '');
        if (opts.id) btn.id = opts.id;
        btn.title = opts.title || `Ver historial, anulaciones y eliminaciones de ${mod.label || mod.shortLabel}`;

        const n = countModuleBajas(mod.key);
        btn.innerHTML = `<span>📋</span><span>${escapeHtml(opts.label || 'Registro')}</span><span class="ef-audit-badge ${n === 0 ? 'zero' : ''}">${n}</span>`;
        btn.addEventListener('click', () => {
            if (opts.openModuleDirect) {
                try {
                    if (window.parent && window.parent !== window) {
                        window.parent.postMessage({ type: 'OPEN_REGISTROS_MODULE', modulo: mod.key }, '*');
                        return;
                    }
                } catch (e) {}
            }
            abrirRegistro(mod.key, { initialTab: opts.initialTab || 'ALL' });
        });

        const badgeEl = btn.querySelector('.ef-audit-badge');
        mountedButtons.push({ modulo: mod.key, btn, badgeEl });

        if (container) {
            if (opts.prepend && container.firstChild) {
                container.insertBefore(btn, container.firstChild);
            } else {
                container.appendChild(btn);
            }
        }
        return btn;
    }

    // Escuchar actualizaciones desde otros iframes
    window.addEventListener('message', (event) => {
        if (event.data && event.data.type === 'AUDIT_LOG_UPDATED' && event.data.entry) {
            upsertLocalEntry(event.data.entry);
            refreshBadges();
        }
    });
    window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEY) refreshBadges();
    });

    // Exponer API Global
    window.ElectroFrioAudit = {
        MODULES,
        ACTION_META,
        SNAPSHOT_FIELD_LABELS,
        STORAGE_KEY,
        FIRESTORE_COLLECTION,
        isAdmin,
        getCurrentUser,
        getModuleMeta,
        getActionMeta,
        formatDateTime,
        escapeHtml,
        sanitizeSnapshot,
        calcularCambios,
        registrarEvento,
        confirmarAnulacion,
        cargarRegistros,
        obtenerRegistroPorId,
        restaurarRegistro,
        abrirRegistro,
        abrirDetalle,
        exportarCSV,
        crearBotonRegistro,
        refreshBadges,
        readLocalLog
    };
})();
