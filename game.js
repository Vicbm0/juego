const configJuego = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: 1000,
    height: 600,
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    input: {
        gamepad: true
    },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 500 },
            debug: false
        }
    },
    pixelArt: true,
    roundPixels: true,

    scene: [MenuPrincipal, SelectorNiveles, Nivel1, Nivel2, PantallaTransicion, MenuPausa, MenuControles, MenuPowerUps]
};

const miInstanciaJuego = new Phaser.Game(configJuego);
