class MenuPrincipal extends Phaser.Scene {
    constructor() {
        super('MenuPrincipal');
    }

    preload() {
        this.load.image('portada', 'assets/portada.png');
    }

    create() {
        let fondo = this.add.image(500, 300, 'portada');
        fondo.setDisplaySize(1000, 600);

        this.indiceSeleccion = 0;

        this.botones = [
            this.crearBoton(225, 550, 'ENTRAR AL JUEGO', () => {
                this.scene.start('SelectorNiveles');
            }),
            this.crearBoton(515, 550, 'CONTROLES', () => {
                this.scene.pause();
                this.scene.launch('MenuControles', { origen: 'MenuPrincipal' });
            }),
            this.crearBoton(775, 550, 'POWER-UPS', () => {
                this.scene.pause();
                this.scene.launch('MenuPowerUps', { origen: 'MenuPrincipal' });
            })
        ];

        this.actualizarSeleccionVisual();

        this.events.off('resume', this.alReanudar, this);
        this.events.on('resume', this.alReanudar, this);

        this.navegadorMando = ControlesJuego.crearNavegadorMenu(this, {
            izquierda: () => {
                this.indiceSeleccion = (this.indiceSeleccion - 1 + this.botones.length) % this.botones.length;
                this.actualizarSeleccionVisual();
            },
            derecha: () => {
                this.indiceSeleccion = (this.indiceSeleccion + 1) % this.botones.length;
                this.actualizarSeleccionVisual();
            },
            confirmar: () => {
                this.botones[this.indiceSeleccion].accion();
            },
            start: () => {
                this.botones[0].accion();
            }
        });
    }

    alReanudar() {
        if (this.navegadorMando) {
            this.navegadorMando.reiniciar(240);
        }
    }

    update() {
        if (this.navegadorMando) {
            this.navegadorMando.actualizar();
        }
    }

    crearBoton(x, y, texto, accion) {
        const idx = this.botones ? this.botones.length : 0;
        const btn = this.add.text(x, y, texto, {
            fontSize: '24px',
            fill: '#ffffff',
            backgroundColor: '#000000',
            padding: { x: 18, y: 10 },
            fontFamily: 'Arial',
            fontStyle: 'bold'
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

        btn.on('pointerover', () => {
            this.indiceSeleccion = idx;
            this.actualizarSeleccionVisual();
        });
        btn.on('pointerdown', accion);

        return { btn, accion };
    }

    actualizarSeleccionVisual() {
        this.botones.forEach((item, idx) => {
            if (idx === this.indiceSeleccion) {
                item.btn.setStyle({ fill: '#00ffcc', backgroundColor: '#102424' });
                item.btn.setScale(1.07);
            } else {
                item.btn.setStyle({ fill: '#ffffff', backgroundColor: '#000000' });
                item.btn.setScale(1);
            }
        });
    }
}
