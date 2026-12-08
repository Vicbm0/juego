class MenuPowerUps extends Phaser.Scene {
    constructor() {
        super('MenuPowerUps');
    }

    init(data) {
        this.origen = data?.origen || 'MenuPrincipal';
    }

    create() {
        PowerUpsJuego.registrarTexturas(this);

        this.puedeCerrar = false;
        this.time.delayedCall(150, () => {
            this.puedeCerrar = true;
        });

        this.add.rectangle(500, 300, 1000, 600, 0x000000, 0.84).setInteractive();

        const panel = this.add.rectangle(500, 300, 880, 535, 0x161824, 0.97);
        panel.setStrokeStyle(4, 0x00ffcc);

        this.add.text(500, 58, 'POWER-UPS DEL SLIME', {
            fontSize: '28px',
            fill: '#00ffcc',
            fontFamily: 'Arial Black',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        this.add.text(500, 90, 'Aparecen aleatoriamente por el mapa y al derrotar enemigos', {
            fontSize: '14px',
            fill: '#cfd4e6',
            fontFamily: 'Arial'
        }).setOrigin(0.5);

        const inicioY = 144;
        const pasoY = 58;

        PowerUpsJuego.LISTA.forEach((pu, idx) => {
            const y = inicioY + idx * pasoY;
            const bgColor = idx % 2 === 0 ? 0x1d2030 : 0x181a28;
            this.add.rectangle(500, y, 810, 50, bgColor, 0.95)
                .setStrokeStyle(1, 0x2f334a);

            // Marco e icono pixel art
            this.add.rectangle(132, y, 38, 38, 0x10121c)
                .setStrokeStyle(2, pu.colorNum);
            this.add.image(132, y, pu.textura).setDisplaySize(28, 28);

            const etiquetaTipo = pu.duracionSeg > 0 ? `${pu.duracionSeg}s` : 'INSTANTÁNEO';
            this.add.text(168, y - 10, `${pu.nombre}  [${etiquetaTipo}]`, {
                fontSize: '16px',
                fill: pu.colorHex,
                fontFamily: 'Arial',
                fontStyle: 'bold'
            }).setOrigin(0, 0.5);

            this.add.text(168, y + 11, pu.descripcion, {
                fontSize: '13px',
                fill: '#e2e6f3',
                fontFamily: 'Arial'
            }).setOrigin(0, 0.5);
        });

        const btnVolverBg = this.add.rectangle(500, 522, 240, 44, 0x136954)
            .setStrokeStyle(2, 0x00ffcc)
            .setInteractive({ useHandCursor: true });

        const btnVolverTxt = this.add.text(500, 522, 'VOLVER', {
            fontSize: '19px',
            fill: '#ffffff',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        btnVolverBg.on('pointerover', () => {
            btnVolverBg.setScale(1.05);
            btnVolverTxt.setScale(1.05);
        });
        btnVolverBg.on('pointerout', () => {
            btnVolverBg.setScale(1);
            btnVolverTxt.setScale(1);
        });
        btnVolverBg.on('pointerdown', () => this.cerrarMenu());

        this.input.keyboard.on('keydown-ESC', () => {
            if (this.puedeCerrar) this.cerrarMenu();
        });

        this.navegadorMando = ControlesJuego.crearNavegadorMenu(this, {
            confirmar: () => { if (this.puedeCerrar) this.cerrarMenu(); },
            atras: () => { if (this.puedeCerrar) this.cerrarMenu(); },
            start: () => { if (this.puedeCerrar) this.cerrarMenu(); }
        });
    }

    update() {
        if (this.navegadorMando) {
            this.navegadorMando.actualizar();
        }
    }

    cerrarMenu() {
        this.input.keyboard.resetKeys();
        this.scene.stop('MenuPowerUps');
        if (this.origen === 'MenuPausa') {
            this.scene.wake('MenuPausa');
        } else {
            this.scene.resume(this.origen);
        }
    }
}
