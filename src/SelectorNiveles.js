class SelectorNiveles extends Phaser.Scene {
    constructor() {
        super('SelectorNiveles');
    }

    create() {
        this.add.rectangle(500, 300, 1000, 600, 0x1a1a1a);

        this.add.text(500, 100, 'SELECCIONA TU DESTINO', {
            fontSize: '40px',
            fill: '#00ffcc',
            fontFamily: 'Arial Black'
        }).setOrigin(0.5);

        this.indiceSeleccion = 0;

        this.opciones = [
            this.crearBotonNivel(350, 300, 'NIVEL 1', 'Nivel1', 0),
            this.crearBotonNivel(650, 300, 'NIVEL 2', 'Nivel2', 1)
        ];

        const btnVolver = this.add.text(500, 500, '< VOLVER', {
            fontSize: '22px',
            fill: '#ffffff',
            fontFamily: 'Arial',
            fontStyle: 'bold',
            padding: { x: 14, y: 8 }
        })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .on('pointerover', () => {
                this.indiceSeleccion = 2;
                this.actualizarSeleccion();
            })
            .on('pointerdown', () => this.scene.start('MenuPrincipal'));

        this.opciones.push({
            fondoBtn: null,
            txtBtn: btnVolver,
            accion: () => this.scene.start('MenuPrincipal')
        });

        this.actualizarSeleccion();

        this.input.keyboard.on('keydown-ESC', () => {
            this.scene.start('MenuPrincipal');
        });

        this.navegadorMando = ControlesJuego.crearNavegadorMenu(this, {
            izquierda: () => {
                this.indiceSeleccion = this.indiceSeleccion === 1 ? 0 : (this.indiceSeleccion === 0 ? 1 : 0);
                this.actualizarSeleccion();
            },
            derecha: () => {
                this.indiceSeleccion = this.indiceSeleccion === 0 ? 1 : (this.indiceSeleccion === 1 ? 0 : 1);
                this.actualizarSeleccion();
            },
            arriba: () => {
                if (this.indiceSeleccion === 2) {
                    this.indiceSeleccion = 0;
                    this.actualizarSeleccion();
                }
            },
            abajo: () => {
                this.indiceSeleccion = 2;
                this.actualizarSeleccion();
            },
            confirmar: () => {
                this.opciones[this.indiceSeleccion].accion();
            },
            atras: () => {
                this.scene.start('MenuPrincipal');
            }
        });
    }

    update() {
        if (this.navegadorMando) {
            this.navegadorMando.actualizar();
        }
    }

    crearBotonNivel(x, y, texto, escenaKey, idx) {
        let contenedor = this.add.container(x, y);

        let fondoBtn = this.add.rectangle(0, 0, 200, 100, 0x333333)
            .setStrokeStyle(3, 0x5c5e70)
            .setInteractive({ useHandCursor: true });
        let txtBtn = this.add.text(0, 0, texto, {
            fontSize: '25px',
            fill: '#ffffff',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        contenedor.add([fondoBtn, txtBtn]);

        const accion = () => this.scene.start(escenaKey);
        fondoBtn.on('pointerdown', accion);
        fondoBtn.on('pointerover', () => {
            this.indiceSeleccion = idx;
            this.actualizarSeleccion();
        });

        return { fondoBtn, txtBtn, accion };
    }

    actualizarSeleccion() {
        this.opciones.forEach((op, idx) => {
            const activo = idx === this.indiceSeleccion;
            if (op.fondoBtn) {
                op.fondoBtn.setFillStyle(activo ? 0x136954 : 0x333333);
                op.fondoBtn.setStrokeStyle(3, activo ? 0x00ffcc : 0x5c5e70);
                op.fondoBtn.setScale(activo ? 1.05 : 1);
                op.txtBtn.setScale(activo ? 1.05 : 1);
            } else {
                op.txtBtn.setStyle({ fill: activo ? '#00ffcc' : '#ffffff' });
                op.txtBtn.setScale(activo ? 1.08 : 1);
            }
        });
    }
}
