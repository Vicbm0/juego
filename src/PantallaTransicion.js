class PantallaTransicion extends Phaser.Scene {
    constructor() {
        super('PantallaTransicion');
    }

    // El objeto "data" trae el nombre del siguiente nivel
    init(data) {
        this.nextLevel = data.nextLevel;
    }

    preload() {
        // Carga la imagen que quieres mostrar (ej: una de historia o carga)
        this.load.image('img_transicion', 'assets/transicion.png');
    }

    create() {
        // Fondo negro
        this.add.rectangle(500, 300, 1000, 600, 0x000000);

        // Mostrar la imagen en el centro
        let imagen = this.add.image(500, 300, 'img_transicion');
        imagen.setOrigin(0.5);

        // Texto informativo
        this.add.text(500, 500, 'Gracias por jugar', { 
            fontSize: '50px', 
            fill: '#ffffff' 
        }).setOrigin(0.5);

        this.time.delayedCall(3000, () => {
            this.scene.start(this.nextLevel);
        });
    }
}