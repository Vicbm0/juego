class MenuControles extends Phaser.Scene {
    constructor() {
        super('MenuControles');
    }

    init(data) {
        this.origen = data?.origen || 'MenuPrincipal';
    }

    create() {
        this.controles = ControlesJuego.obtener();
        this.esperando = null;
        this.botonesXboxPrevios = [];
        this.puedeCerrarConEsc = false;
        this.time.delayedCall(150, () => {
            this.puedeCerrarConEsc = true;
        });

        this.add.rectangle(500, 300, 1000, 600, 0x000000, 0.84).setInteractive();

        const panel = this.add.rectangle(500, 300, 880, 540, 0x161824, 0.97);
        panel.setStrokeStyle(4, 0x00ffcc);

        this.add.text(500, 56, 'CONTROLES (TECLADO Y MANDO XBOX)', {
            fontSize: '26px',
            fill: '#00ffcc',
            fontFamily: 'Arial Black',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        this.textoEstadoMando = this.add.text(500, 86, '', {
            fontSize: '14px',
            fill: '#9aa0b4',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        this.add.text(500, 108, 'Clic o Stick/D-Pad + A para cambiar  |  ESC o B para volver', {
            fontSize: '13px',
            fill: '#cfd4e6',
            fontFamily: 'Arial'
        }).setOrigin(0.5);

        this.add.text(115, 134, 'ACCIÓN', {
            fontSize: '14px',
            fill: '#00ffcc',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0, 0.5);

        this.add.text(505, 134, 'TECLADO', {
            fontSize: '14px',
            fill: '#00ffcc',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        this.add.text(765, 134, 'MANDO XBOX', {
            fontSize: '14px',
            fill: '#00ffcc',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        this.filasUI = {};
        this.filaSeleccion = 0;
        this.colSeleccion = 0; // 0 = Teclado / Restablecer, 1 = Xbox / Volver

        const inicioY = 164;
        const pasoY = 31;

        ControlesJuego.ACCIONES.forEach((acc, idx) => {
            const y = inicioY + idx * pasoY;
            const bgColor = idx % 2 === 0 ? 0x1d2030 : 0x181a28;
            this.add.rectangle(500, y, 810, 28, bgColor, 0.9);

            this.add.text(115, y, acc.nombre, {
                fontSize: '14px',
                fill: '#ffffff',
                fontFamily: 'Arial'
            }).setOrigin(0, 0.5);

            const btnTecla = this.add.rectangle(505, y, 190, 24, 0x292938)
                .setStrokeStyle(1.5, 0x5c5e70)
                .setInteractive({ useHandCursor: true });

            const txtTecla = this.add.text(505, y, '', {
                fontSize: '13px',
                fill: '#ffffff',
                fontFamily: 'Arial',
                fontStyle: 'bold'
            }).setOrigin(0.5);

            btnTecla.on('pointerover', () => {
                if (!this.esperando) {
                    this.filaSeleccion = idx;
                    this.colSeleccion = 0;
                    this.refrescarEtiquetas();
                }
            });
            btnTecla.on('pointerdown', () => this.iniciarRemapeo('tecla', acc.id));

            let btnXbox = null;
            let txtXbox = null;

            if (acc.xboxFijo) {
                this.add.rectangle(765, y, 250, 24, 0x1e2636)
                    .setStrokeStyle(1, 0x35465c);
                txtXbox = this.add.text(765, y, acc.xboxFijo, {
                    fontSize: '13px',
                    fill: '#8be9d8',
                    fontFamily: 'Arial',
                    fontStyle: 'bold'
                }).setOrigin(0.5);
            } else {
                btnXbox = this.add.rectangle(765, y, 250, 24, 0x292938)
                    .setStrokeStyle(1.5, 0x5c5e70)
                    .setInteractive({ useHandCursor: true });

                txtXbox = this.add.text(765, y, '', {
                    fontSize: '13px',
                    fill: '#ffffff',
                    fontFamily: 'Arial',
                    fontStyle: 'bold'
                }).setOrigin(0.5);

                btnXbox.on('pointerover', () => {
                    if (!this.esperando) {
                        this.filaSeleccion = idx;
                        this.colSeleccion = 1;
                        this.refrescarEtiquetas();
                    }
                });
                btnXbox.on('pointerdown', () => this.iniciarRemapeo('xbox', acc.id));
            }

            this.filasUI[acc.id] = { acc, btnTecla, txtTecla, btnXbox, txtXbox };
        });

        // Botones inferiores (filaSeleccion === ControlesJuego.ACCIONES.length)
        this.btnRestablecer = this.crearBotonAccion(330, 532, 'RESTABLECER', 0x5c3d1e, 0xf2c24e, () => {
            this.esperando = null;
            this.controles = ControlesJuego.restablecer();
            this.refrescarEtiquetas();
        }, ControlesJuego.ACCIONES.length, 0);

        this.btnVolver = this.crearBotonAccion(670, 532, 'VOLVER', 0x136954, 0x00ffcc, () => {
            this.cerrarMenu();
        }, ControlesJuego.ACCIONES.length, 1);

        this.refrescarEtiquetas();
        this.actualizarEstadoMando();

        this.input.keyboard.on('keydown', (event) => {
            if (this.esperando && this.esperando.tipo === 'tecla') {
                event.preventDefault();
                if (event.keyCode === 27 && this.esperando.id !== 'pausa') {
                    this.esperando = null;
                    this.refrescarEtiquetas();
                    return;
                }
                this.asignarTecla(this.esperando.id, event.keyCode);
                return;
            }

            if (this.esperando && this.esperando.tipo === 'xbox' && event.keyCode === 27) {
                this.esperando = null;
                this.refrescarEtiquetas();
                return;
            }

            if (!this.esperando && event.keyCode === 27 && this.puedeCerrarConEsc) {
                this.cerrarMenu();
            }
        });

        this.navegadorMando = ControlesJuego.crearNavegadorMenu(this, {
            arriba: () => {
                const maxFila = ControlesJuego.ACCIONES.length;
                this.filaSeleccion = (this.filaSeleccion - 1 + maxFila + 1) % (maxFila + 1);
                this.ajustarColumnaValida();
                this.refrescarEtiquetas();
            },
            abajo: () => {
                const maxFila = ControlesJuego.ACCIONES.length;
                this.filaSeleccion = (this.filaSeleccion + 1) % (maxFila + 1);
                this.ajustarColumnaValida();
                this.refrescarEtiquetas();
            },
            izquierda: () => {
                this.colSeleccion = 0;
                this.refrescarEtiquetas();
            },
            derecha: () => {
                if (this.filaSeleccion === ControlesJuego.ACCIONES.length ||
                    !ControlesJuego.ACCIONES[this.filaSeleccion].xboxFijo) {
                    this.colSeleccion = 1;
                    this.refrescarEtiquetas();
                }
            },
            confirmar: () => {
                if (this.filaSeleccion === ControlesJuego.ACCIONES.length) {
                    if (this.colSeleccion === 0) this.btnRestablecer.onClick();
                    else this.btnVolver.onClick();
                } else {
                    const acc = ControlesJuego.ACCIONES[this.filaSeleccion];
                    if (this.colSeleccion === 1 && !acc.xboxFijo) {
                        this.iniciarRemapeo('xbox', acc.id);
                    } else {
                        this.iniciarRemapeo('tecla', acc.id);
                    }
                }
            },
            atras: () => {
                if (this.puedeCerrarConEsc) this.cerrarMenu();
            }
        });
    }

    ajustarColumnaValida() {
        if (this.filaSeleccion < ControlesJuego.ACCIONES.length) {
            if (ControlesJuego.ACCIONES[this.filaSeleccion].xboxFijo) {
                this.colSeleccion = 0;
            }
        }
    }

    update() {
        this.actualizarEstadoMando();

        if (!this.esperando) {
            if (this.navegadorMando) this.navegadorMando.actualizar();
            return;
        }

        if (this.esperando.tipo !== 'xbox') return;

        const padWrapper = ControlesJuego.obtenerGamepad(this);
        if (!padWrapper) return;

        const totalBotones = padWrapper.pad.buttons ? padWrapper.pad.buttons.length : 0;
        for (let i = 0; i < totalBotones; i++) {
            const estaPresionado = ControlesJuego.botonPresionado(padWrapper, i);
            const estabaPresionado = !!this.botonesXboxPrevios[i];
            if (estaPresionado && !estabaPresionado) {
                this.asignarXbox(this.esperando.id, i);
                return;
            }
            this.botonesXboxPrevios[i] = estaPresionado;
        }
    }

    actualizarEstadoMando() {
        const padWrapper = ControlesJuego.obtenerGamepad(this);
        if (padWrapper) {
            const idCorto = (padWrapper.pad.id || 'Mando Xbox').slice(0, 42);
            this.textoEstadoMando.setText(`Mando Xbox: CONECTADO (${idCorto})`).setStyle({ fill: '#00ffcc' });
        } else {
            this.textoEstadoMando.setText('Mando Xbox: No detectado (conecta tu mando y presiona cualquier botón)').setStyle({ fill: '#9aa0b4' });
        }
    }

    iniciarRemapeo(tipo, accionId) {
        this.esperando = { tipo, id: accionId };

        this.botonesXboxPrevios = [];
        const padWrapper = ControlesJuego.obtenerGamepad(this);
        if (padWrapper && padWrapper.pad.buttons) {
            for (let i = 0; i < padWrapper.pad.buttons.length; i++) {
                this.botonesXboxPrevios[i] = ControlesJuego.botonPresionado(padWrapper, i);
            }
        }

        this.refrescarEtiquetas();
    }

    asignarTecla(accionId, nuevoKeyCode) {
        const anterior = this.controles[accionId].tecla;
        ControlesJuego.ACCIONES.forEach((acc) => {
            if (acc.id !== accionId && this.controles[acc.id].tecla === nuevoKeyCode) {
                this.controles[acc.id].tecla = anterior;
            }
        });
        this.controles[accionId].tecla = nuevoKeyCode;
        ControlesJuego.guardar(this.controles);
        this.esperando = null;
        if (this.navegadorMando) this.navegadorMando.reiniciar(220);
        this.refrescarEtiquetas();
    }

    asignarXbox(accionId, nuevoBtn) {
        const anterior = this.controles[accionId].xbox;
        ControlesJuego.ACCIONES.forEach((acc) => {
            if (acc.id !== accionId && !acc.xboxFijo && this.controles[acc.id].xbox === nuevoBtn) {
                this.controles[acc.id].xbox = anterior;
            }
        });
        this.controles[accionId].xbox = nuevoBtn;
        ControlesJuego.guardar(this.controles);
        this.esperando = null;
        if (this.navegadorMando) this.navegadorMando.reiniciar(260);
        this.refrescarEtiquetas();
    }

    refrescarEtiquetas() {
        ControlesJuego.ACCIONES.forEach((acc, idx) => {
            const ui = this.filasUI[acc.id];
            const cfg = this.controles[acc.id];
            const selTecla = this.filaSeleccion === idx && this.colSeleccion === 0;
            const selXbox = this.filaSeleccion === idx && this.colSeleccion === 1;

            if (this.esperando && this.esperando.id === acc.id && this.esperando.tipo === 'tecla') {
                ui.btnTecla.setFillStyle(0x5c4b14).setStrokeStyle(2, 0xffd166);
                ui.txtTecla.setText('PRESIONA TECLA...').setStyle({ fill: '#ffd166' });
            } else {
                ui.btnTecla.setFillStyle(selTecla ? 0x1e3b3b : 0x292938)
                    .setStrokeStyle(selTecla ? 2 : 1.5, selTecla ? 0x00ffcc : 0x5c5e70);
                ui.txtTecla.setText(ControlesJuego.nombreTecla(cfg.tecla)).setStyle({ fill: '#ffffff' });
            }

            if (ui.btnXbox) {
                if (this.esperando && this.esperando.id === acc.id && this.esperando.tipo === 'xbox') {
                    ui.btnXbox.setFillStyle(0x5c4b14).setStrokeStyle(2, 0xffd166);
                    ui.txtXbox.setText('PRESIONA BOTÓN XBOX...').setStyle({ fill: '#ffd166' });
                } else {
                    ui.btnXbox.setFillStyle(selXbox ? 0x1e3b3b : 0x292938)
                        .setStrokeStyle(selXbox ? 2 : 1.5, selXbox ? 0x00ffcc : 0x5c5e70);
                    ui.txtXbox.setText(acc.xboxNota + ControlesJuego.nombreBotonXbox(cfg.xbox)).setStyle({ fill: '#ffffff' });
                }
            }
        });

        if (this.btnRestablecer && this.btnVolver) {
            const enFilaBotones = this.filaSeleccion === ControlesJuego.ACCIONES.length;
            const selRest = enFilaBotones && this.colSeleccion === 0;
            const selVolv = enFilaBotones && this.colSeleccion === 1;

            this.btnRestablecer.fondo.setStrokeStyle(selRest ? 3 : 2, selRest ? 0xffffff : 0xf2c24e);
            this.btnRestablecer.fondo.setScale(selRest ? 1.05 : 1);
            this.btnRestablecer.txt.setScale(selRest ? 1.05 : 1);

            this.btnVolver.fondo.setStrokeStyle(selVolv ? 3 : 2, selVolv ? 0xffffff : 0x00ffcc);
            this.btnVolver.fondo.setScale(selVolv ? 1.05 : 1);
            this.btnVolver.txt.setScale(selVolv ? 1.05 : 1);
        }
    }

    crearBotonAccion(x, y, texto, colorFondo, colorBorde, onClick, filaIdx, colIdx) {
        const fondo = this.add.rectangle(x, y, 220, 42, colorFondo)
            .setStrokeStyle(2, colorBorde)
            .setInteractive({ useHandCursor: true });

        const txt = this.add.text(x, y, texto, {
            fontSize: '18px',
            fill: '#ffffff',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        fondo.on('pointerover', () => {
            if (!this.esperando) {
                this.filaSeleccion = filaIdx;
                this.colSeleccion = colIdx;
                this.refrescarEtiquetas();
            }
        });
        fondo.on('pointerdown', onClick);

        return { fondo, txt, onClick };
    }

    cerrarMenu() {
        this.input.keyboard.resetKeys();
        this.scene.stop('MenuControles');
        if (this.origen === 'MenuPausa') {
            this.scene.wake('MenuPausa');
        } else {
            this.scene.resume(this.origen);
        }
    }
}
