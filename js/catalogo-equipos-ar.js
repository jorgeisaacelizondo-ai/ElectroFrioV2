/**
 * ====================================================================
 * ELECTROFRÍO - CATÁLOGO BASE DE EQUIPOS DE CLIMATIZACIÓN Y REFRIGERACIÓN (ARGENTINA)
 * ====================================================================
 * Equipos de mayor uso en el mercado argentino:
 *   - Aires Acondicionados: líneas vigentes (R410A / R32) y antiguas (R22).
 *   - Heladeras, Freezers y Exhibidoras: líneas vigentes (R600a / R290 / R404A)
 *     y antiguas / discontinuadas (R12 / R134a / R22).
 *   - Esquema extensible para cualquier otro electrodoméstico (Lavarropas,
 *     Microondas, Secarropas, Hornos, Lavavajillas, Termotanques, etc.).
 *
 * Los códigos de modelo son de referencia comercial: pueden variar según
 * año de fabricación, color o sufijo de importación. Todos los registros
 * son editables desde el módulo de Equipos.
 * ====================================================================
 */
(function () {
    // Categorías / Rubros
    const CATEGORIAS = {
        climatizacion: 'Aires Acondicionados',
        refrigeracion: 'Heladeras y Freezers',
        electrodomesticos: 'Otros Electrodomésticos'
    };

    const TIPOS_POR_CATEGORIA = {
        climatizacion: {
            split: 'Split Muro',
            piso_techo: 'Piso Techo',
            cassette: 'Cassette',
            central: 'Central / Ducto',
            ventana: 'Ventana',
            rooftop: 'Rooftop',
            portatil: 'Portátil',
            multi_split: 'Multi Split',
            vrf: 'VRF / VRV',
            otro_aire: 'Otro Aire (especificar)'
        },
        refrigeracion: {
            heladera_ciclica: 'Heladera Cíclica',
            heladera_nofrost: 'Heladera No Frost',
            heladera_combi: 'Heladera Combi (Freezer Inferior)',
            heladera_side_by_side: 'Side by Side / French Door',
            freezer_horizontal: 'Freezer Horizontal / Pozo',
            freezer_vertical: 'Freezer Vertical',
            exhibidora_vertical: 'Exhibidora Vertical',
            exhibidora_batea: 'Exhibidora Mostrador / Batea',
            heladera_comercial: 'Heladera Comercial / Cámara',
            frigobar_cava: 'Frigobar / Cava',
            otro_refri: 'Otra Refrigeración (especificar)'
        },
        electrodomesticos: {
            lavarropas_frontal: 'Lavarropas Carga Frontal',
            lavarropas_superior: 'Lavarropas Carga Superior',
            lavasecarropas: 'Lavasecarropas',
            secarropas: 'Secarropas',
            microondas: 'Microondas',
            horno_electrico: 'Horno Eléctrico',
            lavavajillas: 'Lavavajillas',
            cocina_anafe: 'Cocina / Anafe',
            termotanque_calefon: 'Termotanque / Calefón',
            dispenser_agua: 'Dispenser de Agua',
            campana_purificador: 'Campana / Purificador',
            tv_audio: 'TV / Audio',
            pequeno_electro: 'Pequeño Electrodoméstico',
            otro: 'Otro Electrodoméstico (especificar)'
        }
    };

    const TIPOS = Object.assign(
        {},
        TIPOS_POR_CATEGORIA.climatizacion,
        TIPOS_POR_CATEGORIA.refrigeracion,
        TIPOS_POR_CATEGORIA.electrodomesticos
    );

    const TIPOS_CUSTOM = new Set(['otro', 'otro_aire', 'otro_refri']);

    const TECNOLOGIAS = {
        inverter: 'Inverter',
        on_off: 'On/Off',
        digital: 'Digital / Electrónico',
        electromecanico: 'Electromecánico',
        no_aplica: 'No aplica'
    };

    const TECNOLOGIAS_POR_CATEGORIA = {
        climatizacion: ['inverter', 'on_off'],
        refrigeracion: ['inverter', 'on_off'],
        electrodomesticos: ['inverter', 'on_off', 'digital', 'electromecanico', 'no_aplica']
    };

    const FUNCIONES = {
        // Aires
        frio_calor: 'Frío / Calor',
        frio_solo: 'Solo Frío',
        // Heladeras / Freezers
        no_frost: 'No Frost',
        ciclica: 'Cíclica (Frío Húmedo)',
        dual_cooling: 'Neo Frost / Dual Cooling',
        frio_forzado: 'Frío Forzado',
        frio_estatico: 'Frío Estático',
        termoelectrica: 'Termoeléctrica',
        // Electrodomésticos
        automatico: 'Automático',
        semiautomatico: 'Semiautomático',
        con_grill: 'Con Grill',
        electrico: 'Eléctrico',
        a_gas: 'A Gas',
        dual_gas_elec: 'Mixto (Gas / Eléctrico)'
    };

    const FUNCIONES_POR_CATEGORIA = {
        climatizacion: ['frio_calor', 'frio_solo'],
        refrigeracion: ['no_frost', 'ciclica', 'dual_cooling', 'frio_forzado', 'frio_estatico', 'termoelectrica'],
        electrodomesticos: ['', 'automatico', 'semiautomatico', 'con_grill', 'electrico', 'a_gas', 'dual_gas_elec', 'frio_calor', 'frio_solo']
    };

    const REFRIGERANTES_POR_CATEGORIA = {
        climatizacion: ['R410A', 'R32', 'R22', 'R407C', 'R290', ''],
        refrigeracion: ['R600a', 'R134a', 'R12', 'R290', 'R404A', 'R22', ''],
        electrodomesticos: ['', 'R134a', 'R600a', 'R290', 'R410A', 'R32']
    };

    const ESTADOS = {
        vigente: 'Vigente',
        discontinuado: 'Discontinuado'
    };

    function inferCategoria(eq) {
        if (eq && eq.categoria && CATEGORIAS[eq.categoria]) return eq.categoria;
        const tipo = eq?.tipo || '';
        if (TIPOS_POR_CATEGORIA.refrigeracion[tipo]) return 'refrigeracion';
        if (TIPOS_POR_CATEGORIA.climatizacion[tipo]) return 'climatizacion';
        if (tipo === 'otro' && Number(eq?.frigorias) > 0) return 'climatizacion';
        if (TIPOS_POR_CATEGORIA.electrodomesticos[tipo]) return 'electrodomesticos';
        return Number(eq?.frigorias) > 0 ? 'climatizacion' : 'electrodomesticos';
    }

    // Constantes abreviadas para las series del catálogo
    const S = 'split', PT = 'piso_techo', CA = 'cassette', CE = 'central', VE = 'ventana',
          RT = 'rooftop', PO = 'portatil', MS = 'multi_split', VRF = 'vrf';
    const HC = 'heladera_ciclica', HN = 'heladera_nofrost', HCB = 'heladera_combi',
          HSB = 'heladera_side_by_side', FH = 'freezer_horizontal', FV = 'freezer_vertical',
          EV = 'exhibidora_vertical', EB = 'exhibidora_batea', HCM = 'heladera_comercial',
          FB = 'frigobar_cava';

    const INV = 'inverter', ONOFF = 'on_off';
    const FC = 'frio_calor', FS = 'frio_solo';
    const NF = 'no_frost', CIC = 'ciclica', DC = 'dual_cooling', FF = 'frio_forzado', FE = 'frio_estatico', TE = 'termoelectrica';
    const VIG = 'vigente', DISC = 'discontinuado';

    // ================================================================
    // 1. AIRES ACONDICIONADOS (Argentina - Vigentes y Discontinuados)
    //    [tipo, marca, linea, tecnologia, refrigerante, funcion, estado, [[modelo, frigorias], ...]]
    // ================================================================
    const SERIES_AIRES = [
        // ================= SPLIT MURO =================
        // BGH
        [S, 'BGH', 'Silent Air (R22)', ONOFF, 'R22', FC, DISC, [['BS26WCN', 2250], ['BSE23CJ', 2300], ['BSE32CJ', 2750], ['BS35WCN', 3000], ['BS52WCN', 4500], ['BSE52CJ', 4500], ['BS65WCN', 5500]]],
        [S, 'BGH', 'Silent Air', ONOFF, 'R410A', FC, VIG, [['BS26WCCR', 2250], ['BS35WCCR', 3000], ['BS45WCCR', 3800], ['BS52WCCR', 4500], ['BS55WCCR', 5000], ['BS65WCCR', 5500]]],
        [S, 'BGH', 'Silent Air Inverter', INV, 'R410A', FC, VIG, [['BSI26WCCR', 2250], ['BSI35WCCR', 3000], ['BSI52WCCR', 4500], ['BSI65WCCR', 5500]]],
        [S, 'BGH', 'Silent Air Inverter Eco', INV, 'R32', FC, VIG, [['BSI35WCGT', 3000], ['BSI52WCGT', 4500], ['BSI65WCGT', 5500]]],

        // Surrey
        [S, 'Surrey', 'Clásico (R22)', ONOFF, 'R22', FC, DISC, [['538EFQ0901', 2250], ['538EFQ1201', 3000], ['538EFQ1801', 4500], ['538EFQ2201', 5500]]],
        [S, 'Surrey', 'Pria', ONOFF, 'R410A', FC, VIG, [['553BFQ0901F', 2250], ['553BFQ1201F', 3000], ['553BFQ1801F', 4500], ['553BFQ2201F', 5500]]],
        [S, 'Surrey', 'Pria Inverter', INV, 'R410A', FC, VIG, [['553EPQ0901F', 2250], ['553EPQ1201F', 3000], ['553EPQ1801F', 4500], ['553EPQ2201F', 5500]]],
        [S, 'Surrey', 'Vita Inverter', INV, 'R32', FC, VIG, [['553VIQ1201F', 3000], ['553VIQ1801F', 4500], ['553VIQ2401F', 6000]]],

        // Carrier
        [S, 'Carrier', 'Space Saver (R22)', ONOFF, 'R22', FC, DISC, [['42LUCB009', 2250], ['42LUCB012', 3000], ['42LUCB018', 4500], ['42LUCB024', 6000]]],
        [S, 'Carrier', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['53HJ09', 2250], ['53HJ12', 3000], ['53HJ18', 4500], ['53HJ24', 6000]]],
        [S, 'Carrier', 'X-Power Inverter', INV, 'R410A', FC, VIG, [['53HVQ09', 2250], ['53HVQ12', 3000], ['53HVQ18', 4500], ['53HVQ24', 6000]]],

        // Midea
        [S, 'Midea', 'Mission (R22)', ONOFF, 'R22', FC, DISC, [['MSR1-09HRN1', 2250], ['MSR1-12HRN1', 3000], ['MSR1-18HRN1', 4500]]],
        [S, 'Midea', 'Mission II', ONOFF, 'R410A', FC, VIG, [['MSMBAU-09HRN1', 2250], ['MSMBAU-12HRN1', 3000], ['MSMBAU-18HRN1', 4500], ['MSMBAU-24HRN1', 6000]]],
        [S, 'Midea', 'Xtreme Save Inverter', INV, 'R410A', FC, VIG, [['MSAGBU-09HRFN8', 2250], ['MSAGBU-12HRFN8', 3000], ['MSAGBU-18HRFN8', 4500], ['MSAGBU-24HRFN8', 6000]]],
        [S, 'Midea', 'Xtreme Save Black Inverter', INV, 'R32', FC, VIG, [['MSAGCU-12HRFN8', 3000], ['MSAGCU-18HRFN8', 4500]]],

        // Philco
        [S, 'Philco', 'Hi-Wall (R22)', ONOFF, 'R22', FC, DISC, [['PHS25H13X', 2250], ['PHS32H13X', 2750], ['PHS50H13X', 4300]]],
        [S, 'Philco', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['PHS25H17X', 2250], ['PHS32H17X', 2750], ['PHS50H17X', 4300], ['PHS60H17X', 5500]]],
        [S, 'Philco', 'Inverter', INV, 'R410A', FC, VIG, [['PHIN26HA3AN', 2250], ['PHIN32HA3AN', 2750], ['PHIN50HA3AN', 4300], ['PHIN60HA3AN', 5500]]],

        // Samsung
        [S, 'Samsung', 'Max Plus (R22)', ONOFF, 'R22', FC, DISC, [['AS09HPB', 2250], ['AS12HPB', 3000], ['AS18HPB', 4500], ['AS24HPB', 6000]]],
        [S, 'Samsung', 'Boracay', ONOFF, 'R410A', FC, DISC, [['AR09FSFP', 2250], ['AR12FSFP', 3000], ['AR18FSFP', 4500]]],
        [S, 'Samsung', 'Digital Inverter', INV, 'R410A', FC, VIG, [['AR09TSHZDWK', 2250], ['AR12TSHZDWK', 3000], ['AR18TSHZDWK', 4500], ['AR24TSHZDWK', 6000]]],
        [S, 'Samsung', 'WindFree', INV, 'R32', FC, VIG, [['AR09BSEAMWK', 2250], ['AR12BSEAMWK', 3000], ['AR18BSEAMWK', 4500], ['AR24BSEAMWK', 6000]]],

        // LG
        [S, 'LG', 'Gold Fin (R22)', ONOFF, 'R22', FC, DISC, [['LS-H0961CL', 2250], ['LS-H1261CL', 3000], ['LS-H1861CL', 4500], ['LS-H2461CL', 6000]]],
        [S, 'LG', 'Hi-Wall', ONOFF, 'R410A', FC, DISC, [['S09LH', 2250], ['S12LH', 3000], ['S18LH', 4500], ['S24LH', 6000]]],
        [S, 'LG', 'Dual Inverter', INV, 'R410A', FC, VIG, [['S4-W09JA3AA', 2250], ['S4-W12JA3AA', 3000], ['S4-W18KL3AA', 4500], ['S4-W24K23AA', 6000]]],
        [S, 'LG', 'Dual Inverter Voice (R32)', INV, 'R32', FC, VIG, [['S4-Q12JA3WC', 3000], ['S4-Q18KL3WC', 4500], ['S4-Q24K231C', 6000]]],
        [S, 'LG', 'Art Cool', INV, 'R410A', FC, VIG, [['S4-W12JARPA', 3000], ['S4-W18KLRPA', 4500]]],

        // Hitachi
        [S, 'Hitachi', 'Clásico (R22)', ONOFF, 'R22', FC, DISC, [['RAS-09DH', 2250], ['RAS-12DH', 3000], ['RAS-18DH', 4500]]],
        [S, 'Hitachi', 'Eco', ONOFF, 'R410A', FC, VIG, [['HSP2600FCECO', 2250], ['HSP3200FCECO', 2750], ['HSP5100FCECO', 4400], ['HSP6600FCECO', 5700]]],
        [S, 'Hitachi', 'Eco Inverter', INV, 'R410A', FC, VIG, [['HSA3200FCINV', 2750], ['HSA5100FCINV', 4400], ['HSA6600FCINV', 5700]]],

        // Fujitsu
        [S, 'Fujitsu', 'Clásico (R22)', ONOFF, 'R22', FC, DISC, [['ASY9A', 2250], ['ASY12A', 3000], ['ASY18A', 4500], ['ASY24A', 6000]]],
        [S, 'Fujitsu', 'Classic', ONOFF, 'R410A', FC, VIG, [['ASBG09LMCA', 2250], ['ASBG12LMCA', 3000], ['ASBG18LFCA', 4500], ['ASBG24LFCC', 5500]]],
        [S, 'Fujitsu', 'Inverter', INV, 'R410A', FC, VIG, [['ASBG09LUCB', 2250], ['ASBG12LUCB', 3000], ['ASBG18LUCB', 4500], ['ASBG24LUCB', 6000]]],
        [S, 'Fujitsu', 'Inverter (R32)', INV, 'R32', FC, VIG, [['ASUG09CPTA', 2250], ['ASUG12CPTA', 3000], ['ASUG18CPTA', 4500]]],

        // Daikin
        [S, 'Daikin', 'Smile', ONOFF, 'R410A', FC, DISC, [['FTY25', 2150], ['FTY35', 3000], ['FTY50', 4300]]],
        [S, 'Daikin', 'Inverter', INV, 'R32', FC, VIG, [['FTKF25', 2150], ['FTKF35', 3000], ['FTKF50', 4300], ['FTKF60', 5200]]],

        // Gree
        [S, 'Gree', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['GWH09QB', 2250], ['GWH12QC', 3000], ['GWH18QD', 4500], ['GWH24QE', 6000]]],
        [S, 'Gree', 'Inverter', INV, 'R32', FC, VIG, [['GWH09AFC', 2250], ['GWH12AFC', 3000], ['GWH18AFD', 4500], ['GWH24AFE', 6000]]],

        // TCL
        [S, 'TCL', 'Clásico (R22)', ONOFF, 'R22', FC, DISC, [['TAC-09CHS/BGA', 2250], ['TAC-12CHS/BGA', 3000], ['TAC-18CHS/BGA', 4500]]],
        [S, 'TCL', 'Clásico Solo Frío (R22)', ONOFF, 'R22', FS, DISC, [['TAC-09CS/BGA', 2250], ['TAC-12CS/BGA', 3000], ['TAC-24CHS/BGA', 5800]]],
        [S, 'TCL', 'Miracle', ONOFF, 'R410A', FC, VIG, [['TACA-2600FCSA/MV', 2250], ['TACA-3200FCSA/MV', 2750], ['TACA-5100FCSA/MV', 4400], ['TACA-6000FCSA/MV', 5500]]],
        [S, 'TCL', 'Elite Inverter', INV, 'R410A', FC, VIG, [['TACA-3200FCSA/EL', 2750], ['TACA-5100FCSA/EL', 4400], ['TACA-6000FCSA/EL', 5500]]],

        // Hisense
        [S, 'Hisense', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['AS-09HR4SYDDC', 2250], ['AS-12HR4SYDDC', 3000], ['AS-18HR4SYDDC', 4500], ['AS-24HR4SYDDC', 6000]]],
        [S, 'Hisense', 'Inverter', INV, 'R32', FC, VIG, [['AS-09UR4SYDDB', 2250], ['AS-12UR4SYDDB', 3000], ['AS-18UR4SYDDB', 4500]]],

        // Electrolux
        [S, 'Electrolux', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['SE09F', 2250], ['SE12F', 3000], ['SE18F', 4500], ['SE22F', 5500]]],
        [S, 'Electrolux', 'Inverter', INV, 'R410A', FC, VIG, [['VI12F', 3000], ['VI18F', 4500]]],

        // Whirlpool
        [S, 'Whirlpool', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['WAS2600', 2250], ['WAS3200', 2750], ['WAS5200', 4500]]],
        [S, 'Whirlpool', 'Inverter', INV, 'R410A', FC, VIG, [['WAI3200', 2750], ['WAI5200', 4500]]],

        // Noblex
        [S, 'Noblex', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['NOAR26CS', 2250], ['NOAR35CS', 3000], ['NOAR52CS', 4500], ['NOAR65CS', 5500]]],
        [S, 'Noblex', 'Inverter', INV, 'R410A', FC, VIG, [['NOAR35INV', 3000], ['NOAR52INV', 4500]]],

        // York
        [S, 'York', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['YHEA09', 2250], ['YHEA12', 3000], ['YHEA18', 4500], ['YHEA24', 6000]]],
        [S, 'York', 'Inverter', INV, 'R410A', FC, VIG, [['YHGJ12', 3000], ['YHGJ18', 4500]]],

        // Marcas Nacionales, Clásicas y Económicas (Argentina)
        [S, 'Siam', 'Clásico (R22)', ONOFF, 'R22', FC, DISC, [['SMS25H', 2250], ['SMS32H', 2750], ['SMS50H', 4300]]],
        [S, 'Siam', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['SMS26H17', 2250], ['SMS32H17', 2750], ['SMS50H17', 4300], ['SMS60H17', 5500]]],
        [S, 'Siam', 'Inverter', INV, 'R410A', FC, VIG, [['SMS32IN', 2750], ['SMS50IN', 4300]]],
        [S, 'Atma', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['AS26H', 2250], ['AS32H', 2750], ['AS50H', 4300], ['AS60H', 5500]]],
        [S, 'Atma', 'Inverter', INV, 'R410A', FC, VIG, [['ASIN32H', 2750], ['ASIN50H', 4300]]],
        [S, 'Coventry', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['CV-SP2600', 2250], ['CV-SP3200', 2750], ['CV-SP5200', 4500]]],
        [S, 'Kelvinator', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['KSP2600', 2250], ['KSP3200', 2750], ['KSP5200', 4500]]],
        [S, 'Hyundai', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['HY4-2600FC', 2250], ['HY4-3200FC', 2750], ['HY4-5300FC', 4500]]],
        [S, 'RCA', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['RCA2600FC', 2250], ['RCA3200FC', 2750], ['RCA5200FC', 4500]]],
        [S, 'Kenbrook', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['KB-2600FC', 2250], ['KB-3200FC', 2750], ['KB-5200FC', 4500]]],
        [S, 'Admiral', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['ADM-2600FC', 2250], ['ADM-3200FC', 2750], ['ADM-5200FC', 4500]]],
        [S, 'Sansei', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['SAS26HA', 2250], ['SAS32HA', 2750], ['SAS50HA', 4300]]],
        [S, 'Sanyo', 'Clásico (R22)', ONOFF, 'R22', FC, DISC, [['SAP-KR93', 2250], ['SAP-KR123', 3000], ['SAP-KR183', 4500]]],
        [S, 'Ranser', 'Hi-Wall (R22)', ONOFF, 'R22', FC, DISC, [['RS-2600FC', 2250], ['RS-3200FC', 2750], ['RS-5200FC', 4500]]],
        [S, 'Marshall', 'Clásico (R22)', ONOFF, 'R22', FC, DISC, [['MTI-2600FC', 2250], ['MTI-3200FC', 2750], ['MTI-5000FC', 4300]]],
        [S, 'Marshall', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['MTI-2600H', 2250], ['MTI-3200H', 2750], ['MTI-5200H', 4500]]],
        [S, 'Zenith', 'Clásico (R22)', ONOFF, 'R22', FC, DISC, [['ZS-2600FC', 2250], ['ZS-3200FC', 2750], ['ZS-5000FC', 4300]]],
        [S, 'Zenith', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['ZS-2600H', 2250], ['ZS-3200H', 2750], ['ZS-5200H', 4500]]],
        [S, 'Conqueror', 'Clásico (R22)', ONOFF, 'R22', FC, DISC, [['CQ-2600FC (R22)', 2250], ['CQ-3500FC (R22)', 3000], ['CQ-5150FC (R22)', 4500], ['CQ-6000FC (R22)', 5500]]],
        [S, 'Conqueror', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['CQ-2600H', 2250], ['CQ-3200H', 2750], ['CQ-5200H', 4500], ['CQ-6000H', 5500]]],
        [S, 'Diplomatic', 'Clásico (R22)', ONOFF, 'R22', FC, DISC, [['DM-2600FC', 2250], ['DM-3200FC', 2750], ['DM-5000FC', 4300]]],
        [S, 'Diplomatic', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['DM-2600H', 2250], ['DM-3200H', 2750], ['DM-5200H', 4500]]],
        [S, 'Standard Electric', 'Clásico (R22)', ONOFF, 'R22', FC, DISC, [['STE-2600FC', 2250], ['STE-3200FC', 2750], ['STE-5000FC', 4300]]],
        [S, 'Standard Electric', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['STE-2600H', 2250], ['STE-3200H', 2750], ['STE-5200H', 4500]]],
        [S, 'Sigma', 'Clásico (R22)', ONOFF, 'R22', FC, DISC, [['SG-2600FC', 2250], ['SG-3200FC', 2750], ['SG-5000FC', 4300]]],
        [S, 'Sigma', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['SG-2600H', 2250], ['SG-3200H', 2750], ['SG-5200H', 4500]]],
        [S, 'Peabody', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['PE-AA2600', 2250], ['PE-AA3200', 2750], ['PE-AA5200', 4500]]],
        [S, 'Peabody', 'Inverter', INV, 'R410A', FC, VIG, [['PE-AA3200I', 2750], ['PE-AA5200I', 4500]]],
        [S, 'Global Home', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['GH-2600FC', 2250], ['GH-3200FC', 2750], ['GH-5200FC', 4500]]],

        // Marcas Internacionales adicionales (Argentina)
        [S, 'Electra', 'Clásico (R22)', ONOFF, 'R22', FC, DISC, [['WMN09', 2250], ['WMN12', 3000], ['WMN18', 4500], ['WMN24', 6000]]],
        [S, 'Electra', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['EL-2600FC', 2250], ['EL-3200FC', 2750], ['EL-5200FC', 4500], ['EL-6000FC', 5500]]],
        [S, 'Electra', 'Inverter', INV, 'R410A', FC, VIG, [['EL-3200INV', 2750], ['EL-5200INV', 4500]]],
        [S, 'Fedders', 'Clásico (R22)', ONOFF, 'R22', FC, DISC, [['FSF09', 2250], ['FSF12', 3000], ['FSF18', 4500]]],
        [S, 'Fedders', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['FS26FC', 2250], ['FS32FC', 2750], ['FS52FC', 4500], ['FS60FC', 5500]]],
        [S, 'Fedders', 'Inverter', INV, 'R410A', FC, VIG, [['FSI32FC', 2750], ['FSI52FC', 4500]]],
        [S, 'Trane', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['MCW09', 2250], ['MCW12', 3000], ['MCW18', 4500], ['MCW24', 6000]]],
        [S, 'Trane', 'Inverter', INV, 'R410A', FC, VIG, [['MCW12INV', 3000], ['MCW18INV', 4500]]],
        [S, 'Panasonic', 'Clásico (R22)', ONOFF, 'R22', FC, DISC, [['CS-A9', 2250], ['CS-A12', 3000], ['CS-A18', 4500]]],
        [S, 'Panasonic', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['CS-YC9', 2250], ['CS-YC12', 3000], ['CS-YC18', 4500], ['CS-YC24', 6000]]],
        [S, 'Panasonic', 'Inverter', INV, 'R32', FC, VIG, [['CS-PU12', 3000], ['CS-PU18', 4500], ['CS-PU24', 6000]]],
        [S, 'Haier', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['HSU-09H', 2250], ['HSU-12H', 3000], ['HSU-18H', 4500], ['HSU-24H', 6000]]],
        [S, 'Haier', 'Inverter', INV, 'R32', FC, VIG, [['AS12TA', 3000], ['AS18TA', 4500], ['AS24TA', 6000]]],
        [S, 'Beko', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['BRVPF090', 2250], ['BRVPF120', 3000], ['BRVPF180', 4500]]],
        [S, 'Beko', 'Inverter', INV, 'R32', FC, VIG, [['BEHPG120', 3000], ['BEHPG180', 4500]]],
        [S, 'Toshiba', 'Clásico (R22)', ONOFF, 'R22', FC, DISC, [['RAS-10SKP', 2250], ['RAS-13SKP', 3000], ['RAS-18SKP', 4500]]],
        [S, 'Toshiba', 'Inverter', INV, 'R32', FC, VIG, [['RAS-B10', 2250], ['RAS-B13', 3000], ['RAS-B18', 4500], ['RAS-B24', 6000]]],
        [S, 'Lennox', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['MWMA09', 2250], ['MWMA12', 3000], ['MWMA18', 4500], ['MWMA24', 6000]]],
        [S, 'General Electric', 'Clásico (R22)', ONOFF, 'R22', FC, DISC, [['AS09GE', 2250], ['AS12GE', 3000], ['AS18GE', 4500]]],
        [S, 'General Electric', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['GES09FC', 2250], ['GES12FC', 3000], ['GES18FC', 4500]]],
        [S, 'Mabe', 'Clásico (R22)', ONOFF, 'R22', FC, DISC, [['MMT09', 2250], ['MMT12', 3000], ['MMT18', 4500]]],
        [S, 'Mabe', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['MMT09CAB', 2250], ['MMT12CAB', 3000], ['MMT18CAB', 4500]]],
        [S, 'Mabe', 'Inverter', INV, 'R410A', FC, VIG, [['MMI12CAB', 3000], ['MMI18CAB', 4500]]],
        [S, 'Westinghouse', 'Clásico (R22)', ONOFF, 'R22', FC, DISC, [['WS-2600FC', 2250], ['WS-3200FC', 2750], ['WS-5000FC', 4300]]],
        [S, 'Westinghouse', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['WS-2600H', 2250], ['WS-3200H', 2750], ['WS-5200H', 4500]]],
        [S, 'Tempstar', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['DHM09', 2250], ['DHM12', 3000], ['DHM18', 4500], ['DHM24', 6000]]],

        // Marcas Propias de Tiendas y Alternativas (Argentina)
        [S, 'Top House', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['TH-2600FC', 2250], ['TH-3200FC', 2750], ['TH-5200FC', 4500], ['TH-6000FC', 5500]]],
        [S, 'Top House', 'Inverter', INV, 'R410A', FC, VIG, [['TH-3200INV', 2750], ['TH-5200INV', 4500]]],
        [S, 'Nex', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['AA-NEX2600', 2250], ['AA-NEX3200', 2750], ['AA-NEX5200', 4500]]],
        [S, 'Nex', 'Inverter', INV, 'R410A', FC, VIG, [['AA-NEX3200I', 2750], ['AA-NEX5200I', 4500]]],
        [S, 'Alaska', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['AS26W', 2250], ['AS32W', 2750], ['AS52W', 4500], ['AS60W', 5500]]],
        [S, 'Alaska', 'Inverter', INV, 'R410A', FC, VIG, [['ASI32W', 2750], ['ASI52W', 4500]]],
        [S, 'Tedge', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['TD-2600FC', 2250], ['TD-3200FC', 2750], ['TD-5200FC', 4500]]],
        [S, 'Tedge', 'Inverter', INV, 'R410A', FC, VIG, [['TD-3200INV', 2750], ['TD-5200INV', 4500]]],
        [S, 'Luft', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['LF-2600FC', 2250], ['LF-3200FC', 2750], ['LF-5200FC', 4500]]],
        [S, 'Homeleader', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['HL-2600FC', 2250], ['HL-3200FC', 2750], ['HL-5200FC', 4500]]],
        [S, 'Crown Mustang', 'Hi-Wall', ONOFF, 'R410A', FC, VIG, [['CM-2600FC', 2250], ['CM-3200FC', 2750], ['CM-5200FC', 4500]]],

        // ================= PISO TECHO =================
        [PT, 'BGH', 'Piso Techo', ONOFF, 'R410A', FC, VIG, [['BSPT45CL', 4500], ['BSPT60CL', 6000], ['BSPT90CL', 9000], ['BSPT150CL', 15000]]],
        [PT, 'Surrey', 'Piso Techo', ONOFF, 'R410A', FC, VIG, [['619PTQ1801F', 4500], ['619PTQ2401F', 6000], ['619PTQ3601F', 9000], ['619PTQ4801F', 12000], ['619PTQ6001F', 15000]]],
        [PT, 'Surrey', 'Piso Techo Inverter', INV, 'R410A', FC, VIG, [['619PIQ3601F', 9000], ['619PIQ4801F', 12000], ['619PIQ6001F', 15000]]],
        [PT, 'Carrier', 'Piso Techo (R22)', ONOFF, 'R22', FC, DISC, [['42XQ036', 9000], ['42XQ048', 12000], ['42XQ060', 15000]]],
        [PT, 'Carrier', 'Piso Techo', ONOFF, 'R410A', FC, VIG, [['42XQV018', 4500], ['42XQV024', 6000], ['42XQV036', 9000], ['42XQV048', 12000], ['42XQV060', 15000]]],
        [PT, 'Midea', 'Piso Techo', ONOFF, 'R410A', FC, VIG, [['MUE-18HRN1', 4500], ['MUE-24HRN1', 6000], ['MUE-36HRN1', 9000], ['MUE-48HRN1', 12000], ['MUE-60HRN1', 15000]]],
        [PT, 'Midea', 'Piso Techo Inverter', INV, 'R410A', FC, VIG, [['MUE-36HRFN8', 9000], ['MUE-48HRFN8', 12000], ['MUE-60HRFN8', 15000]]],
        [PT, 'Fujitsu', 'Piso Techo Inverter', INV, 'R410A', FC, VIG, [['ABBG18LVTA', 4500], ['ABBG24LVTA', 6000], ['ABBG36LRTA', 9000], ['ABBG45LRTA', 11000]]],
        [PT, 'Samsung', 'Piso Techo Inverter', INV, 'R410A', FC, VIG, [['AC036RNCDKG', 9000], ['AC048RNCDKG', 12000], ['AC060RNCDKG', 15000]]],
        [PT, 'LG', 'Piso Techo Inverter', INV, 'R410A', FC, VIG, [['UV36', 9000], ['UV48', 12000], ['UV60', 15000]]],
        [PT, 'Hitachi', 'Piso Techo', ONOFF, 'R410A', FC, VIG, [['RPC-3.0', 7500], ['RPC-4.0', 10000], ['RPC-5.0', 12500]]],
        [PT, 'York', 'Piso Techo', ONOFF, 'R410A', FC, VIG, [['YUJA36', 9000], ['YUJA48', 12000], ['YUJA60', 15000]]],
        [PT, 'Gree', 'Piso Techo', ONOFF, 'R410A', FC, VIG, [['GUD100ZD', 9000], ['GUD140ZD', 12000], ['GUD160ZD', 15000]]],
        [PT, 'Daikin', 'Piso Techo Inverter', INV, 'R32', FC, VIG, [['FHA71', 6000], ['FHA100', 8600], ['FHA140', 12000]]],

        // ================= CASSETTE =================
        [CA, 'Surrey', 'Cassette', ONOFF, 'R410A', FC, VIG, [['619CTQ1801F', 4500], ['619CTQ3601F', 9000], ['619CTQ4801F', 12000], ['619CTQ6001F', 15000]]],
        [CA, 'Carrier', 'Cassette', ONOFF, 'R410A', FC, VIG, [['40KMQ018', 4500], ['40KMQ036', 9000], ['40KMQ048', 12000], ['40KMQ060', 15000]]],
        [CA, 'Midea', 'Cassette', ONOFF, 'R410A', FC, VIG, [['MCD-18HRN1', 4500], ['MCD-24HRN1', 6000], ['MCD-36HRN1', 9000], ['MCD-48HRN1', 12000], ['MCD-60HRN1', 15000]]],
        [CA, 'Midea', 'Cassette Inverter', INV, 'R410A', FC, VIG, [['MCD-36HRFN8', 9000], ['MCD-48HRFN8', 12000], ['MCD-60HRFN8', 15000]]],
        [CA, 'BGH', 'Cassette', ONOFF, 'R410A', FC, VIG, [['BSC45CL', 4500], ['BSC90CL', 9000], ['BSC150CL', 15000]]],
        [CA, 'Fujitsu', 'Cassette Inverter', INV, 'R410A', FC, VIG, [['AUBG18LVLA', 4500], ['AUBG36LRLA', 9000], ['AUBG45LRLA', 11000]]],
        [CA, 'Samsung', 'Cassette 360', INV, 'R410A', FC, VIG, [['AC036RN4PKG', 9000], ['AC048RN4PKG', 12000], ['AC060RN4PKG', 15000]]],
        [CA, 'LG', 'Cassette Inverter', INV, 'R410A', FC, VIG, [['UT36', 9000], ['UT48', 12000], ['UT60', 15000]]],
        [CA, 'Daikin', 'Cassette Inverter', INV, 'R32', FC, VIG, [['FCAG71', 6000], ['FCAG100', 8600], ['FCAG140', 12000]]],
        [CA, 'York', 'Cassette', ONOFF, 'R410A', FC, VIG, [['YKKA36', 9000], ['YKKA48', 12000], ['YKKA60', 15000]]],

        // ================= CENTRAL / DUCTO (Separados) =================
        [CE, 'Carrier', 'Separado Central (R22)', ONOFF, 'R22', FC, DISC, [['38CKC036 + 40MBDA', 9000], ['38CKC060 + 40MBDA', 15000]]],
        [CE, 'Carrier', 'Separado Central', ONOFF, 'R410A', FC, VIG, [['38CCN036 + 40MBDN', 9000], ['38CCN048 + 40MBDN', 12000], ['38CCN060 + 40MBDN', 15000]]],
        [CE, 'Surrey', 'Separado Central', ONOFF, 'R410A', FC, VIG, [['38SBQ036 + 40SBQ', 9000], ['38SBQ048 + 40SBQ', 12000], ['38SBQ060 + 40SBQ', 15000], ['38SBQ090 + 40SBQ', 22500]]],
        [CE, 'BGH', 'Separado Central', ONOFF, 'R410A', FC, VIG, [['BSEC90', 9000], ['BSEC150', 15000], ['BSEC225', 22500]]],
        [CE, 'Midea', 'Ducto Baja Silueta', ONOFF, 'R410A', FC, VIG, [['MTI-18HRN1', 4500], ['MTI-36HRN1', 9000], ['MTI-48HRN1', 12000], ['MTI-60HRN1', 15000]]],
        [CE, 'Fujitsu', 'Ducto Inverter', INV, 'R410A', FC, VIG, [['ARBG18LLTB', 4500], ['ARBG36LMTA', 9000], ['ARBG45LMTA', 11000]]],
        [CE, 'York', 'Separado Central', ONOFF, 'R410A', FC, VIG, [['YCJF36 + YFJF', 9000], ['YCJF60 + YFJF', 15000]]],
        [CE, 'Trane', 'Separado Central', ONOFF, 'R410A', FC, VIG, [['4TWR4036 + TAM', 9000], ['4TWR4060 + TAM', 15000]]],
        [CE, 'LG', 'Ducto Inverter', INV, 'R410A', FC, VIG, [['UB36', 9000], ['UB48', 12000], ['UB60', 15000]]],
        [CE, 'Samsung', 'Ducto Inverter', INV, 'R410A', FC, VIG, [['AC036RNMDKG', 9000], ['AC048RNMDKG', 12000], ['AC060RNMDKG', 15000]]],

        // ================= VENTANA =================
        [VE, 'BGH', 'Ventana (R22)', ONOFF, 'R22', FS, DISC, [['BC20C', 2000], ['BC26C', 2600], ['BC35C', 3500], ['BC52C', 5200]]],
        [VE, 'BGH', 'Ventana Frío/Calor (R22)', ONOFF, 'R22', FC, DISC, [['BC26CH', 2600], ['BC35CH', 3500], ['BC52CH', 5200]]],
        [VE, 'Surrey', 'Ventana (R22)', ONOFF, 'R22', FC, DISC, [['533WAQ0901', 2250], ['533WAQ1201', 3000], ['533WAQ1801', 4500]]],
        [VE, 'Carrier', 'Ventana (R22)', ONOFF, 'R22', FC, DISC, [['51KQB009', 2250], ['51KQB012', 3000], ['51KQB018', 4500]]],
        [VE, 'Philco', 'Ventana', ONOFF, 'R410A', FC, VIG, [['PHW25C', 2150], ['PHW32C', 2750], ['PHW50C', 4300]]],
        [VE, 'Midea', 'Ventana', ONOFF, 'R410A', FC, VIG, [['MWF-09HRN1', 2250], ['MWF-12HRN1', 3000], ['MWF-18HRN1', 4500]]],
        [VE, 'Kelvinator', 'Ventana (R22)', ONOFF, 'R22', FS, DISC, [['KW2000', 2000], ['KW3000', 3000], ['KW4500', 4500]]],
        [VE, 'Westinghouse', 'Ventana (R22)', ONOFF, 'R22', FS, DISC, [['WAC-20', 2000], ['WAC-30', 3000], ['WAC-45', 4500]]],
        [VE, 'Fedders', 'Ventana (R22)', ONOFF, 'R22', FC, DISC, [['A2Q09', 2250], ['A2Q12', 3000], ['A2Q18', 4500]]],
        [VE, 'Siam', 'Ventana (R22)', ONOFF, 'R22', FS, DISC, [['SIAM 2000', 2000], ['SIAM 3000', 3000]]],
        [VE, 'Sanyo', 'Ventana (R22)', ONOFF, 'R22', FC, DISC, [['SA-1280', 3000], ['SA-1880', 4500]]],
        [VE, 'General Electric', 'Ventana (R22)', ONOFF, 'R22', FS, DISC, [['GEW-2500', 2500], ['GEW-3500', 3500]]],
        [VE, 'LG', 'Ventana', ONOFF, 'R410A', FC, DISC, [['W092CM', 2250], ['W122CM', 3000], ['W182CM', 4500]]],

        // ================= ROOFTOP (Compactos) =================
        [RT, 'Carrier', 'Rooftop Weathermaker (R22)', ONOFF, 'R22', FC, DISC, [['48HJ006', 15000], ['48HJ008', 22500], ['48HJ012', 30000]]],
        [RT, 'Carrier', 'Rooftop WeatherExpert', ONOFF, 'R410A', FC, VIG, [['50TC-06', 15000], ['50TC-08', 22500], ['50TC-12', 30000], ['50TC-14', 37500], ['50TC-20', 60000]]],
        [RT, 'Surrey', 'Rooftop', ONOFF, 'R410A', FC, VIG, [['50SRQ060', 15000], ['50SRQ090', 22500], ['50SRQ120', 30000], ['50SRQ180', 45000]]],
        [RT, 'BGH', 'Rooftop', ONOFF, 'R410A', FC, VIG, [['BRT150', 15000], ['BRT225', 22500], ['BRT300', 30000]]],
        [RT, 'York', 'Rooftop Sunline', ONOFF, 'R410A', FC, VIG, [['ZF060', 15000], ['ZF090', 22500], ['ZF120', 30000], ['ZF180', 45000]]],
        [RT, 'Trane', 'Rooftop Voyager', ONOFF, 'R410A', FC, VIG, [['YSC060', 15000], ['YSC090', 22500], ['YSC120', 30000], ['YSC180', 45000]]],
        [RT, 'Lennox', 'Rooftop', ONOFF, 'R410A', FC, VIG, [['LGH060', 15000], ['LGH090', 22500], ['LGH120', 30000]]],
        [RT, 'Tempstar', 'Rooftop', ONOFF, 'R410A', FC, VIG, [['RGS060', 15000], ['RGS090', 22500], ['RGS120', 30000]]],
        [RT, 'Midea', 'Rooftop', ONOFF, 'R410A', FC, VIG, [['MRT-60HWN1', 15000], ['MRT-90HWN1', 22500], ['MRT-120HWN1', 30000]]],

        // ================= PORTÁTILES =================
        [PO, 'Midea', 'Portátil', ONOFF, 'R410A', FS, VIG, [['MPPF-09CRN1', 2250], ['MPPF-12CRN1', 3000]]],
        [PO, 'Philco', 'Portátil', ONOFF, 'R410A', FS, VIG, [['PHP32C', 2750], ['PHP35H', 3000]]],
        [PO, 'BGH', 'Portátil', ONOFF, 'R410A', FC, VIG, [['BPA26FC', 2250], ['BPA35FC', 3000]]],
        [PO, 'Electrolux', 'Portátil', ONOFF, 'R410A', FS, VIG, [['PEQ12F', 3000]]],
        [PO, 'Atma', 'Portátil', ONOFF, 'R410A', FC, VIG, [['AP3000', 3000]]],
        [PO, 'Peabody', 'Portátil', ONOFF, 'R410A', FC, VIG, [['PE-AA3500P', 3000]]],
        [PO, 'Liliana', 'Portátil', ONOFF, 'R290', FS, VIG, [['AAP12', 3000]]],

        // ================= MULTI SPLIT =================
        [MS, 'LG', 'Multi F Inverter', INV, 'R410A', FC, VIG, [['MU2R17 (2 bocas)', 4300], ['MU3R19 (3 bocas)', 4800], ['MU4R27 (4 bocas)', 6800]]],
        [MS, 'Samsung', 'Free Joint Multi', INV, 'R410A', FC, VIG, [['AJ050TXJ2KG (2 bocas)', 4300], ['AJ068TXJ3KG (3 bocas)', 5800], ['AJ080TXJ4KG (4 bocas)', 6900]]],
        [MS, 'Fujitsu', 'Multi Inverter', INV, 'R410A', FC, VIG, [['AOYG14LAC2 (2 bocas)', 3500], ['AOYG18LAC2 (2 bocas)', 4500], ['AOYG24LAT3 (3 bocas)', 6000]]],
        [MS, 'Midea', 'Multi Inverter', INV, 'R410A', FC, VIG, [['M2OD-18HFN8 (2 bocas)', 4500], ['M3OD-27HFN8 (3 bocas)', 6800], ['M4OD-36HFN8 (4 bocas)', 9000]]],
        [MS, 'Daikin', 'Multi Inverter', INV, 'R32', FC, VIG, [['2MXM50 (2 bocas)', 4300], ['3MXM68 (3 bocas)', 5800], ['4MXM80 (4 bocas)', 6900]]],

        // ================= VRF / VRV =================
        [VRF, 'LG', 'Multi V 5', INV, 'R410A', FC, VIG, [['ARUM080LTE5 (8 HP)', 19300], ['ARUM120LTE5 (12 HP)', 29000], ['ARUM200LTE5 (20 HP)', 48100]]],
        [VRF, 'Samsung', 'DVM S', INV, 'R410A', FC, VIG, [['AM080FXVAGH (8 HP)', 19300], ['AM120FXVAGH (12 HP)', 29000], ['AM200FXVAGH (20 HP)', 48100]]],
        [VRF, 'Daikin', 'VRV IV', INV, 'R410A', FC, VIG, [['RXYQ8T (8 HP)', 19300], ['RXYQ12T (12 HP)', 29000], ['RXYQ20T (20 HP)', 48100]]],
        [VRF, 'Hitachi', 'Set Free', INV, 'R410A', FC, VIG, [['RAS-8FSXNSE (8 HP)', 19300], ['RAS-12FSXNSE (12 HP)', 29000]]],
        [VRF, 'Midea', 'V6', INV, 'R410A', FC, VIG, [['MV6-252WV2GN1 (8 HP)', 19300], ['MV6-335WV2GN1 (12 HP)', 29000]]],
        [VRF, 'Fujitsu', 'Airstage V-III', INV, 'R410A', FC, VIG, [['AJY072LELBH (8 HP)', 19300], ['AJY108LELBH (12 HP)', 29000]]]
    ];

    // ================================================================
    // 2. HELADERAS, FREEZERS Y EXHIBIDORAS (Argentina - Vigentes y Antiguas)
    //    [tipo, marca, linea, tecnologia, refrigerante, funcion, estado, [[modelo, litros], ...]]
    // ================================================================
    const SERIES_REFRIGERACION = [
        // ================= HELADERAS CÍCLICAS =================
        // Patrick
        [HC, 'Patrick', 'Clásica (R12)', ONOFF, 'R12', CIC, DISC, [['HPK120', 260], ['HPK135', 277], ['HPK141', 364]]],
        [HC, 'Patrick', 'Fag / Clásica (R134a)', ONOFF, 'R134a', CIC, DISC, [['HPK136', 295], ['HPK151', 388], ['HPK310', 310]]],
        [HC, 'Patrick', 'Cíclica Con Freezer', ONOFF, 'R600a', CIC, VIG, [['HPK135M00', 277], ['HPK141M00', 364], ['HPK151M11', 388], ['HPK350M00', 350], ['HPK410M00', 410]]],

        // Drean
        [HC, 'Drean', 'Cíclica Con Freezer', ONOFF, 'R600a', CIC, VIG, [['HDR280F00', 277], ['HDR320F00', 314], ['HDR370F00', 364], ['HDR400F00', 388]]],

        // Gafa
        [HC, 'Gafa', 'Clásica (R134a)', ONOFF, 'R134a', CIC, DISC, [['HGF357', 286], ['HGF367', 330], ['HGF377', 350], ['HGF387', 374]]],
        [HC, 'Gafa', 'Cíclica Con Freezer', ONOFF, 'R600a', CIC, VIG, [['HGF358AW', 286], ['HGF368AW', 330], ['HGF378AFB', 350], ['HGF388AFB', 374]]],

        // Koh-i-Noor
        [HC, 'Koh-i-Noor', 'Clásica / Doble Motor (R12)', ONOFF, 'R12', CIC, DISC, [['KDA-4194 (R12)', 380], ['KGA-4094 (R12)', 340]]],
        [HC, 'Koh-i-Noor', 'Clásica (R134a)', ONOFF, 'R134a', CIC, DISC, [['KDA-4194', 380], ['KDA-4394', 413], ['KGA-4094', 340], ['KGA-4294', 380]]],
        [HC, 'Koh-i-Noor', 'Cíclica Eco / Acero', ONOFF, 'R600a', CIC, VIG, [['KGA-4094/7', 340], ['KGA-4294/7', 380], ['KDA-4194/7', 380], ['KDA-4394/7', 413]]],

        // Eslabón de Lujo (clásicas Whirlpool AR)
        [HC, 'Eslabón de Lujo', 'Clásica (R12)', ONOFF, 'R12', CIC, DISC, [['ERD29', 280], ['ERD34', 330], ['ERM30', 295]]],
        [HC, 'Eslabón de Lujo', 'Con Freezer (R134a)', ONOFF, 'R134a', CIC, DISC, [['ERD36', 350], ['ERM39', 360], ['ERM44', 405], ['EWH31', 300]]],

        // Siam
        [HC, 'Siam', 'Bochita / Clásica (R12)', ONOFF, 'R12', CIC, DISC, [['Siam 75', 220], ['Siam 90', 260], ['Siam 100', 300]]],
        [HC, 'Siam', 'Cíclica (R134a)', ONOFF, 'R134a', CIC, DISC, [['HSI-CC35', 340], ['HSI-FT12', 300]]],
        [HC, 'Siam', 'Cíclica Con Freezer', ONOFF, 'R600a', CIC, VIG, [['HSI-CT13', 280], ['HSI-FT13', 310], ['HSI-CT36', 360]]],

        // Briket
        [HC, 'Briket', 'Cíclica (R134a)', ONOFF, 'R134a', CIC, DISC, [['BK2F1400', 280], ['BK2F1600', 320], ['BK2F1710 (R134a)', 355]]],
        [HC, 'Briket', 'Cíclica Con Freezer', ONOFF, 'R600a', CIC, VIG, [['BK2F1410', 280], ['BK2F1610', 320], ['BK2F1710', 355], ['BK2F1820', 390]]],

        // Columbia
        [HC, 'Columbia', 'Clásica (R12 / R134a)', ONOFF, 'R134a', CIC, DISC, [['HTP-2294', 280], ['HTP-2334', 317], ['HTF-2334', 330]]],
        [HC, 'Columbia', 'Cíclica Con Freezer', ONOFF, 'R600a', CIC, VIG, [['HTP-2304/7', 290], ['HTF-2334/7', 330]]],

        // Philco / Electrolux / Bambi / Antiguas históricas AR
        [HC, 'Philco', 'Cíclica Con Freezer', ONOFF, 'R600a', CIC, VIG, [['PHCT260', 260], ['PHCT290', 290], ['PHCT340', 340], ['PHCT360', 360]]],
        [HC, 'Electrolux', 'Cycle Defrost (R134a)', ONOFF, 'R134a', CIC, DISC, [['DC35A', 260], ['DC44', 362], ['DC49A', 462]]],
        [HC, 'Bambi', 'Cíclica Con Freezer', ONOFF, 'R600a', CIC, VIG, [['2F-1400', 280], ['2F-1600', 320], ['2F-1800', 365]]],
        [HC, 'Whirlpool', 'Cíclica (R134a)', ONOFF, 'R134a', CIC, DISC, [['ARB210', 310], ['ARB220', 340], ['WRD34', 330]]],
        [HC, 'Saccol', 'Clásica (R12)', ONOFF, 'R12', CIC, DISC, [['Saccol 11 Pies', 310], ['Saccol 13 Pies', 360]]],
        [HC, 'Aurora', 'Clásica (R12)', ONOFF, 'R12', CIC, DISC, [['AU-280', 280], ['AU-340', 340]]],
        [HC, 'General Electric', 'Clásica (R12 / R134a)', ONOFF, 'R134a', CIC, DISC, [['TBF18', 380], ['RGS19', 410]]],
        [HC, 'Coventry', 'Cíclica (R134a)', ONOFF, 'R134a', CIC, DISC, [['CHF-290', 290], ['CHF-350', 350]]],

        // ================= HELADERAS NO FROST =================
        // Samsung
        [HN, 'Samsung', 'No Frost (R134a)', ONOFF, 'R134a', NF, DISC, [['RT29FAR', 299], ['RT32FAR', 321], ['RT35FAR', 362], ['RT38FAR', 384]]],
        [HN, 'Samsung', 'Digital Inverter Twin Cooling', INV, 'R600a', DC, VIG, [['RT29K577J', 299], ['RT32K5930', 321], ['RT38K5932', 384], ['RT43K6641', 440], ['RT46K6641', 453], ['RT53K6541', 526]]],

        // LG
        [HN, 'LG', 'No Frost (R134a)', ONOFF, 'R134a', NF, DISC, [['GR-349', 310], ['GR-389', 350], ['GR-459', 410], ['GN-B372', 340]]],
        [HN, 'LG', 'Smart Inverter No Frost', INV, 'R600a', NF, VIG, [['GT29BPP', 254], ['GT32WPP', 312], ['GT40SGP', 395], ['GT46SGP', 437]]],

        // Whirlpool
        [HN, 'Whirlpool', 'No Frost Clásica (R134a)', ONOFF, 'R134a', NF, DISC, [['WRM34', 320], ['WRM37', 340], ['WRM39', 352], ['WRM41', 375], ['WRM44', 403], ['WRM48', 429]]],
        [HN, 'Whirlpool', 'No Frost Evox', ONOFF, 'R600a', NF, VIG, [['WRM39CK', 352], ['WRM45AK', 400], ['WRM51AK', 443], ['WRM54CK', 462]]],
        [HN, 'Whirlpool', 'No Frost Xpert Inverter', INV, 'R600a', NF, VIG, [['WRM45B1', 400], ['WRM54B1', 462]]],

        // Drean
        [HN, 'Drean', 'Neo Frost', ONOFF, 'R600a', NF, VIG, [['HDR370N00', 360], ['HDR400N30', 392]]],
        [HN, 'Drean', 'Neo Frost Inverter', INV, 'R600a', DC, VIG, [['HDR400N40I', 392], ['HDR430N40I', 420]]],

        // Patrick
        [HN, 'Patrick', 'No Frost', ONOFF, 'R600a', NF, VIG, [['HPK380N', 360], ['HPK420N', 410], ['HPK720M', 380], ['HPK750M', 420]]],

        // Gafa
        [HN, 'Gafa', 'No Frost', ONOFF, 'R600a', NF, VIG, [['HGNF300', 290], ['HGNF350', 340], ['HGNF400', 390]]],

        // Electrolux
        [HN, 'Electrolux', 'No Frost (R134a)', ONOFF, 'R134a', NF, DISC, [['DF35', 310], ['DF42', 382], ['DFN39', 342], ['DW42X', 380]]],
        [HN, 'Electrolux', 'No Frost', ONOFF, 'R600a', NF, VIG, [['DF3500P', 310], ['DFN3500', 340], ['DFN41', 371], ['DW44S', 400]]],

        // Koh-i-Noor / Siam / Philco / Midea / BGH / Hisense / Bosch
        [HN, 'Koh-i-Noor', 'No Frost', ONOFF, 'R600a', NF, VIG, [['KHGF-41D', 413], ['KHDA-43D', 430]]],
        [HN, 'Siam', 'No Frost', ONOFF, 'R600a', NF, VIG, [['HSI-NT40', 360]]],
        [HN, 'Siam', 'No Frost Inverter', INV, 'R600a', NF, VIG, [['HSI-NT45I', 410]]],
        [HN, 'Philco', 'No Frost', ONOFF, 'R600a', NF, VIG, [['PHNT320', 310], ['PHNT370', 360]]],
        [HN, 'Midea', 'No Frost', ONOFF, 'R600a', NF, VIG, [['MDRT280', 260], ['MDRT385', 340]]],
        [HN, 'BGH', 'No Frost', ONOFF, 'R600a', NF, VIG, [['BRF-350', 340], ['BRF-410', 400]]],
        [HN, 'Hisense', 'No Frost', ONOFF, 'R600a', NF, VIG, [['RT-320N', 310], ['RT-420N', 410]]],
        [HN, 'Bosch', 'No Frost (R134a / R600a)', ONOFF, 'R600a', NF, DISC, [['KDN42', 395], ['KDN46', 440], ['KSU36', 340], ['KSU44', 410]]],

        // ================= HELADERAS COMBI (FREEZER INFERIOR) =================
        [HCB, 'Samsung', 'Combi Digital Inverter', INV, 'R600a', NF, VIG, [['RB33A3070', 328], ['RB38T600F', 385]]],
        [HCB, 'LG', 'Combi Smart Inverter', INV, 'R600a', NF, VIG, [['GB41BPP', 341], ['GB45SPP', 419]]],
        [HCB, 'Whirlpool', 'Combi Inverter', INV, 'R600a', NF, VIG, [['WRE57K2', 443], ['WRE57D1', 460]]],
        [HCB, 'Electrolux', 'Combi AutoSense Inverter', INV, 'R600a', NF, VIG, [['IB53X', 490], ['IB45S', 400]]],
        [HCB, 'Koh-i-Noor', 'Combi Doble Motor', ONOFF, 'R600a', CIC, VIG, [['KGB-4094/7', 350], ['KDB-4194/7', 380]]],
        [HCB, 'Siam', 'Combi No Frost', ONOFF, 'R600a', NF, VIG, [['HSI-CB42', 360]]],
        [HCB, 'Midea', 'Combi Inverter', INV, 'R600a', NF, VIG, [['MDRB410', 340], ['MDRB470', 410]]],
        [HCB, 'Hisense', 'Combi No Frost', INV, 'R600a', NF, VIG, [['RB-410N', 360]]],
        [HCB, 'Ariston', 'Combi (R600a)', ONOFF, 'R600a', NF, DISC, [['MTM1911', 350], ['MBA45D2', 400]]],

        // ================= SIDE BY SIDE / FRENCH DOOR =================
        [HSB, 'Samsung', 'Side by Side Digital Inverter', INV, 'R600a', DC, VIG, [['RS65R5411', 617], ['RS68A8820', 647]]],
        [HSB, 'Samsung', 'French Door Digital Inverter', INV, 'R600a', DC, VIG, [['RF27T5501', 690]]],
        [HSB, 'LG', 'Side by Side / InstaView', INV, 'R600a', NF, VIG, [['LS65SXN', 601], ['GS65SPP', 611], ['LM65SXT (French Door)', 630]]],
        [HSB, 'Whirlpool', 'Side by Side / French Door', INV, 'R600a', NF, VIG, [['WRS588', 580], ['WRO85AK (French Door)', 554]]],
        [HSB, 'Electrolux', 'Multidoor Inverter', INV, 'R600a', NF, VIG, [['DM84X', 579]]],
        [HSB, 'Philco', 'Side by Side Inverter', INV, 'R600a', NF, VIG, [['PHSB530', 518]]],
        [HSB, 'Midea', 'Side by Side Inverter', INV, 'R600a', NF, VIG, [['MDRS619', 510]]],
        [HSB, 'BGH', 'Side by Side Inverter', INV, 'R600a', NF, VIG, [['BRF-520S', 518]]],
        [HSB, 'Hisense', 'Side by Side Inverter', INV, 'R600a', NF, VIG, [['RS-580N', 535]]],
        [HSB, 'General Electric', 'Profile Side by Side (R134a)', ONOFF, 'R134a', NF, DISC, [['Profile PSH23', 620], ['Profile GSS25', 650]]],

        // ================= FREEZERS HORIZONTALES Y VERTICALES =================
        [FH, 'Gafa', 'Eternity (R134a)', ONOFF, 'R134a', FE, DISC, [['Eternity S120', 117], ['Eternity L210', 202], ['Eternity XL290', 284], ['Eternity XXL410', 408]]],
        [FH, 'Gafa', 'Eternity Eco', ONOFF, 'R600a', FE, VIG, [['FGHI200', 199], ['FGHI300', 290], ['FGHI400', 408]]],
        [FH, 'Briket', 'Freezer Pozo', ONOFF, 'R290', FE, VIG, [['FR3100', 240], ['FR4100', 310], ['FR5100', 410]]],
        [FH, 'Inelro', 'Freezer Pozo Comercial', ONOFF, 'R290', FE, VIG, [['FIH-330', 330], ['FIH-550', 550]]],
        [FH, 'Bambi', 'Freezer Horizontal', ONOFF, 'R600a', FE, VIG, [['FH-320', 320], ['FH-450', 450]]],
        [FH, 'Teora', 'Freezer Pozo', ONOFF, 'R290', FE, VIG, [['FH-420', 420]]],
        [FH, 'Philco', 'Freezer Horizontal', ONOFF, 'R600a', FE, VIG, [['PHFH145', 145], ['PHFH295', 295]]],
        [FV, 'Whirlpool', 'Freezer Vertical', ONOFF, 'R600a', NF, VIG, [['WVR28', 228], ['WVR25', 210]]],
        [FV, 'Patrick', 'Freezer Vertical', ONOFF, 'R600a', FE, VIG, [['FPK180', 165], ['FPK240', 220]]],
        [FV, 'Siam', 'Freezer Vertical', ONOFF, 'R600a', FE, VIG, [['FSI-VT20', 190]]],
        [FV, 'BGH', 'Freezer Vertical', ONOFF, 'R600a', NF, VIG, [['BFV-240', 240]]],

        // ================= EXHIBIDORAS Y REFRIGERACIÓN COMERCIAL =================
        [EV, 'Inelro', 'Exhibidora Vertical (R134a)', ONOFF, 'R134a', FF, DISC, [['MT-17 (R134a)', 470], ['MT-980 (R134a)', 980]]],
        [EV, 'Inelro', 'Exhibidora Vertical Eco', ONOFF, 'R290', FF, VIG, [['MT-360', 360], ['MT-470', 470], ['MT-500', 500], ['MT-980 (2 puertas)', 980], ['MT-1500 (3 puertas)', 1500]]],
        [EV, 'Briket', 'Exhibidora Master', ONOFF, 'R290', FF, VIG, [['Master 3200', 320], ['Master 4700', 470], ['Master 5000', 500]]],
        [EV, 'Teora', 'Exhibidora Vertical', ONOFF, 'R290', FF, VIG, [['EV-370', 370], ['EV-470', 470], ['EV-950 (2 puertas)', 950]]],
        [EV, 'Bambi', 'Exhibidora Vertical', ONOFF, 'R290', FF, VIG, [['EX-380', 380], ['EX-480', 480]]],
        [EV, 'Metalfrio', 'Exhibidora Bebidas', ONOFF, 'R290', FF, VIG, [['VN44', 440], ['VB40', 400], ['VB99 (2 puertas)', 990]]],
        [EV, 'Frare', 'Exhibidora Comercial', ONOFF, 'R134a', FF, VIG, [['FR-400', 400], ['FR-900 (2 puertas)', 900]]],
        [EB, 'Inelro', 'Batea Vidrio Curvo', ONOFF, 'R404A', FF, VIG, [['BT-1200', 480], ['BT-2000', 750]]],
        [EB, 'Frare', 'Batea Carnicera / Fiambrera', ONOFF, 'R404A', FE, VIG, [['Batea 1.5m', 500], ['Batea 2.0m', 700], ['Batea 2.5m', 900]]],
        [HCM, 'Costan', 'Mural / Heladera Comercial', ONOFF, 'R404A', FF, VIG, [['Mural 2m', 1200], ['Mural 3m', 1800]]],

        // ================= FRIGOBARES Y CAVAS =================
        [FB, 'Philco', 'Frigobar', ONOFF, 'R600a', CIC, VIG, [['PHFB93', 93]]],
        [FB, 'Midea', 'Frigobar', ONOFF, 'R600a', CIC, VIG, [['MDRD129', 93]]],
        [FB, 'Lacar', 'Frigobar', ONOFF, 'R600a', CIC, VIG, [['FR-90', 90]]],
        [FB, 'Vondom', 'Cava de Vinos', ONOFF, 'R600a', TE, VIG, [['T18 (18 bot.)', 50], ['T28 (28 bot.)', 78]]]
    ];

    function slug(txt) {
        return String(txt || '')
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    }

    function frigoriasToBtu(fg) {
        return Math.round((Number(fg) || 0) * 3.968 / 1000) * 1000;
    }

    function frigoriasToKw(fg) {
        return Math.round((Number(fg) || 0) * 1.163 / 100) / 10;
    }

    function wattsToFrigorias(w) {
        return Math.round((Number(w) || 0) * 0.86);
    }

    function btuToFrigorias(btu) {
        return Math.round((Number(btu) || 0) / 3.968);
    }

    /**
     * Parsea entradas de capacidad en formato argentino (ej: "5.150", "5.150w", "2.675W",
     * "5.800 kcal/h", "5.000fg.", "12.000 BTU", "3,5 kW", "3 TR") devolviendo frigorías enteras.
     */
    function parseFrigoriasInput(raw) {
        const str = String(raw ?? '').trim();
        if (!str) return { frigorias: 0, originalValue: 0, unit: 'fg', converted: false };

        const match = str.match(/(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(kw|watts?|w\b|btu|tr|ton(?:eladas?)?|kcl\/h|kcal\/h|kcal|fg\.?|frigor[ií]as?)?/i);
        if (!match) return { frigorias: 0, originalValue: 0, unit: 'fg', converted: false };

        let numStr = match[1];
        const unitRaw = (match[2] || '').toLowerCase().replace(/\.$/, '');

        // Interpretar separador de miles argentino (ej. "5.150" -> 5150, "12.000" -> 12000)
        // Salvo para kW/TR donde "3.5" o "3,5" es decimal real
        const isSmallDecimalUnit = unitRaw === 'kw' || unitRaw === 'tr' || unitRaw.startsWith('ton');
        if (!isSmallDecimalUnit && /^\d{1,3}(?:\.\d{3})+$/.test(numStr)) {
            numStr = numStr.replace(/\./g, '');
        } else if (!isSmallDecimalUnit && /^\d{1,3}(?:,\d{3})+$/.test(numStr)) {
            numStr = numStr.replace(/,/g, '');
        } else {
            numStr = numStr.replace(',', '.');
        }

        const val = parseFloat(numStr);
        if (!val || isNaN(val)) return { frigorias: 0, originalValue: 0, unit: 'fg', converted: false };

        if (unitRaw === 'kw') {
            return { frigorias: Math.round(val * 860), originalValue: val, unit: 'kW', converted: true };
        }
        if (unitRaw === 'w' || unitRaw === 'watt' || unitRaw === 'watts') {
            return { frigorias: wattsToFrigorias(val), originalValue: val, unit: 'W', converted: true };
        }
        if (unitRaw === 'btu') {
            return { frigorias: btuToFrigorias(val), originalValue: val, unit: 'BTU', converted: true };
        }
        if (unitRaw === 'tr' || unitRaw.startsWith('ton')) {
            return { frigorias: Math.round(val * 3024), originalValue: val, unit: 'TR', converted: true };
        }
        return { frigorias: Math.round(val), originalValue: val, unit: unitRaw ? 'fg' : 'fg', converted: false };
    }

    const MARCAS_AIRES_AR = [...new Set(SERIES_AIRES.map(s => s[1]))].sort((a, b) => a.localeCompare(b, 'es'));

    /**
     * Extrae marca, modelo, capacidad, refrigerante y última presión de textos libres cargados
     * en planillas previas (ej: "BGH BSE23CJ 2.675w R22: 59.9psi/1.2k",
     * "Unidad interior [tac-24chs/bga 5.800 kcal/h frio R-22 59.9 psi").
     */
    function parseEquipoFreeText(rawModelText, rawCapText = '', rawGasText = '') {
        const full = [rawModelText, rawCapText, rawGasText].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
        const lower = full.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

        // 1. Detectar refrigerante
        let refrigerante = '';
        const gasMatch = full.match(/\bR[\s-]?(410A?|32|22|407C|290|600a|134a|404A|12)\b/i);
        if (gasMatch) {
            const g = gasMatch[1].toUpperCase();
            if (g === '410' || g === '410A') refrigerante = 'R410A';
            else if (g === '600A') refrigerante = 'R600a';
            else if (g === '134A') refrigerante = 'R134a';
            else refrigerante = 'R' + g;
        }

        // 2. Detectar presión / lectura técnica
        let ultimaPresion = '';
        const presMatch = full.match(/(\d+(?:[.,]\d+)?\s*psi(?:\s*\/\s*[\d.,]+\s*[a-zA-Z?]+)?)/i);
        if (presMatch) ultimaPresion = presMatch[1].trim();

        // 3. Detectar capacidad (frigorías / kcal/h / W / BTU)
        let capacidad = String(rawCapText || '').trim();
        let frigorias = 0;
        const capSource = capacidad || full;
        const capExplicitMatch = capSource.match(/(\d{1,3}(?:[.,]\d{3})+|\d{3,5})\s*(?:fg\.?|frigor[ií]as?|kcl\/h|kcal\/h|kcal|watts?|w\b|btu)/i);
        if (capExplicitMatch) {
            const parsed = parseFrigoriasInput(capExplicitMatch[0]);
            if (parsed.frigorias >= 500) {
                frigorias = parsed.frigorias;
                capacidad = parsed.converted
                    ? `${parsed.frigorias} fg (${capExplicitMatch[0].trim()})`
                    : `${parsed.frigorias} fg`;
            }
        } else if (capacidad) {
            const parsed = parseFrigoriasInput(capacidad);
            if (parsed.frigorias >= 500) frigorias = parsed.frigorias;
        }

        // 4. Detectar marca (ordenando de más larga a más corta para evitar falsos parciales)
        let marca = '';
        const sortedBrands = [...MARCAS_AIRES_AR].sort((a, b) => b.length - a.length);
        for (const b of sortedBrands) {
            const bNorm = b.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
            const esc = bNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            if (new RegExp(`(?:^|[^a-z0-9])${esc}(?:$|[^a-z0-9])`, 'i').test(lower)) {
                marca = b;
                break;
            }
        }
        if (!marca && /\btophouse\b/i.test(lower)) marca = 'Top House';
        if (!marca && /\bge\b/i.test(lower)) marca = 'General Electric';
        if (!marca && /\btac[a-z]?-?\d{2,4}/i.test(full)) marca = 'TCL';

        // 5. Detectar código de modelo
        let modelo = '';
        const cleanedForModel = String(rawModelText || full)
            .replace(/unidad\s+(?:interior|exterior)/gi, ' ')
            .replace(/\bmodelo\b/gi, ' ')
            .replace(/[\[\]()]/g, ' ')
            .replace(/(\d+(?:[.,]\d+)?\s*psi(?:\s*\/\s*[\d.,]+\s*[a-zA-Z?]+)?)/gi, ' ')
            .replace(/\bR[\s-]?(410A?|32|22|407C|290|600a|134a|404A|12)\b/gi, ' ')
            .replace(/(\d{1,3}(?:[.,]\d{3})+|\d{3,5})\s*(?:fg\.?|frigor[ií]as?|kcl\/h|kcal\/h|kcal|watts?|w\b|btu)/gi, ' ')
            .replace(/\b(?:solo\s+)?fr[ií]o(?:\s*\/\s*calor)?\b/gi, ' ')
            .replace(/[:;]+/g, ' ');

        let withoutBrand = cleanedForModel;
        if (marca) {
            const escM = marca.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            withoutBrand = withoutBrand.replace(new RegExp(`(?:^|\\s)${escM}(?:$|\\s)`, 'ig'), ' ');
        }
        const tokens = withoutBrand.trim().split(/\s+/).filter(Boolean);
        // Priorizar tokens alfanuméricos tipo código de modelo (ej. TAC-24CHS/BGA, BSE23CJ, TAC09CHS/BGA)
        const modelToken = tokens.find(t => /[a-zA-Z]/.test(t) && /\d/.test(t) && t.length >= 4 && !/^\d+[.,]?\d*[kKaAvV]?$/.test(t));
        if (modelToken) {
            modelo = modelToken.toUpperCase();
        } else {
            const residual = tokens.filter(t => !/^[\/.,\-?]+$/.test(t) && !/^\d+[.,]?\d*[kK]?$/.test(t)).join(' ').trim();
            if (residual && residual.length >= 2) modelo = residual;
        }

        return { marca, modelo, frigorias, capacidad, refrigerante, ultimaPresion };
    }

    function buildCatalogo() {
        const list = [];
        const seen = new Set();

        SERIES_AIRES.forEach(([tipo, marca, linea, tecnologia, refrigerante, funcion, estado, modelos]) => {
            modelos.forEach(([modelo, frigorias]) => {
                const id = 'eq_' + slug(marca + '_' + modelo);
                if (seen.has(id)) return;
                seen.add(id);
                list.push({
                    id,
                    categoria: 'climatizacion',
                    tipo,
                    marca,
                    linea,
                    modelo,
                    frigorias,
                    btu: frigoriasToBtu(frigorias),
                    kw: frigoriasToKw(frigorias),
                    capacidad: frigorias + ' fg',
                    tecnologia,
                    refrigerante,
                    funcion,
                    estado,
                    origen: 'catalogo_base'
                });
            });
        });

        SERIES_REFRIGERACION.forEach(([tipo, marca, linea, tecnologia, refrigerante, funcion, estado, modelos]) => {
            modelos.forEach(([modelo, litros]) => {
                let id = 'eq_' + slug(marca + '_' + modelo);
                if (seen.has(id)) id = 'eq_' + slug(tipo + '_' + marca + '_' + modelo);
                if (seen.has(id)) return;
                seen.add(id);
                list.push({
                    id,
                    categoria: 'refrigeracion',
                    tipo,
                    marca,
                    linea,
                    modelo,
                    litros,
                    capacidad: litros ? litros + ' L' : '',
                    tecnologia,
                    refrigerante,
                    funcion,
                    estado,
                    origen: 'catalogo_base'
                });
            });
        });

        return list;
    }

    window.EquiposCatalogoAR = {
        CATEGORIAS,
        TIPOS_POR_CATEGORIA,
        TIPOS,
        TIPOS_CUSTOM,
        TECNOLOGIAS,
        TECNOLOGIAS_POR_CATEGORIA,
        FUNCIONES,
        FUNCIONES_POR_CATEGORIA,
        REFRIGERANTES_POR_CATEGORIA,
        ESTADOS,
        MARCAS_AIRES_AR,
        inferCategoria,
        build: buildCatalogo,
        slug,
        frigoriasToBtu,
        frigoriasToKw,
        wattsToFrigorias,
        btuToFrigorias,
        parseFrigoriasInput,
        parseEquipoFreeText
    };
})();
