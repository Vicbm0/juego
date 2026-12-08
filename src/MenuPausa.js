class MenuPausa extends Phaser.Scene {
    constructor() {
        super('MenuPausa');
    }

    init(data) {
        this.nivelKey = data.nivelKey;
    }

    create() {
        this.puedeCerrarConEsc = false;
        this.time.delayedCall(150, () => {
            this.puedeCerrarConEsc = true;
        });

        this.add.rectangle(500, 300, 1000, 600, 0x000000, 0.72).setInteractive();

        const panel = this.add.rectangle(500, 300, 500, 520, 0x161824, 0.96);
        panel.setStrokeStyle(4, 0x00ffcc);

        this.add.text(500, 82, 'PAUSA', {
            fontSize: '34px',
            fill: '#00ffcc',
            fontFamily: 'Arial Black',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        // ====================================
        // CONTROL DE VOLUMEN DE LA MÚSICA
        // ====================================
        let volumenActual = this.obtenerVolumenGuardado();

        this.textoVolumen = this.add.text(500, 134, `VOLUMEN MÚSICA: ${Math.round(volumenActual * 100)}%`, {
            fontSize: '19px',
            fill: '#ffffff',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        const barraX = 500;
        const barraY = 172;
        const barraAncho = 260;
        const barraAlto = 16;
        const barraInicioX = barraX - barraAncho / 2;

        const barraFondo = this.add.rectangle(barraX, barraY, barraAncho, barraAlto, 0x292938)
            .setStrokeStyle(2, 0x5c5e70)
            .setInteractive({ useHandCursor: true });

        this.barraRelleno = this.add.rectangle(barraInicioX, barraY, barraAncho * volumenActual, barraAlto - 4, 0x00ffcc)
            .setOrigin(0, 0.5);

        this.perilla = this.add.circle(barraInicioX + barraAncho * volumenActual, barraY, 12, 0xffffff)
            .setStrokeStyle(3, 0x00ffcc)
            .setInteractive({ useHandCursor: true, draggable: true });

        const actualizarDesdePointerX = (pointerX) => {
            const proporcion = Phaser.Math.Clamp((pointerX - barraInicioX) / barraAncho, 0, 1);
            this.establecerVolumen(proporcion, barraInicioX, barraAncho);
        };

        barraFondo.on('pointerdown', (pointer) => {
            this.indiceSeleccion = 0;
            this.actualizarSeleccionVisual();
            actualizarDesdePointerX(pointer.x);
            this.arrastrandoVolumen = true;
        });

        this.perilla.on('pointerdown', () => {
            this.indiceSeleccion = 0;
            this.actualizarSeleccionVisual();
            this.arrastrandoVolumen = true;
        });

        this.input.on('pointermove', (pointer) => {
            if (this.arrastrandoVolumen && pointer.isDown) {
                actualizarDesdePointerX(pointer.x);
            }
        });

        this.input.on('pointerup', () => {
            this.arrastrandoVolumen = false;
        });

        this.crearBotonChico(335, barraY, '-', () => {
            const nuevo = Phaser.Math.Clamp(this.obtenerVolumenGuardado() - 0.1, 0, 1);
            this.establecerVolumen(nuevo, barraInicioX, barraAncho);
        });

        this.crearBotonChico(665, barraY, '+', () => {
            const nuevo = Phaser.Math.Clamp(this.obtenerVolumenGuardado() + 0.1, 0, 1);
            this.establecerVolumen(nuevo, barraInicioX, barraAncho);
        });

        // ====================================
        // BOTONES DE ACCIÓN (NAVEGABLES CON MANDO)
        // ====================================
        this.indiceSeleccion = 1; // Por defecto sobre CONTINUAR
        this.itemsMenu = [
            {
                tipo: 'volumen',
                barraFondo,
                izquierda: () => {
                    const nuevo = Phaser.Math.Clamp(this.obtenerVolumenGuardado() - 0.1, 0, 1);
                    this.establecerVolumen(nuevo, barraInicioX, barraAncho);
                },
                derecha: () => {
                    const nuevo = Phaser.Math.Clamp(this.obtenerVolumenGuardado() + 0.1, 0, 1);
                    this.establecerVolumen(nuevo, barraInicioX, barraAncho);
                },
                accion: () => {}
            }
        ];

        this.agregarBotonMenu(230, 'CONTINUAR', 0x136954, 0x00ffcc, () => {
            this.cerrarPausa();
        });

        this.agregarBotonMenu(286, 'CONTROLES (TECLADO / XBOX)', 0x1e354d, 0x00ffcc, () => {
            this.scene.sleep('MenuPausa');
            this.scene.launch('MenuControles', { origen: 'MenuPausa' });
        });

        this.agregarBotonMenu(342, 'VER POWER-UPS', 0x2c2447, 0xb8ff3b, () => {
            this.scene.sleep('MenuPausa');
            this.scene.launch('MenuPowerUps', { origen: 'MenuPausa' });
        });

        const textoFS = () => this.scale.isFullscreen ? 'SALIR PANTALLA COMPLETA' : 'PANTALLA COMPLETA';
        this.btnPantallaCompleta = this.agregarBotonMenu(398, textoFS(), 0x292938, 0x5c5e70, () => {
            if (this.scale.isFullscreen) {
                this.scale.stopFullscreen();
            } else {
                this.scale.startFullscreen();
            }
        });

        this.agregarBotonMenu(454, 'SALIR AL MENÚ', 0x6b1824, 0xff4455, () => {
            this.salirAlMenu();
        });

        this.actualizarSeleccionVisual();

        this.scale.on('enterfullscreen', this.actualizarTextoFS, this);
        this.scale.on('leavefullscreen', this.actualizarTextoFS, this);
        this.events.once('shutdown', () => {
            this.scale.off('enterfullscreen', this.actualizarTextoFS, this);
            this.scale.off('leavefullscreen', this.actualizarTextoFS, this);
        });

        this.events.off('wake', this.alDespertar, this);
        this.events.on('wake', this.alDespertar, this);

        this.add.text(500, 518, 'ESC / Start: volver  |  Mando: Stick/D-Pad + A', {
            fontSize: '13px',
            fill: '#9aa0b4',
            fontFamily: 'Arial'
        }).setOrigin(0.5);

        this.input.keyboard.on('keydown', (event) => {
            const controles = ControlesJuego.obtener();
            const pausaKey = controles.pausa?.tecla ?? 27;
            if ((event.keyCode === 27 || event.keyCode === pausaKey) && this.puedeCerrarConEsc) {
                this.cerrarPausa();
            }
        });

        this.navegadorMando = ControlesJuego.crearNavegadorMenu(this, {
            arriba: () => {
                this.indiceSeleccion = (this.indiceSeleccion - 1 + this.itemsMenu.length) % this.itemsMenu.length;
                this.actualizarSeleccionVisual();
            },
            abajo: () => {
                this.indiceSeleccion = (this.indiceSeleccion + 1) % this.itemsMenu.length;
                this.actualizarSeleccionVisual();
            },
            izquierda: () => {
                const item = this.itemsMenu[this.indiceSeleccion];
                if (item.izquierda) item.izquierda();
            },
            derecha: () => {
                const item = this.itemsMenu[this.indiceSeleccion];
                if (item.derecha) item.derecha();
            },
            confirmar: () => {
                const item = this.itemsMenu[this.indiceSeleccion];
                if (item.accion) item.accion();
            },
            atras: () => {
                if (this.puedeCerrarConEsc) this.cerrarPausa();
            },
            start: () => {
                if (this.puedeCerrarConEsc) this.cerrarPausa();
            }
        });
    }

    alDespertar() {
        this.puedeCerrarConEsc = false;
        this.input.keyboard.resetKeys();
        if (this.navegadorMando) {
            this.navegadorMando.reiniciar(240);
        }
        this.time.delayedCall(150, () => {
            this.puedeCerrarConEsc = true;
        });
    }

    update() {
        if (this.navegadorMando) {
            this.navegadorMando.actualizar();
        }
    }

    actualizarTextoFS() {
        if (this.btnPantallaCompleta && this.btnPantallaCompleta.txt) {
            this.btnPantallaCompleta.txt.setText(
                this.scale.isFullscreen ? 'SALIR PANTALLA COMPLETA' : 'PANTALLA COMPLETA'
            );
        }
    }

    obtenerVolumenGuardado() {
        let vol = this.registry.get('volumenMusica');
        if (typeof vol !== 'number' || Number.isNaN(vol)) {
            vol = 0.5;
        }
        return Phaser.Math.Clamp(vol, 0, 1);
    }

    establecerVolumen(nuevoVolumen, barraInicioX, barraAncho) {
        const vol = Math.round(Phaser.Math.Clamp(nuevoVolumen, 0, 1) * 100) / 100;
        this.registry.set('volumenMusica', vol);

        try {
            localStorage.setItem('volumenMusica', String(vol));
        } catch (e) {
            // Ignorar si el almacenamiento local no está disponible
        }

        this.sound.sounds.forEach((sonido) => {
            if (sonido && typeof sonido.setVolume === 'function') {
                sonido.setVolume(vol);
            } else if (sonido) {
                sonido.volume = vol;
            }
        });

        this.textoVolumen.setText(`VOLUMEN MÚSICA: ${Math.round(vol * 100)}%`);
        this.barraRelleno.width = barraAncho * vol;
        this.perilla.x = barraInicioX + barraAncho * vol;
    }

    crearBotonChico(x, y, texto, onClick) {
        const fondo = this.add.rectangle(x, y, 36, 32, 0x292938)
            .setStrokeStyle(2, 0x00ffcc)
            .setInteractive({ useHandCursor: true });

        this.add.text(x, y, texto, {
            fontSize: '22px',
            fill: '#ffffff',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        fondo.on('pointerover', () => fondo.setFillStyle(0x136954));
        fondo.on('pointerout', () => fondo.setFillStyle(0x292938));
        fondo.on('pointerdown', onClick);
    }

    agregarBotonMenu(y, texto, colorFondo, colorBorde, onClick) {
        const idx = this.itemsMenu.length;
        const fondo = this.add.rectangle(500, y, 360, 42, colorFondo)
            .setStrokeStyle(2, colorBorde)
            .setInteractive({ useHandCursor: true });

        const txt = this.add.text(500, y, texto, {
            fontSize: '16px',
            fill: '#ffffff',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        fondo.on('pointerover', () => {
            this.indiceSeleccion = idx;
            this.actualizarSeleccionVisual();
        });
        fondo.on('pointerdown', onClick);

        const obj = { tipo: 'boton', fondo, txt, colorBorde, accion: onClick };
        this.itemsMenu.push(obj);
        return obj;
    }

    actualizarSeleccionVisual() {
        this.itemsMenu.forEach((item, idx) => {
            const activo = idx === this.indiceSeleccion;
            if (item.tipo === 'volumen') {
                item.barraFondo.setStrokeStyle(activo ? 3 : 2, activo ? 0xffd166 : 0x5c5e70);
                this.textoVolumen.setStyle({ fill: activo ? '#ffd166' : '#ffffff' });
            } else if (item.fondo) {
                item.fondo.setStrokeStyle(activo ? 3 : 2, activo ? 0xffffff : item.colorBorde);
                item.fondo.setScale(activo ? 1.04 : 1);
                item.txt.setScale(activo ? 1.04 : 1);
            }
        });
    }

    cerrarPausa() {
        this.input.keyboard.resetKeys();
        this.scene.stop('MenuPausa');
        if (this.nivelKey) {
            this.scene.resume(this.nivelKey);
        }
    }

    salirAlMenu() {
        this.sound.stopAll();
        this.input.keyboard.resetKeys();
        if (this.nivelKey) {
            this.scene.stop(this.nivelKey);
        }
        this.scene.stop('MenuPausa');
        this.scene.start('MenuPrincipal');
    }
}
