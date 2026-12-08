const ControlesJuego = (() => {
    const STORAGE_KEY = 'controlesJuego_v1';

    const ACCIONES = [
        { id: 'izquierda', nombre: 'Mover Izquierda', teclaDefault: 65, xboxDefault: 14, xboxNota: 'Stick Izq ← / ' },
        { id: 'derecha', nombre: 'Mover Derecha', teclaDefault: 68, xboxDefault: 15, xboxNota: 'Stick Izq → / ' },
        { id: 'saltar', nombre: 'Saltar / Doble Salto', teclaDefault: 87, xboxDefault: 0, xboxNota: '' },
        { id: 'dash', nombre: 'Dash', teclaDefault: 16, xboxDefault: 1, xboxNota: '' },
        { id: 'cambiarArma', nombre: 'Cambiar Arma', teclaDefault: 32, xboxDefault: 3, xboxNota: '' },
        { id: 'atacarBtn', nombre: 'Atacar (Dirección actual)', teclaDefault: 74, xboxDefault: 2, xboxNota: '' },
        { id: 'atacarIzq', nombre: 'Atacar Izquierda', teclaDefault: 37, xboxDefault: null, xboxFijo: 'Stick Der ←' },
        { id: 'atacarDer', nombre: 'Atacar Derecha', teclaDefault: 39, xboxDefault: null, xboxFijo: 'Stick Der →' },
        { id: 'atacarArr', nombre: 'Atacar Arriba', teclaDefault: 38, xboxDefault: null, xboxFijo: 'Stick Der ↑' },
        { id: 'atacarAbj', nombre: 'Atacar Abajo', teclaDefault: 40, xboxDefault: null, xboxFijo: 'Stick Der ↓' },
        { id: 'pausa', nombre: 'Menú de Pausa', teclaDefault: 27, xboxDefault: 9, xboxNota: '' }
    ];

    const NOMBRES_TECLAS = {
        8: 'BORRAR',
        9: 'TAB',
        13: 'ENTER',
        16: 'SHIFT',
        17: 'CTRL',
        18: 'ALT',
        20: 'BLOQ MAYÚS',
        27: 'ESC',
        32: 'ESPACIO',
        33: 'RE PÁG',
        34: 'AV PÁG',
        35: 'FIN',
        36: 'INICIO',
        37: 'FLECHA ←',
        38: 'FLECHA ↑',
        39: 'FLECHA →',
        40: 'FLECHA ↓',
        45: 'INSERT',
        46: 'SUPR',
        96: 'NUM 0',
        97: 'NUM 1',
        98: 'NUM 2',
        99: 'NUM 3',
        100: 'NUM 4',
        101: 'NUM 5',
        102: 'NUM 6',
        103: 'NUM 7',
        104: 'NUM 8',
        105: 'NUM 9',
        186: ';',
        187: '+',
        188: ',',
        189: '-',
        190: '.',
        191: '/',
        192: 'Ñ'
    };

    const NOMBRES_XBOX = {
        0: 'Botón A',
        1: 'Botón B',
        2: 'Botón X',
        3: 'Botón Y',
        4: 'LB',
        5: 'RB',
        6: 'LT',
        7: 'RT',
        8: 'VIEW',
        9: 'MENU / START',
        10: 'Stick Izq (L3)',
        11: 'Stick Der (R3)',
        12: 'D-Pad ↑',
        13: 'D-Pad ↓',
        14: 'D-Pad ←',
        15: 'D-Pad →',
        16: 'Botón Xbox'
    };

    function crearPorDefecto() {
        const mapa = {};
        ACCIONES.forEach((acc) => {
            mapa[acc.id] = {
                tecla: acc.teclaDefault,
                xbox: acc.xboxDefault
            };
        });
        return mapa;
    }

    function obtener() {
        const base = crearPorDefecto();
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return base;
            const parsed = JSON.parse(raw);
            ACCIONES.forEach((acc) => {
                const guardado = parsed?.[acc.id];
                if (guardado && typeof guardado === 'object') {
                    if (typeof guardado.tecla === 'number') {
                        base[acc.id].tecla = guardado.tecla;
                    }
                    if (!acc.xboxFijo && (typeof guardado.xbox === 'number' || guardado.xbox === null)) {
                        base[acc.id].xbox = guardado.xbox;
                    }
                }
            });
        } catch (e) {
            return base;
        }
        return base;
    }

    function guardar(controles) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(controles));
        } catch (e) {
            // Ignorar si localStorage no está disponible
        }
    }

    function restablecer() {
        const def = crearPorDefecto();
        guardar(def);
        return def;
    }

    function nombreTecla(keyCode) {
        if (keyCode === null || keyCode === undefined) return 'SIN ASIGNAR';
        if (NOMBRES_TECLAS[keyCode]) return NOMBRES_TECLAS[keyCode];
        if (keyCode >= 65 && keyCode <= 90) return String.fromCharCode(keyCode);
        if (keyCode >= 48 && keyCode <= 57) return String.fromCharCode(keyCode);
        if (keyCode >= 112 && keyCode <= 123) return 'F' + (keyCode - 111);
        return 'TECLA ' + keyCode;
    }

    function nombreBotonXbox(btnIdx) {
        if (btnIdx === null || btnIdx === undefined) return 'SIN ASIGNAR';
        return NOMBRES_XBOX[btnIdx] || ('Botón ' + btnIdx);
    }

    function obtenerGamepad(scene) {
        if (scene && scene.input && scene.input.gamepad) {
            const pads = scene.input.gamepad.gamepads || [];
            for (let i = 0; i < pads.length; i++) {
                if (pads[i] && pads[i].connected) {
                    return { tipo: 'phaser', pad: pads[i] };
                }
            }
        }
        if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
            const navPads = navigator.getGamepads();
            if (navPads) {
                for (let i = 0; i < navPads.length; i++) {
                    if (navPads[i] && navPads[i].connected) {
                        return { tipo: 'native', pad: navPads[i] };
                    }
                }
            }
        }
        return null;
    }

    function botonPresionado(padWrapper, btnIdx) {
        if (!padWrapper || btnIdx === null || btnIdx === undefined) return false;
        const pad = padWrapper.pad;
        if (!pad || !pad.buttons || !pad.buttons[btnIdx]) return false;
        const btn = pad.buttons[btnIdx];
        if (typeof btn.pressed === 'boolean') {
            if (btn.pressed) return true;
        }
        if (typeof btn.value === 'number' && btn.value > 0.35) {
            return true;
        }
        return false;
    }

    function leerEje(padWrapper, axisIdx) {
        if (!padWrapper) return 0;
        const pad = padWrapper.pad;
        if (!pad || !pad.axes || pad.axes[axisIdx] === undefined) return 0;
        const axis = pad.axes[axisIdx];
        if (typeof axis === 'number') return axis;
        if (axis && typeof axis.getValue === 'function') return axis.getValue();
        if (axis && typeof axis.value === 'number') return axis.value;
        return 0;
    }

    function crearNavegadorMenu(scene, callbacks) {
        let bloqueoHasta = (scene?.time?.now || 0) + 220;
        let ultimoMovDir = null;
        let proximoRepeat = 0;
        let prevConfirm = true;
        let prevBack = true;
        let prevStart = true;

        function reiniciar(delayMs = 220) {
            bloqueoHasta = (scene?.time?.now || 0) + delayMs;
            prevConfirm = true;
            prevBack = true;
            prevStart = true;
            ultimoMovDir = null;
        }

        function actualizar() {
            const ahora = scene?.time?.now || 0;
            const padWrapper = obtenerGamepad(scene);
            if (!padWrapper) {
                prevConfirm = false;
                prevBack = false;
                prevStart = false;
                ultimoMovDir = null;
                return;
            }

            const axX = leerEje(padWrapper, 0);
            const axY = leerEje(padWrapper, 1);

            const arriba = botonPresionado(padWrapper, 12) || axY < -0.55;
            const abajo = botonPresionado(padWrapper, 13) || axY > 0.55;
            const izq = botonPresionado(padWrapper, 14) || axX < -0.55;
            const der = botonPresionado(padWrapper, 15) || axX > 0.55;

            const btnA = botonPresionado(padWrapper, 0);
            const btnB = botonPresionado(padWrapper, 1);
            const btnStart = botonPresionado(padWrapper, 9);

            if (ahora < bloqueoHasta) {
                prevConfirm = btnA;
                prevBack = btnB;
                prevStart = btnStart;
                return;
            }

            let dir = null;
            if (arriba) dir = 'arriba';
            else if (abajo) dir = 'abajo';
            else if (izq) dir = 'izquierda';
            else if (der) dir = 'derecha';

            if (dir) {
                if (dir !== ultimoMovDir || ahora >= proximoRepeat) {
                    const esRepeticion = dir === ultimoMovDir;
                    if (callbacks[dir]) callbacks[dir]();
                    ultimoMovDir = dir;
                    proximoRepeat = ahora + (esRepeticion ? 170 : 280);
                }
            } else {
                ultimoMovDir = null;
                proximoRepeat = 0;
            }

            if (btnA && !prevConfirm && callbacks.confirmar) {
                callbacks.confirmar();
            }
            if (btnB && !prevBack && callbacks.atras) {
                callbacks.atras();
            }
            if (btnStart && !prevStart && callbacks.start) {
                callbacks.start();
            }

            prevConfirm = btnA;
            prevBack = btnB;
            prevStart = btnStart;
        }

        return { actualizar, reiniciar };
    }

    return {
        ACCIONES,
        obtener,
        guardar,
        restablecer,
        nombreTecla,
        nombreBotonXbox,
        obtenerGamepad,
        botonPresionado,
        leerEje,
        crearNavegadorMenu
    };
})();
