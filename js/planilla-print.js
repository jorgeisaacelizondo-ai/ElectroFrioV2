// Módulo compartido de impresión y exportación PDF de Planillas de Trabajo (PDT) y Broches
// Permite imprimir y descargar PDF directamente desde Panel Administrativo sin cambiar de pestaña.
(function (global) {
    'use strict';

    const ESTADOS_OPTIONS = [
        'NO REALIZADO',
        'REVISAR',
        'PRESUPUESTO',
        'ENVIAR',
        'ENVIADO',
        'COBRADO',
        'GARANTIA'
    ];

    const ESTADOS_TECNICO = [
        {
            value: 'LISTO PARA COBRAR',
            key: 'listo_para_cobrar',
            cls: 'est-tec-listo',
            icon: '✅',
            shortLabel: 'Listo para cobrar',
            fullLabel: 'Listo para cobrar',
            printColor: '#047857',
            printBg: '#ecfdf5',
            printBd: '#10b981'
        },
        {
            value: 'PENDIENTE / CONTINÚA',
            key: 'pendiente_continua',
            cls: 'est-tec-pendiente',
            icon: '⏳',
            shortLabel: 'Pendiente / Continúa',
            fullLabel: 'Pendiente / Continúa',
            printColor: '#b45309',
            printBg: '#fffbeb',
            printBd: '#f59e0b'
        },
        {
            value: 'EN OBRA',
            key: 'en_obra',
            cls: 'est-tec-obra',
            icon: '🏗️',
            shortLabel: 'En obra',
            fullLabel: 'En obra (Proyecto activo de múltiples visitas)',
            printColor: '#0369a1',
            printBg: '#f0f9ff',
            printBd: '#0284c7'
        },
        {
            value: 'PARA PRESUPUESTAR',
            key: 'para_presupuestar',
            cls: 'est-tec-presupuestar',
            icon: '📄',
            shortLabel: 'Para presupuestar',
            fullLabel: 'Para presupuestar',
            printColor: '#c2410c',
            printBg: '#fff7ed',
            printBd: '#ea580c'
        }
    ];

    const AREA_CATALOG = {
        electricidad:      { key: 'electricidad',      icon: '⚡', label: 'Electricidad' },
        refrigeracion:     { key: 'refrigeracion',     icon: '❄️', label: 'Refrigeración' },
        iluminacion:       { key: 'iluminacion',       icon: '💡', label: 'Iluminación' },
        electrodomesticos: { key: 'electrodomesticos', icon: '🔌', label: 'Electrodomésticos' },
        tecnologias:       { key: 'tecnologias',       icon: '📡', label: 'Tecnologías' },
        domotica:          { key: 'domotica',          icon: '🏠', label: 'Domótica' },
        tareas_varias:     { key: 'tareas_varias',     icon: '🛠️', label: 'Tareas varias' }
    };

    function escapeHtml(str) {
        return String(str ?? '').replace(/[&<>"']/g, ch => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[ch]));
    }

    function getLocalISODate(dateObj = new Date()) {
        const y = dateObj.getFullYear();
        const m = String(dateObj.getMonth() + 1).padStart(2, '0');
        const d = String(dateObj.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    function normalizeDateToISO(str) {
        if (!str || typeof str !== 'string') return '';
        const s = str.trim();
        if (s.includes('/')) {
            const parts = s.split('/');
            if (parts.length === 3) {
                const d = String(parseInt(parts[0], 10)).padStart(2, '0');
                const m = String(parseInt(parts[1], 10)).padStart(2, '0');
                const y = parts[2].length === 2 ? `20${parts[2]}` : parts[2];
                if (!isNaN(Number(d)) && !isNaN(Number(m)) && !isNaN(Number(y))) {
                    return `${y}-${m}-${d}`;
                }
            }
        } else if (s.includes('-')) {
            const parts = s.split('T')[0].split('-');
            if (parts.length === 3) {
                if (parts[0].length === 4) {
                    return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
                }
                return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
            }
        }
        return '';
    }

    function formatDateToAR(dStr) {
        if (!dStr) return '';
        if (typeof dStr === 'string' && dStr.includes('/')) return dStr;
        const iso = normalizeDateToISO(dStr);
        if (!iso) return String(dStr);
        const parts = iso.split('-');
        return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : String(dStr);
    }

    function getISOWeekAndYear(dateObj) {
        const d = new Date(Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()));
        const dayNum = d.getUTCDay() || 7;
        d.setUTCDate(d.getUTCDate() + 4 - dayNum);
        const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
        const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
        return { week: weekNo, year: d.getUTCFullYear() };
    }

    function getSheetWeekKey(p) {
        if (!p) return null;
        let d = null;
        const iso = normalizeDateToISO(p.date);
        if (iso) {
            const parts = iso.split('-');
            d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
        } else if (p.timestamp) {
            d = new Date(p.timestamp);
        }
        if (!d || isNaN(d.getTime())) return null;
        const wy = getISOWeekAndYear(d);
        return {
            key: `${wy.year}-W${String(wy.week).padStart(2, '0')}`,
            week: wy.week,
            year: wy.year,
            label: `Semana ${wy.week} (${wy.year})`
        };
    }

    function getPdtCodeForSheet(p) {
        if (!p) return 'PDT';
        if (p.status === 'Borrador') {
            const baseCode = p.originalPdtCode || (p.pdtCode && p.pdtCode !== 'Borrador' ? p.pdtCode : (typeof p.id === 'string' && p.id.startsWith('PDT-') ? p.id : ''));
            return baseCode ? `${baseCode} (Borrador)` : 'Borrador';
        }
        if (p.pdtCode && p.pdtCode !== 'Borrador') return p.pdtCode;
        if (p.originalPdtCode) return p.originalPdtCode;
        if (typeof p.id === 'string' && p.id.startsWith('PDT-')) return p.id;
        return p.id ? `#${String(p.id).slice(-6)}` : 'PDT';
    }

    function canonicalizeEstado(str) {
        const norm = String(str || 'NO REALIZADO').toUpperCase().trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (!norm || norm === 'NO REALIZADO' || norm === 'NO REALIZADOS') return 'NO REALIZADO';
        if (norm === 'ENVIAR/ENVIADO' || norm === 'ENVIAR / ENVIADO') return 'ENVIADO';
        if (ESTADOS_OPTIONS.includes(norm)) return norm;
        return String(str || '').toUpperCase().trim();
    }

    function resolveEstadoTecnicoInfo(raw) {
        const clean = String(raw || '').trim();
        if (!clean) return null;
        const norm = clean.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (norm.includes('LISTO') || norm.includes('COBRAR')) return ESTADOS_TECNICO[0];
        if (norm.includes('PENDIENTE') || norm.includes('CONTINUA')) return ESTADOS_TECNICO[1];
        if (norm.includes('OBRA')) return ESTADOS_TECNICO[2];
        if (norm.includes('PRESUPUEST')) return ESTADOS_TECNICO[3];
        return null;
    }

    function resolveAreaInfo(raw) {
        const clean = String(raw || '').trim();
        if (!clean) return null;
        const norm = clean.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (norm.includes('electrodom')) return AREA_CATALOG.electrodomesticos;
        if (norm.includes('refrig') || norm.includes('climatiz')) return AREA_CATALOG.refrigeracion;
        if (norm.includes('electr')) return AREA_CATALOG.electricidad;
        if (norm.includes('ilumin')) return AREA_CATALOG.iluminacion;
        if (norm.includes('tecnolog') || norm.includes('camara') || norm.includes('router')) return AREA_CATALOG.tecnologias;
        if (norm.includes('domot')) return AREA_CATALOG.domotica;
        if (norm.includes('tareas_varias') || norm.includes('tareas varias') || norm === 'varias') return AREA_CATALOG.tareas_varias;
        const pretty = clean.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
        const label = pretty === pretty.toUpperCase() && pretty.length > 3
            ? pretty.charAt(0) + pretty.slice(1).toLowerCase()
            : pretty;
        return { key: 'custom:' + norm, icon: '🏷️', label };
    }

    function extractPlanillaAreas(p) {
        if (!p) return [];
        const rawTokens = [];
        if (Array.isArray(p.areasData) && p.areasData.length > 0) {
            p.areasData.forEach(a => {
                if (!a) return;
                const k = String(a.areaKey || a.area || '').trim();
                if (k === 'otra' || !k) {
                    if (a.nombre && String(a.nombre).trim()) rawTokens.push(String(a.nombre).trim());
                    else if (k) rawTokens.push(k);
                } else {
                    rawTokens.push(k);
                }
            });
        }
        if (rawTokens.length === 0 && Array.isArray(p.areas) && p.areas.length > 0) {
            p.areas.forEach(a => {
                if (a && String(a).trim()) rawTokens.push(String(a).trim());
            });
        }
        if (rawTokens.length === 0 && typeof p.area === 'string' && p.area.trim()) {
            p.area.split(',').forEach(part => {
                if (part.trim()) rawTokens.push(part.trim());
            });
        }
        if (rawTokens.length === 0 && typeof p.techDetails === 'string' && p.techDetails.includes('Área:')) {
            const regex = /Área:\s*([^|\n]+)/gi;
            let m;
            while ((m = regex.exec(p.techDetails)) !== null) {
                const token = (m[1] || '').trim();
                if (token) rawTokens.push(token);
            }
        }
        const seen = new Set();
        const out = [];
        rawTokens.forEach(tok => {
            const info = resolveAreaInfo(tok);
            if (!info || seen.has(info.key)) return;
            seen.add(info.key);
            out.push(info);
        });
        return out;
    }

    function calculateHoursFromTimeRangeString(str) {
        if (!str) return 9;
        const s = String(str).toUpperCase().trim();
        const matches = [...s.matchAll(/(\d{1,2})(?::(\d{2}))?/g)];
        if (matches.length >= 2) {
            const h1 = parseInt(matches[0][1], 10);
            const m1 = matches[0][2] ? parseInt(matches[0][2], 10) : 0;
            const h2 = parseInt(matches[1][1], 10);
            const m2 = matches[1][2] ? parseInt(matches[1][2], 10) : 0;
            if (!isNaN(h1) && !isNaN(h2) && h1 >= 0 && h1 <= 24 && h2 >= 0 && h2 <= 24) {
                let diffMins = (h2 * 60 + m2) - (h1 * 60 + m1);
                if (diffMins <= 0) diffMins += 24 * 60;
                return diffMins / 60;
            }
        }
        return 9;
    }

    function comparePlanillasChronoAsc(a, b) {
        const isoA = normalizeDateToISO(a?.date);
        const isoB = normalizeDateToISO(b?.date);
        const dA = isoA ? new Date(isoA + 'T00:00:00').getTime() : (a?.timestamp ? new Date(a.timestamp).getTime() : 0) || 0;
        const dB = isoB ? new Date(isoB + 'T00:00:00').getTime() : (b?.timestamp ? new Date(b.timestamp).getTime() : 0) || 0;
        if (dA !== dB) return dA - dB;
        const tA = String(a?.horaEntrada || a?.timeRange || '');
        const tB = String(b?.horaEntrada || b?.timeRange || '');
        if (tA !== tB) return tA.localeCompare(tB);
        return String(a?.pdtCode || a?.id || '').localeCompare(String(b?.pdtCode || b?.id || ''));
    }

    function readContextCollections(options) {
        let clientes = Array.isArray(options?.clientes) ? options.clientes : null;
        let ordenesTrabajo = Array.isArray(options?.ordenesTrabajo) ? options.ordenesTrabajo : null;
        if (!clientes || clientes.length === 0) {
            try { clientes = JSON.parse(localStorage.getItem('electrofrio_clients') || '[]'); } catch (e) { clientes = []; }
        }
        if (!ordenesTrabajo || ordenesTrabajo.length === 0) {
            try { ordenesTrabajo = JSON.parse(localStorage.getItem('electrofrio_workorders') || '[]'); } catch (e) { ordenesTrabajo = []; }
        }
        return {
            clientes: Array.isArray(clientes) ? clientes : [],
            ordenesTrabajo: Array.isArray(ordenesTrabajo) ? ordenesTrabajo : []
        };
    }

    function getPlanillaSheetCss() {
        return `
            .pdt-pdf-sheet { font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif; color: #111; line-height: 1.5; background: #fff; width: 100%; text-align: left; box-sizing: border-box; }
            .pdt-pdf-sheet * { box-sizing: border-box; }
            .pdt-pdf-header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #00c0ff; padding-bottom: 15px; margin-bottom: 20px; gap: 12px; }
            .pdt-pdf-title { font-size: 20px; font-weight: 800; color: #0b192c; letter-spacing: 0.5px; }
            .pdt-pdf-code-box { display: flex; flex-direction: column; align-items: stretch; gap: 5px; flex-shrink: 0; }
            .pdt-pdf-code { font-size: 20px; font-weight: bold; color: #0088cc; border: 2px solid #0088cc; padding: 4px 12px; border-radius: 6px; white-space: nowrap; text-align: center; }
            .pdt-pdf-week { font-size: 12px; font-weight: 700; color: #0b192c; background: #e6f6fd; border: 1px solid #0088cc; padding: 2px 10px; border-radius: 4px; white-space: nowrap; text-align: center; letter-spacing: 0.3px; }
            .pdt-pdf-section { margin-bottom: 18px; border: 1px solid #ccc; padding: 14px 18px; border-radius: 8px; background: #fafafa; }
            .pdt-pdf-section-title { font-size: 12px; font-weight: bold; text-transform: uppercase; color: #0088cc; border-bottom: 1px solid #ddd; padding-bottom: 6px; margin-bottom: 12px; }
            .pdt-pdf-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
            .pdt-pdf-grid-2 > div { min-width: 0; }
            .pdt-pdf-label { font-size: 10px; text-transform: uppercase; color: #666; font-weight: bold; }
            .pdt-pdf-val { font-size: 13px; font-weight: 600; color: #111; margin-top: 2px; overflow-wrap: anywhere; word-break: break-word; }
            .pdt-page-wrapper:not(:last-child) { page-break-after: always; break-after: page; margin-bottom: 32px; padding-bottom: 24px; border-bottom: 2px dashed #d0d7de; }
            .pdt-broche-tag { font-size: 11px; font-weight: 700; color: #5b21b6; background: #f3e8ff; border: 1px solid #8b5cf6; padding: 2px 10px; border-radius: 4px; white-space: nowrap; text-align: center; }
            .pdt-broche-kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 16px; }
            .pdt-broche-kpi { border: 1px solid #cbd5e1; border-top: 3px solid #6d28d9; border-radius: 8px; padding: 10px 12px; background: #f8fafc; }
            .pdt-broche-kpi-label { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #475569; }
            .pdt-broche-kpi-val { font-size: 18px; font-weight: 800; color: #0f172a; margin-top: 2px; }
            .pdt-broche-kpi-sub { font-size: 10px; color: #64748b; margin-top: 2px; }
            .pdt-broche-table { width: 100%; border-collapse: collapse; font-size: 11px; }
            .pdt-broche-table th { background: #eef2ff; color: #1e293b; text-transform: uppercase; font-size: 9.5px; font-weight: 800; padding: 6px; border: 1px solid #cbd5e1; text-align: left; }
            .pdt-broche-table td { padding: 6px; border: 1px solid #cbd5e1; vertical-align: top; color: #111; word-break: break-word; }
            .pdt-broche-table tr:nth-child(even) td { background: #f8fafc; }
        `;
    }

    function getPlanillaPrintCss() {
        return `
            body { font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif; color: #111; padding: 30px; line-height: 1.5; background: #fff; margin: 0; }
            ${getPlanillaSheetCss()}
            @media print {
                body { padding: 0; background: #fff; }
                .no-print { display: none !important; }
                .pdt-pdf-section { background: #fff; border: 1px solid #aaa; }
                .pdt-broche-kpi, .pdt-broche-table th, .pdt-broche-tag { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                .pdt-page-wrapper:not(:last-child) { margin-bottom: 0; padding-bottom: 0; border-bottom: none; }
            }
        `;
    }

    function buildPlanillaPrintSheetHtml(p, logoSrc, options = {}) {
        const { clientes, ordenesTrabajo } = readContextCollections(options);
        const ord = ordenesTrabajo.find(o => o && o.id === p.orderId);
        const clientObj = clientes.find(c => c && (c.id === p.clientId || (c.name && p.client && c.name.toLowerCase() === p.client.toLowerCase())));
        const clientName = clientObj ? clientObj.name : (p.client || (ord ? ord.client : 'Cliente Particular'));
        const clientAddress = p.address || p.domicilio || (clientObj ? clientObj.address : (ord ? ord.address : ''));
        const clientPhone = clientObj ? clientObj.phone : '';
        const pdtCode = p.pdtCode || getPdtCodeForSheet(p);
        const dateFormatted = formatDateToAR(p.date);
        const weekInfo = getSheetWeekKey(p);
        const weekBadgeHtml = weekInfo ? `<div class="pdt-pdf-week">Semana ${weekInfo.week}</div>` : '';
        const brocheTagHtml = (options && options.brocheTag)
            ? `<div class="pdt-broche-tag">${escapeHtml(options.brocheTag)}</div>`
            : '';

        const rawTimeStr = p.horaEntrada && p.horaSalida
            ? `${p.horaEntrada}HS - ${p.horaSalida}HS`
            : (p.timeRange || (ord && ord.time ? (ord.time.includes('-') || ord.time.toLowerCase().includes('a') ? ord.time : `${ord.time}HS - 17:00HS`) : '08:00HS - 17:00HS'));
        const timeRange = rawTimeStr;
        const techs = Array.isArray(p.technicians) && p.technicians.length > 0
            ? p.technicians.join(', ')
            : (p.completedBy || (ord && ord.assignees ? ord.assignees.join(', ') : 'Técnico'));

        const basePriceConfig = parseFloat(localStorage.getItem('electrofrio_pdt_base_price')) || 6000;
        const multiplierConfig = parseFloat(localStorage.getItem('electrofrio_pdt_multiplier')) || 2.5;

        let numCollabs = 1;
        if (Array.isArray(p.technicians) && p.technicians.length > 0) {
            numCollabs = p.technicians.length;
        } else if (p.completedBy) {
            const collabsArray = p.completedBy.split(',').filter(s => s.trim() !== '');
            if (collabsArray.length > 0) numCollabs = collabsArray.length;
        } else if (ord && ord.assignees && ord.assignees.length > 0) {
            numCollabs = ord.assignees.length;
        }

        const hoursWorked = calculateHoursFromTimeRangeString(rawTimeStr);
        const calculatedPrice = basePriceConfig * numCollabs * hoursWorked * multiplierConfig;
        const formattedPrice = Math.round(calculatedPrice).toLocaleString('es-AR');
        const formattedHours = hoursWorked % 1 === 0 ? hoursWorked.toFixed(0) : hoursWorked.toFixed(1);

        let formattedTechDetailsHtml = 'Sin detalles técnicos registrados.';
        if (p.techDetails) {
            const blocks = String(p.techDetails).split('||').map(b => b.trim()).filter(Boolean);
            if (blocks.length > 0) {
                formattedTechDetailsHtml = blocks.map((b, idx) => {
                    const normalizedBlock = b.replace(/^(\[[^\]]+\])\s*-\s*/, '$1 | ');
                    const lines = normalizedBlock.split('|').map(s => s.trim()).filter(Boolean);
                    const blockContent = lines.map((line, lIdx) => {
                        let lineHtml = line;
                        if (/^(Área:|Area:|\[[^\]]+\])/i.test(lineHtml)) {
                            const cleanArea = lineHtml.replace(/^\[([^\]]+)\]$/, 'Área: $1');
                            lineHtml = `<strong style="color: #0b192c; font-size: 13.5px;">${cleanArea}</strong>`;
                        } else if (/^(Trabajos:)/i.test(lineHtml)) {
                            let trabajosText = lineHtml.replace(/^(Trabajos:)\s*/i, '').trim();
                            trabajosText = trabajosText
                                .replace(/([(\[](?:Zona|Ubicación|Ubicacion|Sector):\s*[^)\]]+[)\]])\s*[,;.]?\s*(?=[^\s])/gi, '$1\n')
                                .replace(/\)\s*,\s*/g, ')\n')
                                .split(/\n/)
                                .flatMap(part => {
                                    if (!/[(\[](?:Zona|Ubicación|Ubicacion|Sector):/i.test(part) && part.includes(',')) {
                                        return part.split(',').map(s => s.trim()).filter(Boolean);
                                    }
                                    return [part.trim()];
                                })
                                .filter(Boolean)
                                .join('\n');
                            lineHtml = `<strong style="color: #0b192c; font-size: 13px; display: block; margin-bottom: 2px;">Trabajos:</strong>${trabajosText}`;
                        } else {
                            lineHtml = lineHtml
                                .split(/\s*;\s*(?=Eq[^;:]*:)/i)
                                .map(s => s.trim())
                                .join('\n');
                            lineHtml = lineHtml.replace(/([(\[](?:Zona|Ubicación|Ubicacion|Sector):\s*[^)\]]+[)\]])\s*[,;.]?\s*(?=[^\s])/gi, '$1\n');
                        }
                        return `<div style="${lIdx > 0 ? 'margin-top: 6px;' : ''} line-height: 1.5; white-space: pre-wrap;">${lineHtml}</div>`;
                    }).join('');

                    return `<div style="${idx > 0 ? 'margin-top: 14px; padding-top: 12px; border-top: 1.5px dashed #bbb;' : ''}">${blockContent}</div>`;
                }).join('');
            }
        }

        let formattedSparePartsHtml = 'Ninguno';
        if (p.spareParts && String(p.spareParts).trim()) {
            const spParts = String(p.spareParts).split('|').map(s => s.trim()).filter(Boolean);
            if (spParts.length > 0) {
                formattedSparePartsHtml = spParts.map((sp, sIdx) =>
                    `<div style="${sIdx > 0 ? 'margin-top: 4px;' : ''} line-height: 1.5; white-space: pre-wrap;">${sp}</div>`
                ).join('');
            }
        }

        let formattedGastoRepuestosHtml = 'Ninguno';
        const rawGastoRep = (p.gastoRepuestos && String(p.gastoRepuestos).trim())
            ? String(p.gastoRepuestos).trim()
            : (Array.isArray(p.gastoRepuestosList) && p.gastoRepuestosList.length > 0 ? p.gastoRepuestosList.join(', ') : '');
        if (rawGastoRep) {
            const grParts = rawGastoRep.split('|').map(s => s.trim()).filter(Boolean);
            if (grParts.length > 0) {
                formattedGastoRepuestosHtml = grParts.map((gr, gIdx) =>
                    `<div style="${gIdx > 0 ? 'margin-top: 4px;' : ''} line-height: 1.5; white-space: pre-wrap;">${gr}</div>`
                ).join('');
            }
        }

        let formattedObservationsHtml = 'Sin observaciones adicionales.';
        if (p.observations && String(p.observations).trim()) {
            const obsParts = String(p.observations).split('|').map(s => s.trim()).filter(Boolean);
            if (obsParts.length > 0) {
                formattedObservationsHtml = obsParts.map((obs, oIdx) =>
                    `<div style="${oIdx > 0 ? 'margin-top: 4px;' : ''} line-height: 1.5; white-space: pre-wrap;">${obs}</div>`
                ).join('');
            }
        }

        const isAdminForPrint = (localStorage.getItem('electrofrio_role') || 'Colaborador') === 'Administrador';
        const adminComprobanteHtml = isAdminForPrint ? `
                <div style="margin-bottom: 20px; padding: 12px 16px; border: 1.5px dashed #555; border-radius: 6px; background: #fafafa; font-size: 11px; font-weight: 700; color: #111; text-transform: uppercase;">
                    <div style="margin-bottom: 10px; display: flex; align-items: baseline; gap: 6px;">
                        <span style="white-space: nowrap;">MANO DE OBRA REALIZADA - COMPROBANTE:</span>
                        <span style="flex: 1; border-bottom: 1px dotted #333; min-height: 14px; padding-left: 8px; font-size: 13px; font-weight: 800; color: #d32f2f; letter-spacing: 0.5px; display: inline-block;">${p.manoObra ? escapeHtml(p.manoObra) : '&nbsp;'}</span>
                    </div>
                    <div style="display: flex; align-items: baseline; gap: 6px;">
                        <span style="white-space: nowrap;">MATERIALES UTILIZADOS - COMPROBANTE:</span>
                        <span style="flex: 1; border-bottom: 1px dotted #333; min-height: 14px; padding-left: 8px; font-size: 13px; font-weight: 800; color: #d32f2f; letter-spacing: 0.5px; display: inline-block;">${p.materiales ? escapeHtml(p.materiales) : '&nbsp;'}</span>
                    </div>
                    <div style="margin-top: 10px; padding-top: 8px; border-top: 1px dotted #bbb; display: flex; justify-content: space-between; align-items: center; font-size: 10px; font-weight: 400; color: #666; text-transform: none; letter-spacing: 0;">
                        <span style="font-style: italic;">Precio de referencia sugerido: ${basePriceConfig.toLocaleString('es-AR')} × ${numCollabs} ${numCollabs === 1 ? 'colaborador' : 'colaboradores'} × ${formattedHours}hs × ${multiplierConfig}</span>
                        <span style="font-weight: 600; color: #555; font-size: 11px; white-space: nowrap; margin-left: 12px;">$${formattedPrice} ARS</span>
                    </div>
                </div>
        ` : '';

        const tecInfo = resolveEstadoTecnicoInfo(p.estadoTecnico);

        return {
            pdtCode,
            html: `
                <div class="pdt-pdf-sheet">
                    <div class="pdt-pdf-header">
                        <div style="display: flex; align-items: center; gap: 15px;">
                            <img src="${logoSrc}" alt="ElectroFrío Logo" style="height: 55px; max-width: 180px; object-fit: contain;">
                            <div class="pdt-pdf-title">PLANILLA DE TRABAJO TECNICO</div>
                        </div>
                        <div class="pdt-pdf-code-box">
                            <div class="pdt-pdf-code">${escapeHtml(pdtCode)}</div>
                            ${weekBadgeHtml}
                            ${brocheTagHtml}
                        </div>
                    </div>

                    ${adminComprobanteHtml}

                    <div class="pdt-pdf-section">
                        <div class="pdt-pdf-section-title">Información General del Servicio - ${escapeHtml(p.cargado_por || '-')}</div>
                        <div class="pdt-pdf-grid-2">
                            <div><div class="pdt-pdf-label">Fecha de Registro</div><div class="pdt-pdf-val">${escapeHtml(dateFormatted)}</div></div>
                            <div><div class="pdt-pdf-label">Rango Horario de Trabajo</div><div class="pdt-pdf-val">${escapeHtml(timeRange)}</div></div>
                            <div><div class="pdt-pdf-label">Cliente / Razón Social</div><div class="pdt-pdf-val">${escapeHtml(clientName)}</div></div>
                            <div><div class="pdt-pdf-label">Domicilio del Servicio</div><div class="pdt-pdf-val">${escapeHtml(clientAddress)}</div></div>
                            <div><div class="pdt-pdf-label">Teléfono de Contacto</div><div class="pdt-pdf-val">${escapeHtml(clientPhone || 'No registrado')}</div></div>
                            <div><div class="pdt-pdf-label">Técnicos / Colaboradores Intervinientes</div><div class="pdt-pdf-val">${escapeHtml(techs)} (${numCollabs})</div></div>
                        </div>
                    </div>

                    <div class="pdt-pdf-section">
                        <div class="pdt-pdf-section-title">Detalles Técnicos y Trabajos Realizados</div>
                        <div class="pdt-pdf-val" style="font-weight: normal; font-size: 13px;">${formattedTechDetailsHtml}</div>
                    </div>

                    <div class="pdt-pdf-section">
                        <div class="pdt-pdf-section-title">Repuestos y Materiales Utilizados (Electrofrio)</div>
                        <div class="pdt-pdf-val" style="font-weight: normal; font-size: 13px;">${formattedSparePartsHtml}</div>
                    </div>

                    <div class="pdt-pdf-section">
                        <div class="pdt-pdf-section-title">Gasto de Repuestos y Materiales Utilizados</div>
                        <div class="pdt-pdf-val" style="font-weight: normal; font-size: 13px;">${formattedGastoRepuestosHtml}</div>
                    </div>

                    <div class="pdt-pdf-section" style="${tecInfo ? '' : 'margin-bottom: 0;'}">
                        <div class="pdt-pdf-section-title">Observaciones y Recomendaciones</div>
                        <div class="pdt-pdf-val" style="font-weight: normal; font-size: 13px;">${formattedObservationsHtml}</div>
                    </div>

                    ${tecInfo ? `
                    <div class="pdt-pdf-section" style="margin-bottom: 0; background: ${tecInfo.printBg}; border-color: ${tecInfo.printBd}; border-left: 4px solid ${tecInfo.printBd}; -webkit-print-color-adjust: exact; print-color-adjust: exact;">
                        <div class="pdt-pdf-section-title" style="color: ${tecInfo.printColor}; border-bottom-color: ${tecInfo.printBd};">Estado Técnico del Trabajo</div>
                        <div class="pdt-pdf-val" style="color: ${tecInfo.printColor}; font-size: 14px; font-weight: 800; letter-spacing: 0.2px;">${tecInfo.icon} ${escapeHtml(tecInfo.fullLabel.toUpperCase())}</div>
                    </div>` : ''}
                </div>
            `
        };
    }

    function buildBrocheCoverSheetHtml(brocheId, members, logoSrc, overrideName = '', options = {}) {
        const { clientes, ordenesTrabajo } = readContextCollections(options);
        const ordered = [...(members || [])].sort(comparePlanillasChronoAsc);
        const basePriceConfig = parseFloat(localStorage.getItem('electrofrio_pdt_base_price')) || 6000;
        const multiplierConfig = parseFloat(localStorage.getItem('electrofrio_pdt_multiplier')) || 2.5;

        const brocheNombre = (overrideName || ordered.find(m => m.brocheNombre && m.brocheNombre.trim())?.brocheNombre || '').trim();
        const clientsSet = new Set();
        const addressesSet = new Set();
        const phonesSet = new Set();
        const techsSet = new Set();
        const areasMap = new Map();

        let totalHours = 0;
        let totalManHours = 0;
        let totalSuggestedPrice = 0;

        const materialsByVisit = [];
        const gastoRepByVisit = [];

        const visitRowsHtml = ordered.map((p, idx) => {
            const ord = ordenesTrabajo.find(o => o && o.id === p.orderId);
            const clientObj = clientes.find(c => c && (c.id === p.clientId || (c.name && p.client && c.name.toLowerCase() === p.client.toLowerCase())));
            const clientName = clientObj ? clientObj.name : (p.client || (ord ? ord.client : 'Cliente Particular'));
            const clientAddress = (p.address || p.domicilio || (clientObj ? clientObj.address : (ord ? ord.address : '')) || '').trim();
            const clientPhone = clientObj && clientObj.phone ? clientObj.phone : '';

            if (clientName) clientsSet.add(clientName);
            if (clientAddress && clientAddress !== 'Sin especificar') addressesSet.add(clientAddress);
            if (clientPhone) phonesSet.add(clientPhone);

            const rawTimeStr = p.horaEntrada && p.horaSalida
                ? `${p.horaEntrada}HS - ${p.horaSalida}HS`
                : (p.timeRange || (ord && ord.time ? (ord.time.includes('-') || ord.time.toLowerCase().includes('a') ? ord.time : `${ord.time}HS - 17:00HS`) : '08:00HS - 17:00HS'));

            let techsArr = [];
            if (Array.isArray(p.technicians) && p.technicians.length > 0) {
                techsArr = p.technicians.filter(Boolean);
            } else if (p.completedBy) {
                techsArr = p.completedBy.split(',').map(s => s.trim()).filter(Boolean);
            } else if (ord && Array.isArray(ord.assignees) && ord.assignees.length > 0) {
                techsArr = ord.assignees.filter(Boolean);
            }
            techsArr.forEach(t => techsSet.add(t));
            const numCollabs = Math.max(1, techsArr.length);

            extractPlanillaAreas(p).forEach(a => {
                if (!areasMap.has(a.key)) areasMap.set(a.key, `${a.icon} ${a.label}`);
            });

            const hrs = calculateHoursFromTimeRangeString(rawTimeStr);
            totalHours += hrs;
            totalManHours += hrs * numCollabs;
            totalSuggestedPrice += basePriceConfig * numCollabs * hrs * multiplierConfig;

            const code = getPdtCodeForSheet(p);
            const dateFmt = formatDateToAR(p.date) || '-';
            const hrsFmt = hrs % 1 === 0 ? hrs.toFixed(0) : hrs.toFixed(1);
            const tecInfo = resolveEstadoTecnicoInfo(p.estadoTecnico);

            const spRaw = (p.spareParts && String(p.spareParts).trim() && String(p.spareParts).trim().toLowerCase() !== 'ninguno')
                ? String(p.spareParts).trim()
                : (Array.isArray(p.materialsList) && p.materialsList.length > 0 ? p.materialsList.join(', ') : '');
            if (spRaw) materialsByVisit.push({ code, dateFmt, text: spRaw });

            const grRaw = (p.gastoRepuestos && String(p.gastoRepuestos).trim() && String(p.gastoRepuestos).trim().toLowerCase() !== 'ninguno')
                ? String(p.gastoRepuestos).trim()
                : (Array.isArray(p.gastoRepuestosList) && p.gastoRepuestosList.length > 0 ? p.gastoRepuestosList.join(', ') : '');
            if (grRaw) gastoRepByVisit.push({ code, dateFmt, text: grRaw });

            return `
                <tr>
                    <td style="text-align: center; font-weight: 700;">${idx + 1}</td>
                    <td style="white-space: nowrap;"><strong>${escapeHtml(dateFmt)}</strong><div style="font-size: 9.5px; color: #555;">${escapeHtml(rawTimeStr)}</div></td>
                    <td style="font-weight: 700; color: #0088cc; white-space: nowrap;">${escapeHtml(code)}</td>
                    <td>${escapeHtml(techsArr.join(', ') || 'Técnico')}</td>
                    <td style="text-align: center; white-space: nowrap; font-weight: 700;">${hrsFmt} hs</td>
                    <td>${tecInfo ? `${tecInfo.icon} ${escapeHtml(tecInfo.shortLabel)}` : '-'}</td>
                    <td style="font-weight: 700; color: #b91c1c;">${escapeHtml((p.manoObra || '').trim() || '-')}</td>
                    <td style="font-weight: 700; color: #b91c1c;">${escapeHtml((p.materiales || '').trim() || '-')}</td>
                </tr>
            `;
        }).join('');

        const firstDate = formatDateToAR(ordered[0]?.date) || '-';
        const lastDate = formatDateToAR(ordered[ordered.length - 1]?.date) || '-';
        const periodStr = firstDate === lastDate ? firstDate : `Del ${firstDate} al ${lastDate}`;
        const estadoPaquete = canonicalizeEstado(ordered[ordered.length - 1]?.estadoPDT);
        const totalHoursFmt = totalHours % 1 === 0 ? totalHours.toFixed(0) : totalHours.toFixed(1);
        const totalManHoursFmt = totalManHours % 1 === 0 ? totalManHours.toFixed(0) : totalManHours.toFixed(1);
        const totalPriceFmt = Math.round(totalSuggestedPrice).toLocaleString('es-AR');

        const materialsHtml = materialsByVisit.length > 0
            ? materialsByVisit.map(item => `
                <div style="margin-bottom: 6px; line-height: 1.45;">
                    <strong style="color: #0088cc;">${escapeHtml(item.code)} (${escapeHtml(item.dateFmt)}):</strong>
                    <span>${escapeHtml(item.text)}</span>
                </div>
            `).join('')
            : `<div style="color: #666;">Ninguno registrado.</div>`;

        const gastoRepHtml = gastoRepByVisit.length > 0
            ? gastoRepByVisit.map(item => `
                <div style="margin-bottom: 6px; line-height: 1.45;">
                    <strong style="color: #0088cc;">${escapeHtml(item.code)} (${escapeHtml(item.dateFmt)}):</strong>
                    <span>${escapeHtml(item.text)}</span>
                </div>
            `).join('')
            : `<div style="color: #666;">Ninguno registrado.</div>`;

        return `
            <div class="pdt-pdf-sheet">
                <div class="pdt-pdf-header" style="border-bottom-color: #6d28d9;">
                    <div style="display: flex; align-items: center; gap: 15px;">
                        <img src="${logoSrc}" alt="ElectroFrío Logo" style="height: 55px; max-width: 180px; object-fit: contain;">
                        <div>
                            <div class="pdt-pdf-title">RESUMEN DE PLANILLAS ABROCHADAS</div>
                            ${brocheNombre ? `<div style="font-size: 13px; font-weight: 700; color: #5b21b6; margin-top: 2px;">${escapeHtml(brocheNombre)}</div>` : ''}
                        </div>
                    </div>
                    <div class="pdt-pdf-code-box">
                        <div class="pdt-pdf-code" style="color: #5b21b6; border-color: #6d28d9;">📎 ${escapeHtml(brocheId)}</div>
                        <div class="pdt-broche-tag">${ordered.length} Visitas / PDT</div>
                    </div>
                </div>

                <div class="pdt-broche-kpi-grid">
                    <div class="pdt-broche-kpi">
                        <div class="pdt-broche-kpi-label">Planillas Abrochadas</div>
                        <div class="pdt-broche-kpi-val">${ordered.length} PDT</div>
                        <div class="pdt-broche-kpi-sub">${escapeHtml(periodStr)}</div>
                    </div>
                    <div class="pdt-broche-kpi">
                        <div class="pdt-broche-kpi-label">Horas Totales</div>
                        <div class="pdt-broche-kpi-val">${totalHoursFmt} hs</div>
                        <div class="pdt-broche-kpi-sub">${totalManHoursFmt} hs-técnico acumuladas</div>
                    </div>
                    <div class="pdt-broche-kpi">
                        <div class="pdt-broche-kpi-label">Referencia Sugerida Total</div>
                        <div class="pdt-broche-kpi-val">$${totalPriceFmt}</div>
                        <div class="pdt-broche-kpi-sub">Suma de referencia de las ${ordered.length} visitas</div>
                    </div>
                </div>

                <div class="pdt-pdf-section">
                    <div class="pdt-pdf-section-title" style="color: #5b21b6;">Información General del Paquete</div>
                    <div class="pdt-pdf-grid-2">
                        <div><div class="pdt-pdf-label">Cliente / Razón Social</div><div class="pdt-pdf-val">${escapeHtml(Array.from(clientsSet).join(' / ') || 'Cliente Particular')}</div></div>
                        <div><div class="pdt-pdf-label">Estado Administrativo</div><div class="pdt-pdf-val">${escapeHtml(estadoPaquete)}</div></div>
                        <div><div class="pdt-pdf-label">Domicilio(s) del Servicio</div><div class="pdt-pdf-val">${escapeHtml(Array.from(addressesSet).join(' · ') || 'Sin especificar')}</div></div>
                        <div><div class="pdt-pdf-label">Teléfono de Contacto</div><div class="pdt-pdf-val">${escapeHtml(Array.from(phonesSet).join(' / ') || 'No registrado')}</div></div>
                        <div><div class="pdt-pdf-label">Áreas Intervenidas</div><div class="pdt-pdf-val">${escapeHtml(Array.from(areasMap.values()).join(' · ') || '-')}</div></div>
                        <div><div class="pdt-pdf-label">Técnicos / Colaboradores</div><div class="pdt-pdf-val">${escapeHtml(Array.from(techsSet).join(', ') || '-')}</div></div>
                    </div>
                </div>

                <div class="pdt-pdf-section">
                    <div class="pdt-pdf-section-title" style="color: #5b21b6;">Detalle Cronológico por Visita (Mano de Obra y Materiales por PDT)</div>
                    <table class="pdt-broche-table">
                        <thead>
                            <tr>
                                <th style="width: 24px; text-align: center;">#</th>
                                <th>Fecha / Horario</th>
                                <th>PDT</th>
                                <th>Técnicos</th>
                                <th style="text-align: center;">Hs</th>
                                <th>Est. Técnico</th>
                                <th>Mano de Obra</th>
                                <th>Materiales</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${visitRowsHtml}
                        </tbody>
                    </table>
                </div>

                <div class="pdt-pdf-section">
                    <div class="pdt-pdf-section-title" style="color: #5b21b6;">Materiales y Repuestos Consolidados (ElectroFrío)</div>
                    <div class="pdt-pdf-val" style="font-weight: normal; font-size: 12.5px;">${materialsHtml}</div>
                </div>

                <div class="pdt-pdf-section" style="margin-bottom: 0;">
                    <div class="pdt-pdf-section-title" style="color: #5b21b6;">Gasto de Repuestos y Materiales Consolidados (Otro local)</div>
                    <div class="pdt-pdf-val" style="font-weight: normal; font-size: 12.5px;">${gastoRepHtml}</div>
                </div>
            </div>
        `;
    }

    let cachedLogoDataUrl = null;
    async function getLogoDataUrl(logoRelativePath = '../assets/logo.png') {
        if (cachedLogoDataUrl) return cachedLogoDataUrl;
        const logoUrl = new URL(logoRelativePath, window.location.href).href;
        try {
            const res = await fetch(logoUrl);
            if (!res.ok) return logoUrl;
            const blob = await res.blob();
            cachedLogoDataUrl = await new Promise((resolve) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result || logoUrl);
                reader.onerror = () => resolve(logoUrl);
                reader.readAsDataURL(blob);
            });
            return cachedLogoDataUrl;
        } catch (e) {
            return logoUrl;
        }
    }

    function findSafeCanvasBreakY(canvas, startY, targetEndY) {
        const minY = Math.max(startY + Math.floor((targetEndY - startY) * 0.65), targetEndY - 220);
        if (targetEndY <= minY) return targetEndY;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return targetEndY;

        const w = canvas.width;
        const xStart = Math.floor(w * 0.04);
        const xEnd = Math.ceil(w * 0.96);
        const scanHeight = targetEndY - minY;
        const imgData = ctx.getImageData(0, minY, w, scanHeight).data;

        let consecutiveBlank = 0;
        for (let y = scanHeight - 1; y >= 0; y--) {
            const rowOffset = y * w * 4;
            let isBlankRow = true;
            for (let x = xStart; x < xEnd; x += 2) {
                const idx = rowOffset + x * 4;
                if (imgData[idx] < 244 || imgData[idx + 1] < 244 || imgData[idx + 2] < 244) {
                    isBlankRow = false;
                    break;
                }
            }
            if (isBlankRow) {
                consecutiveBlank++;
                if (consecutiveBlank >= 4) return minY + y + 2;
            } else {
                consecutiveBlank = 0;
            }
        }
        return targetEndY;
    }

    function printPlanilla(p, options = {}) {
        if (!p) return false;
        const notify = typeof options.onToast === 'function' ? options.onToast : () => {};
        const logoUrl = new URL(options.logoPath || '../assets/logo.png', window.location.href).href;
        const { pdtCode, html } = buildPlanillaPrintSheetHtml(p, logoUrl, options);

        const printWindow = window.open('', '_blank', 'width=900,height=800');
        if (!printWindow) {
            notify('Habilitá las ventanas emergentes para imprimir la planilla', 'error');
            return false;
        }
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>Planilla de Trabajo ${escapeHtml(pdtCode)}</title>
                <style>${getPlanillaPrintCss()}</style>
            </head>
            <body>
                <div class="no-print" style="margin-bottom: 20px; text-align: right;">
                    <button onclick="window.print()" style="padding: 10px 20px; background: #0088cc; color: white; border: none; border-radius: 6px; font-weight: bold; cursor: pointer; font-size: 14px;">🖨️ Imprimir / Guardar en PDF</button>
                </div>
                ${html}
            </body>
            </html>
        `);
        printWindow.document.close();
        return true;
    }

    function printBroche(brocheId, members, options = {}) {
        const notify = typeof options.onToast === 'function' ? options.onToast : () => {};
        const ordered = [...(members || [])].filter(Boolean).sort(comparePlanillasChronoAsc);
        if (ordered.length < 2) {
            notify('No se encontraron al menos 2 planillas en este broche.', 'error');
            return false;
        }

        const logoUrl = new URL(options.logoPath || '../assets/logo.png', window.location.href).href;
        const overrideName = options.overrideName || '';
        const coverHtml = buildBrocheCoverSheetHtml(brocheId, ordered, logoUrl, overrideName, options);
        const sheetsHtml = ordered.map((p, idx) => {
            const { html } = buildPlanillaPrintSheetHtml(p, logoUrl, {
                ...options,
                brocheTag: `📎 ${brocheId} · Visita ${idx + 1} de ${ordered.length}`
            });
            return `<div class="pdt-page-wrapper">${html}</div>`;
        }).join('');

        const printWindow = window.open('', '_blank', 'width=960,height=860');
        if (!printWindow) {
            notify('Habilitá las ventanas emergentes para imprimir el broche', 'error');
            return false;
        }
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>Broche ${escapeHtml(brocheId)} (${ordered.length} PDT)</title>
                <style>${getPlanillaPrintCss()}</style>
            </head>
            <body>
                <div class="no-print" style="margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; background: #f3e8ff; border: 1px solid #c4b5fd; border-radius: 8px;">
                    <span style="font-weight: 700; color: #3b0764; font-size: 14px;">📎 Broche ${escapeHtml(brocheId)} · Carátula resumen + ${ordered.length} planillas en orden de fecha</span>
                    <button onclick="window.print()" style="padding: 10px 20px; background: #6d28d9; color: white; border: none; border-radius: 6px; font-weight: bold; cursor: pointer; font-size: 14px;">🖨️ Imprimir / Guardar en 1 PDF</button>
                </div>
                <div class="pdt-page-wrapper">${coverHtml}</div>
                ${sheetsHtml}
            </body>
            </html>
        `);
        printWindow.document.close();
        return true;
    }

    let isExportingBrochePdf = false;
    async function exportBrocheToPdf(brocheId, members, options = {}) {
        const notify = typeof options.onToast === 'function' ? options.onToast : () => {};
        const onProgress = typeof options.onProgress === 'function' ? options.onProgress : () => {};
        if (isExportingBrochePdf) return false;

        const ordered = [...(members || [])].filter(Boolean).sort(comparePlanillasChronoAsc);
        if (ordered.length < 2) {
            notify('No se encontraron al menos 2 planillas en este broche.', 'error');
            return false;
        }

        const JsPDFCtor = global.jspdf && global.jspdf.jsPDF;
        if (typeof JsPDFCtor !== 'function' || typeof global.html2canvas !== 'function') {
            notify('Sin conexión a librería PDF: abriendo vista de impresión del broche', 'info');
            return printBroche(brocheId, ordered, options);
        }

        isExportingBrochePdf = true;
        onProgress({ active: true, current: 0, total: ordered.length + 1 });

        let stage = null;
        let styleEl = null;
        try {
            notify(`Generando PDF del broche ${brocheId} (carátula + ${ordered.length} PDT)...`, 'info');
            const logoSrc = await getLogoDataUrl(options.logoPath || '../assets/logo.png');

            styleEl = document.createElement('style');
            styleEl.textContent = getPlanillaSheetCss();
            document.head.appendChild(styleEl);

            stage = document.createElement('div');
            stage.style.cssText = 'position: fixed; left: -10000px; top: 0; width: 760px; background: #ffffff; color: #111111; padding: 0; margin: 0; z-index: -1; pointer-events: none;';
            document.body.appendChild(stage);

            const pdf = new JsPDFCtor({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
            const pageW = 210;
            const pageH = 297;
            const marginX = 10;
            const marginY = 10;
            const printableW = pageW - marginX * 2;
            const printableH = pageH - marginY * 2;
            let pdfPageCount = 0;

            const overrideName = options.overrideName || '';
            const htmlSheets = [
                buildBrocheCoverSheetHtml(brocheId, ordered, logoSrc, overrideName, options),
                ...ordered.map((p, idx) => buildPlanillaPrintSheetHtml(p, logoSrc, {
                    ...options,
                    brocheTag: `📎 ${brocheId} · Visita ${idx + 1} de ${ordered.length}`
                }).html)
            ];

            for (let i = 0; i < htmlSheets.length; i++) {
                onProgress({ active: true, current: i + 1, total: htmlSheets.length });
                stage.innerHTML = htmlSheets[i];

                const imgs = Array.from(stage.querySelectorAll('img'));
                await Promise.all(imgs.map(img => img.complete ? Promise.resolve() : new Promise(res => {
                    img.onload = res;
                    img.onerror = res;
                })));
                await new Promise(res => setTimeout(res, 15));

                const sheetEl = stage.firstElementChild || stage;
                const canvas = await global.html2canvas(sheetEl, {
                    scale: 2,
                    useCORS: true,
                    backgroundColor: '#ffffff',
                    logging: false,
                    scrollX: 0,
                    scrollY: 0,
                    windowWidth: 760
                });

                const mmPerPx = printableW / canvas.width;
                const totalHeightMm = canvas.height * mmPerPx;

                if (totalHeightMm <= printableH) {
                    if (pdfPageCount > 0) pdf.addPage();
                    pdf.addImage(canvas.toDataURL('image/jpeg', 0.94), 'JPEG', marginX, marginY, printableW, totalHeightMm, undefined, 'FAST');
                    pdfPageCount++;
                } else if (totalHeightMm <= printableH * 1.08) {
                    const fitRatio = printableH / totalHeightMm;
                    const drawW = printableW * fitRatio;
                    const drawX = (pageW - drawW) / 2;
                    if (pdfPageCount > 0) pdf.addPage();
                    pdf.addImage(canvas.toDataURL('image/jpeg', 0.94), 'JPEG', drawX, marginY, drawW, printableH, undefined, 'FAST');
                    pdfPageCount++;
                } else {
                    const maxSlicePx = Math.floor(printableH / mmPerPx);
                    let yOffset = 0;
                    while (yOffset < canvas.height) {
                        let sliceEnd = Math.min(yOffset + maxSlicePx, canvas.height);
                        if (sliceEnd < canvas.height) {
                            sliceEnd = findSafeCanvasBreakY(canvas, yOffset, sliceEnd);
                        }
                        const sliceHeight = sliceEnd - yOffset;
                        if (sliceHeight <= 0) break;

                        const sliceCanvas = document.createElement('canvas');
                        sliceCanvas.width = canvas.width;
                        sliceCanvas.height = sliceHeight;
                        const sCtx = sliceCanvas.getContext('2d');
                        sCtx.fillStyle = '#ffffff';
                        sCtx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
                        sCtx.drawImage(canvas, 0, yOffset, canvas.width, sliceHeight, 0, 0, canvas.width, sliceHeight);

                        const sliceHeightMm = sliceHeight * mmPerPx;
                        if (pdfPageCount > 0) pdf.addPage();
                        pdf.addImage(sliceCanvas.toDataURL('image/jpeg', 0.94), 'JPEG', marginX, marginY, printableW, sliceHeightMm, undefined, 'FAST');
                        pdfPageCount++;

                        sliceCanvas.width = 0;
                        sliceCanvas.height = 0;
                        yOffset = sliceEnd;
                    }
                }

                canvas.width = 0;
                canvas.height = 0;
            }

            const cleanClient = String(ordered[0]?.client || 'Paquete').trim().replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 28);
            const fileName = `Broche_${String(brocheId).replace(/[^a-zA-Z0-9_-]/g, '_')}_${cleanClient}_${getLocalISODate()}.pdf`;
            pdf.save(fileName);
            notify(`📄 PDF del broche ${brocheId} descargado (${ordered.length} PDT + carátula, ${pdfPageCount} págs.)`, 'success');
            return true;
        } catch (err) {
            console.error('Error exportando broche a PDF:', err);
            notify('Error al generar el PDF del broche: ' + (err && err.message ? err.message : 'intentá nuevamente'), 'error');
            return false;
        } finally {
            if (stage && stage.parentNode) stage.parentNode.removeChild(stage);
            if (styleEl && styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
            isExportingBrochePdf = false;
            onProgress({ active: false });
        }
    }

    global.ElectroFrioPlanillaPrint = {
        getPlanillaPrintCss,
        buildPlanillaPrintSheetHtml,
        buildBrocheCoverSheetHtml,
        printPlanilla,
        printBroche,
        exportBrocheToPdf
    };
})(window);
