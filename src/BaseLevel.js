class BaseLevel extends Phaser.Scene {
    constructor(key, mapKey, nextLevelKey) {
        super(key);
        this.mapKey = mapKey;
        this.nextLevelKey = nextLevelKey;

        // Estado del jugador
        this.vida = 3;
        this.dano = false;
        this.ultimoDisparo = 0;
        this.municion = 0;
        this.monedasContador = 0;
        this.puntuacion = 0; // NUEVO: Registro de puntos

        // Mecánicas de movimiento
        this.puedeDobleSalto = false;
        this.saltando = false;
        this.haciendoDash = false;
        this.ultimoDash = 0;
        this.dashTrailTimer = null;

        // Configuración de armas
        this.armaActual = 'espada'; 
        this.ultimaEspada = 0;
        this.inmunePorEspada = false;

        // Puntos de control
        this.spawnX = 200;
        this.spawnY = 300;
    }

    preload() {
        // Carga de assets
        this.load.image('fondo_espacio', 'assets/hola.png');
        this.load.image('player', 'assets/player.png');
        this.load.image('platform', 'assets/platform.png');
        this.load.image('gel', 'assets/gel.png');
        this.load.image('pium', 'assets/pium.png');
        this.load.image('coin', 'assets/coint.png'); 
        this.load.image('dash', 'assets/dash.png');
        this.load.image('lanza', 'assets/lanza.png'); 
        this.load.image('macuahuitl', 'assets/macuahuitl.png'); 
        this.load.image('espada', 'assets/espada.png'); 
        this.load.image('plataformaM', 'assets/plataformaM.png'); 
        this.load.image('pinchos', 'assets/pinchos.png');
        this.load.image('jefe', 'assets/jefe.png')
        this.load.image('roca', 'assets/roca.png')
        
        // Animaciones y spritesheets
        this.load.spritesheet('enemigos_sheet', 'assets/enemigo.png', { frameWidth: 64, frameHeight: 64 });
        this.load.spritesheet('enemigosM_sheet', 'assets/enemigoM.png', { frameWidth: 64, frameHeight: 64 }); 
        
        // Interfaz hud
        this.load.image('vida', 'assets/vida.png');
        this.load.image('vida-1', 'assets/vida-1.png');
        this.load.image('vida-2', 'assets/vida-2.png');
        this.load.image('vida-3', 'assets/vida-3.png');

        // Mapas y puertas
        this.load.tilemapTiledJSON(this.mapKey, `assets/${this.mapKey}.json`);
        this.load.image('puerta', 'assets/puerta.png');
        // Musica
        this.load.audio('musica_fondo', 'assets/musica.mp3');
    }

    create() {
        // Reinicio de variables de nivel
        this.vida = 3; 
        this.municion = 0;
        this.monedasContador = 0;
        this.puntuacion = 0;
        this.dano = false;
        this.armaActual = 'espada'; 
        this.cambiandoNivel = false;
        this.inmunePorEspada = false;

        // Estado de Power-Ups
        PowerUpsJuego.registrarTexturas(this);
        this.escudoHasta = 0;
        this.furiaHasta = 0;
        this.velocidadHasta = 0;
        this.tripleHasta = 0;
        this.escudoActivo = false;
        this.furiaActiva = false;
        this.velocidadActiva = false;
        this.tripleActivo = false;

        // Construcción del entorno
        this.fondo = this.add.tileSprite(500, 334, 1000, 668, 'fondo_espacio').setScrollFactor(0);

        const map = this.make.tilemap({ key: this.mapKey });
        const sueloTiles = map.addTilesetImage('aaa', 'platform');
        
        // Solución texturas: Vinculamos el tileset específico de los pinchos para que renderice correctamente
        const pinchosTiles = map.addTilesetImage('pinchos', 'pinchos');

        // Capas del escenario tilemap
        this.suelo = map.createLayer('suelo', sueloTiles, 0, 0);
        this.suelo.setCollisionByExclusion([-1]);

        this.capaPlataformas = map.createLayer('plataforma', sueloTiles, 0, 0);
        if (this.capaPlataformas) {
            this.capaPlataformas.setCollisionByExclusion([-1]);
        }

        // Renderizado de la capa de pinchos con su propia textura asignada
        if (map.getLayer('pinchos')) {
            this.capaPinchos = map.createLayer('pinchos', pinchosTiles, 0, 0);
            if (this.capaPinchos) {
                this.capaPinchos.setCollisionByExclusion([-1]);
            }
        }

        // Instanciación de entidades físicas
        this.player = this.physics.add.sprite(this.spawnX, this.spawnY, 'player');
        this.player.setCollideWorldBounds(true);
        this.player.setDepth(1); 

        // Grupos de colisión
        this.enemigos = this.physics.add.group({ immovable: false, allowGravity: true });
        this.enemigosM = this.physics.add.group({ immovable: false, allowGravity: true }); 
        this.enemigosFijos = this.physics.add.group({ immovable: true, allowGravity: true }); 
        this.armasEnemigas = this.physics.add.group({ allowGravity: false }); 
        this.balas = this.physics.add.group({ allowGravity: false });
        this.espadaJugador = this.physics.add.group({ allowGravity: false }); 
        this.lanzasEnemigas = this.physics.add.group({ allowGravity: false }); 
        this.items = this.physics.add.group({ allowGravity: false }); 
        this.powerUpsGrupo = this.physics.add.group({ allowGravity: false });
        this.grupoPuerta = this.physics.add.group({ allowGravity: false });
        this.plataformasMoviles = this.physics.add.group({ allowGravity: false, immovable: true });

        // Aura visual del escudo alrededor del jugador
        this.auraEscudo = this.add.circle(this.player.x, this.player.y, 24, 0x00ffcc, 0.22)
            .setStrokeStyle(2, 0x00ffcc)
            .setDepth(3)
            .setVisible(false);

        // Carga de elementos dinámicos
        this.inicializarObjetosMapa(map);

        // Inicialización del hud
        this.barraVida = this.add.image(80, 40, 'vida').setScrollFactor(0);
        this.actualizarTexturaVida();

        this.iconoGel = this.add.image(40, 80, 'gel').setDisplaySize(16, 16).setScrollFactor(0);
        this.textoMunicion = this.add.text(65, 72, 'x ' + this.municion, { fontSize: '18px', fill: '#ffffff' }).setScrollFactor(0);

        this.iconoMoneda = this.add.image(40, 110, 'coin').setDisplaySize(16, 16).setScrollFactor(0);
        this.textoMonedas = this.add.text(65, 102, 'x ' + this.monedasContador, { fontSize: '18px', fill: '#ffff00', fontWeight: 'bold' }).setScrollFactor(0);
        
        this.imagenArmaHUD = this.add.image(40, 140, 'espada').setScrollFactor(0);

        // NUEVO: Texto de Puntuación arriba en el centro (Basado en un ancho estándar de juego de 1000px)
        this.textoPuntuacion = this.add.text(500, 25, 'PUNTUACION: 0', { 
            fontSize: '24px', 
            fill: '#ffffff', 
            fontWeight: 'bold',
            align: 'center'
        }).setOrigin(0.5, 0).setScrollFactor(0);

        this.textoPowerUpsHUD = this.add.text(980, 20, '', {
            fontSize: '15px',
            fill: '#00ffcc',
            fontFamily: 'Arial',
            fontStyle: 'bold',
            align: 'right',
            lineSpacing: 4
        }).setOrigin(1, 0).setScrollFactor(0).setDepth(10);

        // Sistema de colisiones
        this.configurarColisiones();
        this.physics.add.overlap(this.player, this.powerUpsGrupo, this.recolectarPowerUp, null, this);

        // Aparición aleatoria periódica (escasa) de power-ups
        this.temporizadorPowerUps = this.time.addEvent({
            delay: 22000,
            callback: this.generarPowerUpAleatorioMapa,
            callbackScope: this,
            loop: true
        });

        // Configuración de cámara
        this.physics.world.setBounds(0, 0, 3840, 608);
        this.cameras.main.startFollow(this.player);
        this.cameras.main.setBounds(0, 0, 3840, 608);

        // Sistema de input (teclado configurable + mando Xbox)
        this.xboxPrev = {};
        this.padActual = null;
        this.configurarControles();

        // Actualizar controles y limpiar estado de teclas al reanudar desde pausa
        this.events.off('resume', this.alReanudarNivel, this);
        this.events.on('resume', this.alReanudarNivel, this);

        // Iniciar música respetando el volumen configurado
        if (this.sound.locked) {
            this.sound.once('unlocked', () => {
                this.arrancarMusica();
            });
        } else {
            this.arrancarMusica();
        }
    }

    alReanudarNivel() {
        this.configurarControles();
        this.input.keyboard.resetKeys();
        this.xboxPrev = {};
        const pausaXbox = this.controlesCfg?.pausa?.xbox;
        if (pausaXbox !== null && pausaXbox !== undefined) {
            this.xboxPrev[pausaXbox] = true;
        }
    }

    configurarControles() {
        this.controlesCfg = ControlesJuego.obtener();
        this.input.keyboard.removeAllKeys(true);
        this.teclasAccion = {};

        ControlesJuego.ACCIONES.forEach((acc) => {
            const keyCode = this.controlesCfg[acc.id]?.tecla;
            if (typeof keyCode === 'number') {
                this.teclasAccion[acc.id] = this.input.keyboard.addKey(keyCode);
            }
        });

        // ESC siempre disponible como respaldo si el jugador asignó otra tecla a pausa
        if (!this.teclasAccion.pausa || this.teclasAccion.pausa.keyCode !== 27) {
            this.teclaEscRespaldo = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
        } else {
            this.teclaEscRespaldo = null;
        }
    }

    xboxPresionado(accionId) {
        const btn = this.controlesCfg?.[accionId]?.xbox;
        return ControlesJuego.botonPresionado(this.padActual, btn);
    }

    xboxRecienPresionado(accionId) {
        const btn = this.controlesCfg?.[accionId]?.xbox;
        if (btn === null || btn === undefined) return false;
        const ahora = ControlesJuego.botonPresionado(this.padActual, btn);
        return ahora && !this.xboxPrev[btn];
    }

    actualizarEstadoXboxPrevio() {
        const next = {};
        if (this.padActual && this.padActual.pad && this.padActual.pad.buttons) {
            const len = this.padActual.pad.buttons.length;
            for (let i = 0; i < len; i++) {
                next[i] = ControlesJuego.botonPresionado(this.padActual, i);
            }
        }
        this.xboxPrev = next;
    }

    estaMoviendoDerecha() {
        const tecla = this.teclasAccion?.derecha?.isDown;
        const ejeX = ControlesJuego.leerEje(this.padActual, 0);
        return Boolean(tecla || ejeX > 0.35 || this.xboxPresionado('derecha'));
    }

    estaMoviendoIzquierda() {
        const tecla = this.teclasAccion?.izquierda?.isDown;
        const ejeX = ControlesJuego.leerEje(this.padActual, 0);
        return Boolean(tecla || ejeX < -0.35 || this.xboxPresionado('izquierda'));
    }

    update() {
        this.padActual = ControlesJuego.obtenerGamepad(this);

        const pausaTecla = (this.teclasAccion?.pausa && Phaser.Input.Keyboard.JustDown(this.teclasAccion.pausa)) ||
            (this.teclaEscRespaldo && Phaser.Input.Keyboard.JustDown(this.teclaEscRespaldo));
        const pausaXbox = this.xboxRecienPresionado('pausa');

        if (pausaTecla || pausaXbox) {
            this.actualizarEstadoXboxPrevio();
            this.abrirMenuPausa();
            return;
        }

        this.fondo.tilePositionX = this.cameras.main.scrollX * 0.2;
        const tiempoActual = this.time.now;
        this.actualizarEstadoPowerUps(tiempoActual);

        // Validación del estado de salto
        if (this.player.body && (this.player.body.blocked.down || this.player.body.touching.down)) {
            this.puedeDobleSalto = true;
            this.saltando = false;
        }

        // Gestión de inputs por frame (teclado + mando Xbox)
        if ((this.teclasAccion?.cambiarArma && Phaser.Input.Keyboard.JustDown(this.teclasAccion.cambiarArma)) ||
            this.xboxRecienPresionado('cambiarArma')) {
            this.cambiarArma();
        }

        const dashCooldown = this.velocidadActiva ? 450 : 1000;
        const dashTecla = this.teclasAccion?.dash && Phaser.Input.Keyboard.JustDown(this.teclasAccion.dash);
        const dashXbox = this.xboxRecienPresionado('dash');
        if ((dashTecla || dashXbox) && !this.haciendoDash && tiempoActual > this.ultimoDash + dashCooldown) {
            this.ejecutarDash(tiempoActual);
        }

        this.controlarMovimientoJugador();
        this.procesarAtaquesJugador(tiempoActual);
        this.actualizarEnemigos();
        this.comprobarLimitesYMuerte();
        this.actualizarEstadoXboxPrevio();
    }

    inicializarObjetosMapa(map) {
        // Constante para el bit del volteo horizontal en Tiled
        const FLIPPED_HORIZONTALLY_FLAG = 0x80000000;

        // Procesamiento de entidades desde Tiled
        const spawnEnemigos = (obj) => {
            let gidoriginal = obj.gid;
            let mirandoIzquierda = false;

            // Detección del gid mayor para saber si el objeto está volteado
            if (gidoriginal >= FLIPPED_HORIZONTALLY_FLAG) {
                mirandoIzquierda = true;
                gidoriginal -= FLIPPED_HORIZONTALLY_FLAG;
            }

            if (gidoriginal === 51) {
                const enemigo = this.enemigos.create(obj.x + (obj.width / 2), obj.y - (obj.height / 2), 'enemigos_sheet', 0);
                enemigo.name = 'enemigoNormal'; // NUEVO: Identificador de tipo
                enemigo.setVelocityX(100);
                enemigo.setBounce(1, 0);
                enemigo.setCollideWorldBounds(true);
                enemigo.body.setSize(40, 50).setOffset(8, 8);
                enemigo.vida = 6; 
                enemigo.inmune = false; 
                enemigo.temporizadorAtaque = this.time.addEvent({
                    delay: 4200,
                    callback: () => this.enemigoLanzaAtaque(enemigo),
                    callbackScope: this,
                    loop: true
                });
            } else if (gidoriginal === 52) {
                const eneM = this.enemigosM.create(obj.x + (obj.width / 2), obj.y - (obj.height / 2), 'enemigosM_sheet', 0);
                eneM.name = 'enemigoMelee'; // NUEVO: Identificador de tipo
                eneM.setVelocityX(120); 
                eneM.setBounce(1, 0);
                eneM.setCollideWorldBounds(true);
                eneM.body.setSize(40, 50).setOffset(8, 8);
                eneM.atacando = false; 
                eneM.ultimoAtaque = 0;
                eneM.vida = 6; 
                eneM.inmune = false; 
            }
        };

        map.getObjectLayer('enemigos')?.objects.forEach(spawnEnemigos);
        map.getObjectLayer('enemigosM')?.objects.forEach(spawnEnemigos);

        // Carga de enemigos fijos desde propiedades de Tiled
        map.getObjectLayer('EnemigoF')?.objects.forEach(obj => {

            // Validación del gid correcto
            if (obj.gid === 51) {

                // Creación del enemigo fijo
                const eneF = this.enemigosFijos.create(
                    obj.x + (obj.width / 2),
                    obj.y - (obj.height / 2),
                    'enemigos_sheet',
                    0
                );
                eneF.name = 'enemigoFijo'; // NUEVO: Identificador de tipo

                // Configuración física
                eneF.body.setSize(40, 50).setOffset(8, 8);

                // Los enemigos fijos no deben caer
                eneF.body.setAllowGravity(false);
                eneF.setImmovable(true);

                // Estado del enemigo
                eneF.vida = 6;
                eneF.inmune = false;

                // Lectura de dirección desde Tiled
                const propiedadDireccion = obj.properties?.find(
                    p => p.name === 'direccion'
                );

                // Dirección por defecto
                let direccion = 'derecha';

                // Si existe propiedad usamos su valor
                if (propiedadDireccion) {
                    direccion = propiedadDireccion.value;
                }

                // Dirección interna del enemigo
                eneF.direccionInicialFija =
                    direccion === 'izquierda' ? -1 : 1;

                // Orientación visual
                eneF.setFlipX(
                    eneF.direccionInicialFija === 1
                );

                // Temporizador de ataque del enemigo fijo
                eneF.temporizadorAtaque = this.time.addEvent({

                    delay: 2400,

                    callback: () => {

                        // Validación de existencia
                        if (eneF && eneF.active) {
                            this.enemigoLanzaAtaqueFijo(eneF);
                        }

                    },

                    callbackScope: this,
                    loop: true
                });
            }
        });

        // Carga de items y elementos estáticos
        map.getObjectLayer('pium')?.objects.forEach(obj => {
            if (obj.gid === 53) { 
                const itemPium = this.items.create(obj.x + (obj.width / 2), obj.y - (obj.height / 2), 'pium');
                itemPium.name = 'pium'; 
                itemPium.body.setSize(12, 12);
                itemPium.setDisplaySize(12, 12);
            }
        });

        map.getObjectLayer('monedas')?.objects.forEach(obj => {
            if (obj.gid === 50) { 
                const moneda = this.items.create(obj.x + (obj.width / 2), obj.y - (obj.height / 2), 'coin');
                moneda.name = 'moneda'; 
                moneda.body.setSize(16, 16);
                moneda.setDisplaySize(16, 16);
            }
        });

        map.getObjectLayer('puerta')?.objects.forEach(obj => {
            if (obj.gid === 54) { 
                const puertaSprite = this.grupoPuerta.create(obj.x + (obj.width / 2), obj.y - (obj.height / 2), 'puerta');
                puertaSprite.name = 'puerta';
                puertaSprite.body.setSize(obj.width, obj.height); 
            }
        });

        // Movimiento basado en tweens plataformas
        map.getObjectLayer('plataformaM')?.objects.forEach(obj => {
            const posX = obj.x + (obj.width / 2);
            const posY = obj.y - (obj.height / 2);
            const plat = this.plataformasMoviles.create(posX, posY, 'plataformaM');
            
            plat.setDisplaySize(obj.width, obj.height);
            plat.body.setSize(obj.width, obj.height);
            plat.body.setImmovable(true);
            plat.body.setAllowGravity(false);

            const direccion = obj.properties?.find(p => p.name === 'DireccionInicial')?.value || 'Derecha';
            const distancia = obj.properties?.find(p => p.name === 'Distancia')?.value || 346;

            let destinoX = plat.x;
            if (direccion === 'Derecha') destinoX = plat.x + distancia;
            if (direccion === 'Izquierda') destinoX = plat.x - distancia;

            this.tweens.add({
                targets: plat,
                x: destinoX,
                duration: 3000,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut',
                onUpdate: () => {
                    if (plat.body) plat.body.speed = plat.body.velocity.length();
                }
            });
        });
    }

    configurarColisiones() {
        // Registro de colisiones físicas
        this.physics.add.collider(this.player, this.suelo);
        this.physics.add.collider(this.enemigos, this.suelo);
        this.physics.add.collider(this.enemigosM, this.suelo); 
        this.physics.add.collider(this.enemigosFijos, this.suelo); 
        this.physics.add.collider(this.balas, this.suelo, this.destruirBalaSuelo, null, this);
        this.physics.add.collider(this.lanzasEnemigas, this.suelo, this.destruirLanzaSuelo, null, this); 

        this.physics.add.collider(this.player, this.plataformasMoviles);
        this.physics.add.collider(this.enemigos, this.plataformasMoviles);
        this.physics.add.collider(this.enemigosM, this.plataformasMoviles);

        if (this.capaPinchos) {
            this.physics.add.collider(this.player, this.capaPinchos, this.tocarPinchos, null, this);
        }

        if (this.capaPlataformas) {
            this.physics.add.collider(this.player, this.capaPlataformas);
            this.physics.add.collider(this.enemigos, this.capaPlataformas);
            this.physics.add.collider(this.enemigosM, this.capaPlataformas);
            this.physics.add.collider(this.balas, this.capaPlataformas, this.destruirBalaSuelo, null, this);
            this.physics.add.collider(this.lanzasEnemigas, this.capaPlataformas, this.destruirLanzaSuelo, null, this); 
        }

        // Registro de solapamientos overlaps
        this.physics.add.overlap(this.player, this.enemigos, this.tocarenemigo, null, this);
        this.physics.add.overlap(this.player, this.enemigosM, this.tocarenemigo, null, this); 
        this.physics.add.overlap(this.player, this.enemigosFijos, this.tocarenemigo, null, this); 
        this.physics.add.overlap(this.player, this.lanzasEnemigas, this.recibirDanoLanza, null, this); 
        this.physics.add.overlap(this.player, this.armasEnemigas, this.recibirDanoArma, null, this); 
        this.physics.add.overlap(this.player, this.items, this.recolectarItem, null, this); 
        this.physics.add.overlap(this.player, this.grupoPuerta, this.pasarDeNivel, null, this);

        // Impactos de proyectiles del jugador (pistola) -> Envia true en esPistola
        this.physics.add.overlap(this.balas, this.enemigos, (b, e) => this.dañarEnemigo(b, e, 3, true, true), null, this);
        this.physics.add.overlap(this.balas, this.enemigosM, (b, e) => this.dañarEnemigo(b, e, 2, true, true), null, this); 
        this.physics.add.overlap(this.balas, this.enemigosFijos, (b, e) => this.dañarEnemigo(b, e, 3, true, true), null, this); 
        
        // Impactos de espada (melee) -> Envia false en esPistola
        this.physics.add.overlap(this.espadaJugador, this.enemigos, (s, e) => this.dañarEnemigo(s, e, 3, false, false), null, this);
        this.physics.add.overlap(this.espadaJugador, this.enemigosM, (s, e) => this.dañarEnemigo(s, e, 3, false, false), null, this);
        this.physics.add.overlap(this.espadaJugador, this.enemigosFijos, (s, e) => this.dañarEnemigo(s, e, 3, false, false), null, this); 
    }

    cambiarArma() {
        if (this.armaActual === 'distancia') {
            this.armaActual = 'espada';
            this.imagenArmaHUD.setTexture('espada').setScale(1);
        } else {
            this.armaActual = 'distancia';
            this.imagenArmaHUD.setTexture('pium').setScale(2);
        }
        
        this.tweens.add({
            targets: this.imagenArmaHUD,
            scale: this.imagenArmaHUD.scale * 1.2,
            duration: 100,
            yoyo: true,
            ease: 'Quad.easeInOut'
        });
    }

    ejecutarDash(tiempoActual) {
        let direccionDash = 0;
        const movDer = this.estaMoviendoDerecha();
        const movIzq = this.estaMoviendoIzquierda();
        if (movDer || !this.player.flipX) direccionDash = 1;
        if (movIzq || (this.player.flipX && !movDer)) direccionDash = -1;

        if (direccionDash !== 0) {
            this.haciendoDash = true;
            this.ultimoDash = tiempoActual;
            this.player.body.allowGravity = false;
            this.player.setVelocityX(direccionDash * 600); 
            this.player.setVelocityY(0);

            this.dashTrailTimer = this.time.addEvent({
                delay: 33,
                callback: this.crearEfectoEstela,
                callbackScope: this,
                loop: true
            });

            this.time.delayedCall(200, () => {
                this.haciendoDash = false;
                if (this.player && this.player.body) {
                    this.player.body.allowGravity = true;
                }
                
                if (this.dashTrailTimer) {
                    this.dashTrailTimer.destroy();
                    this.dashTrailTimer = null;
                }
            });
        }
    }

    controlarMovimientoJugador() {
        if (!this.haciendoDash) {
            const movDer = this.estaMoviendoDerecha();
            const movIzq = this.estaMoviendoIzquierda();
            const velMov = this.velocidadActiva ? 250 : 160;

            if (movDer && !movIzq) {
                this.player.setVelocityX(velMov).setFlipX(false);
            } else if (movIzq && !movDer) {
                this.player.setVelocityX(-velMov).setFlipX(true);
            } else {
                this.player.setVelocityX(0);
            }

            const saltoTecla = this.teclasAccion?.saltar && Phaser.Input.Keyboard.JustDown(this.teclasAccion.saltar);
            const saltoXbox = this.xboxRecienPresionado('saltar');
            if (saltoTecla || saltoXbox) {
                if (this.player.body.blocked.down || this.player.body.touching.down) {
                    this.player.setVelocityY(-320);
                    this.saltando = true;
                } else if (this.puedeDobleSalto) {
                    this.player.setVelocityY(-300); 
                    this.puedeDobleSalto = false;
                }
            }
        }
    }

    procesarAtaquesJugador(tiempoActual) {
        let vx = 0, vy = 0;

        // Teclado direccional configurable
        if (this.teclasAccion?.atacarDer?.isDown) vx = 400;
        if (this.teclasAccion?.atacarIzq?.isDown) vx = -400;
        if (this.teclasAccion?.atacarArr?.isDown) vy = -400;
        if (this.teclasAccion?.atacarAbj?.isDown) vy = 400;

        // Stick derecho del mando Xbox (apuntado en 8 direcciones)
        const rStickX = ControlesJuego.leerEje(this.padActual, 2);
        const rStickY = ControlesJuego.leerEje(this.padActual, 3);
        if (rStickX > 0.35) vx = 400;
        if (rStickX < -0.35) vx = -400;
        if (rStickY < -0.35) vy = -400;
        if (rStickY > 0.35) vy = 400;

        // Botón de ataque directo (tecla o botón Xbox) en dirección actual o stick izquierdo
        const botonAtaque = (this.teclasAccion?.atacarBtn?.isDown) || this.xboxPresionado('atacarBtn');
        if (vx === 0 && vy === 0 && botonAtaque) {
            const lStickY = ControlesJuego.leerEje(this.padActual, 1);
            if (lStickY < -0.5) vy = -400;
            else if (lStickY > 0.5) vy = 400;

            if (this.estaMoviendoDerecha()) vx = 400;
            else if (this.estaMoviendoIzquierda()) vx = -400;
            else if (vy === 0) vx = this.player.flipX ? -400 : 400;
        }

        if (vx !== 0 || vy !== 0) {
            if (this.armaActual === 'distancia') {
                this.dispararGelMultidireccional(vx, vy);
            } else if (this.armaActual === 'espada' && tiempoActual > this.ultimaEspada + 400) {
                this.atacarConEspada(vx, vy);
            }
        }
    }

    // MODIFICADO: Ahora recibe el parámetro 'esPistola' para el cálculo de la puntuación
    dañarEnemigo(proyectilOArma, enemigo, cantidadDano, destruirObjeto = true, esPistola = true) {
        if (!enemigo || !enemigo.active || enemigo.inmune) return;
        
        if (destruirObjeto && proyectilOArma) proyectilOArma.destroy();

        const danoFinal = this.furiaActiva ? cantidadDano * 2 : cantidadDano;
        enemigo.inmune = true;
        enemigo.vida -= danoFinal;
        enemigo.setTint(0xff0000);

        this.time.delayedCall(250, () => { 
            if (enemigo.active) {
                enemigo.clearTint(); 
                enemigo.inmune = false;
            }
        });

        if (enemigo.vida <= 0) {
            // NUEVO: Procesamiento y asignación de puntuación
            let puntosGanados = 0;

            if (enemigo.name === 'enemigoMelee') {
                puntosGanados = 1000;
            } else if (enemigo.name === 'enemigoNormal') {
                puntosGanados = 750;
            } else if (enemigo.name === 'enemigoFijo') {
                puntosGanados = 500;
            }

            // Si fue eliminado con espada (melee), el puntaje se duplica
            if (!esPistola) {
                puntosGanados *= 2;
            }

            this.puntuacion += puntosGanados;
            this.textoPuntuacion.setText('PUNTUACION: ' + this.puntuacion);

            // Probabilidad baja de soltar un power-up al morir (20%)
            if (Math.random() < 0.2) {
                this.crearPowerUpEn(enemigo.x, enemigo.y, PowerUpsJuego.elegirAleatorio(this), true);
            }

            enemigo.temporizadorAtaque?.destroy();
            enemigo.destroy();
        }
    }

    atacarConEspada(vx, vy) {
        this.ultimaEspada = this.time.now;
        this.inmunePorEspada = true;

        let miraDerecha = vx > 0 || (!this.player.flipX && vx === 0);
        const espada = this.espadaJugador.create(this.player.x, this.player.y - 5, 'espada');
        
        espada.setScale(1).setDepth(2);
        espada.setOrigin(miraDerecha ? -0.5 : 1.5, 0.5); 
        espada.body.setSize(40, 32);

        let anguloInicio = miraDerecha ? -90 : 90;
        let anguloFin = miraDerecha ? 90 : -90;

        espada.setAngle(anguloInicio);

        this.tweens.add({
            targets: espada,
            angle: anguloFin,      
            duration: 250,          
            ease: 'Cubic.easeOut', 
            onUpdate: () => {
                if (espada.active && this.player && this.player.active) {
                    espada.setPosition(this.player.x, this.player.y - 5);
                }
                if (espada.body) {
                    espada.body.updateFromGameObject();
                }
            },
            onComplete: () => {
                espada.destroy(); 
                this.inmunePorEspada = false; 
            }
        });
    }

    dispararGelMultidireccional(velX, velY) {
        if (this.municion <= 0) return;
        const tiempoActual = this.time.now;
        if (tiempoActual < this.ultimoDisparo + 300) return;
        
        this.ultimoDisparo = tiempoActual;
        this.municion--;
        this.textoMunicion.setText('x ' + this.municion);

        let baseVx = velX;
        let baseVy = velY;
        if (velX !== 0 && velY !== 0) {
            baseVx = velX > 0 ? 282 : -282;
            baseVy = velY > 0 ? 282 : -282;
        }

        const angulos = this.tripleActivo ? [-0.28, 0, 0.28] : [0];
        angulos.forEach((ang) => {
            const bala = this.balas.create(this.player.x, this.player.y, 'gel');
            if (bala) {
                const tam = this.furiaActiva ? 11 : 8;
                bala.setDisplaySize(tam, tam);
                bala.body.setSize(tam, tam);
                if (this.furiaActiva) {
                    bala.setTint(0xffb703);
                }
                const cosA = Math.cos(ang);
                const sinA = Math.sin(ang);
                bala.setVelocityX(baseVx * cosA - baseVy * sinA);
                bala.setVelocityY(baseVx * sinA + baseVy * cosA);
            }
        });
    }

    actualizarEnemigos() {
        const tiempoActual = this.time.now;

        // Patrullas normales
        this.enemigos.children?.iterate(enemigo => {
            if (!enemigo || !enemigo.body) return;
            if (enemigo.body.velocity.x === 0) enemigo.setVelocityX(100);
            enemigo.setFlipX(enemigo.body.velocity.x > 0);

            if (enemigo.body.blocked.down && !this.verificarSueloDelante(enemigo)) {
                enemigo.setVelocityX(enemigo.body.velocity.x * -1);
            }
        });

        // Enemigos melee
        this.enemigosM.children?.iterate(eneM => {
            if (!eneM || !eneM.body || !eneM.active) return;
            if (eneM.atacando) {
                eneM.setVelocityX(0); 
            } else {
                if (eneM.body.velocity.x === 0) eneM.setVelocityX(120);
                eneM.setFlipX(eneM.body.velocity.x > 0);

                if (eneM.body.blocked.down && !this.verificarSueloDelante(eneM)) {
                    eneM.setVelocityX(eneM.body.velocity.x * -1);
                }

                let distanciaAlJugador = Phaser.Math.Distance.Between(eneM.x, eneM.y, this.player.x, this.player.y);
                if (distanciaAlJugador < 70 && tiempoActual > eneM.ultimoAtaque + 1800) {
                    this.enemigoMeleeAtaque(eneM);
                }
            }
        });
    }

    verificarSueloDelante(entidad) {
        const avanceX = entidad.body.velocity.x > 0 ? 20 : -20;
        const revisarX = entidad.x + avanceX;
        const revisarY = entidad.y + (entidad.body.height / 2) + 10;
        const tieneSuelo = this.suelo.hasTileAtWorldXY(revisarX, revisarY);
        const tienePlataforma = this.capaPlataformas ? this.capaPlataformas.hasTileAtWorldXY(revisarX, revisarY) : false;
        return (tieneSuelo || tienePlataforma);
    }

    enemigoLanzaAtaque(enemigo) {
        if (!enemigo || !enemigo.active || !enemigo.body) return;
        let velocidadLanza = enemigo.flipX ? 250 : -250;
        const lanza = this.lanzasEnemigas.create(enemigo.x, enemigo.y, 'lanza');
        if (lanza) {
            lanza.setFlipX(enemigo.flipX).setVelocityX(velocidadLanza);
            lanza.body.setSize(40, 9); 
        }
    }

    // Ataque del enemigo fijo usando dirección definida en Tiled
    enemigoLanzaAtaqueFijo(enemigo) {

        // Validación de seguridad
        if (!enemigo || !enemigo.active || !enemigo.body) return;

        // Velocidad según dirección configurada
        let velocidadLanza =
            320 * enemigo.direccionInicialFija;

        // Creación del proyectil

        const lanza = this.lanzasEnemigas.create(
            enemigo.x,
            enemigo.y,
            'lanza'
        );

        if (lanza) {

            // Dirección visual
            lanza.setFlipX(
                enemigo.direccionInicialFija === 1
            );

            // Movimiento horizontal
            lanza.setVelocityX(velocidadLanza);

            // Sin gravedad
            lanza.body.setAllowGravity(false);

            // Hitbox del proyectil
            lanza.body.setSize(40, 9);
        }
    }

    enemigoMeleeAtaque(enemigo) {
        enemigo.atacando = true;
        enemigo.ultimoAtaque = this.time.now;

        let enMismoLado = enemigo.flipX; 
        let offsetX = enMismoLado ? 20 : -20;

        const arma = this.armasEnemigas.create(enemigo.x + offsetX, enemigo.y + 5, 'macuahuitl');
        arma.body.setSize(40, 46);
        arma.setOrigin(1, 1);

        let anguloInicio = enMismoLado ? -90 : 90;
        let anguloFin = enMismoLado ? 100 : -100; 
        arma.setAngle(anguloInicio);

        this.tweens.add({
            targets: arma,
            angle: anguloFin, 
            duration: 250, 
            ease: 'Quad.easeOut', 
            onUpdate: () => {
                if (arma.body) {
                    arma.body.updateFromGameObject();
                    let radianes = Phaser.Math.DegToRad(arma.angle);
                    let despX = Math.sin(radianes) * 20;
                    let despY = -Math.cos(radianes) * 20;

                    if (enMismoLado) {
                        arma.body.setOffset((arma.width / 2) + despX - 8, (arma.height) + despY - 25);
                    } else {
                        arma.body.setOffset((arma.width / 2) + despX - 8, (arma.height) - despY - 25);
                    }
                }
            },
            onComplete: () => {
                arma.destroy(); 
                enemigo.atacando = false; 
            }
        });
    }

    crearEfectoEstela() {
        const clon = this.add.sprite(this.player.x, this.player.y, 'dash');
        clon.setFlipX(this.player.flipX).setAlpha(0.7).setDepth(0); 

        this.tweens.add({
            targets: clon,
            alpha: 0,
            duration: 166, 
            onComplete: () => { clon.destroy(); }
        });
    }

    // MODIFICADO: Incrementa 100 puntos por cada moneda recolectada
    recolectarItem(player, item) {
        if (item.name === 'moneda') {
            this.monedasContador += 1;
            
            // NUEVO: Sumar 100 puntos por moneda recolectada
            this.puntuacion += 100;
            this.textoPuntuacion.setText('PUNTUACION: ' + this.puntuacion);

            if (this.monedasContador >= 10) {
                this.monedasContador = 0; 
                if (this.vida < 3) {
                    this.vida++; 
                    this.actualizarTexturaVida();
                }
            }
            this.textoMonedas.setText('x ' + this.monedasContador);
        } else if (item.name === 'pium') {
            this.municion += 15; 
            this.textoMunicion.setText('x ' + this.municion);
            // 'pium' no añade nada a this.puntuacion tal como solicitaste
        }
        item.destroy(); 
    }

    actualizarTexturaVida() {
        if (!this.barraVida) return;
        const texturasVida = {3: 'vida', 2: 'vida-1', 1: 'vida-2', 0: 'vida-3'};
        let clave = Math.max(0, this.vida);
        this.barraVida.setTexture(texturasVida[clave] || 'vida-3');
    }

    comprobarLimitesYMuerte() {
        // Gestión de memoria fuera de límites
        this.balas.children?.iterate(bala => {
            if (bala && (bala.x > 3840 || bala.x < 0 || bala.y > 608 || bala.y < 0)) {
                bala.destroy();
            }
        });

        this.lanzasEnemigas.children?.iterate(lanza => {
            if (lanza && (lanza.x > 3840 || lanza.x < 0 || lanza.y > 608 || lanza.y < 0)) {
                lanza.destroy();
            }
        });

        if (this.player.y > 580 || this.vida <= 0) {
            this.respawnPlayer();
        }
    }

    destruirBalaSuelo(bala, capa) { bala.destroy(); } 
    destruirLanzaSuelo(lanza, capa) { lanza.destroy(); }
    recibirDanoLanza(player, lanza) {
        if (this.haciendoDash || this.inmunePorEspada || this.escudoActivo) {
            if (this.escudoActivo && lanza) lanza.destroy();
            return;
        }
        lanza.destroy();
        this.tocarenemigo();
    }
    recibirDanoArma(player, arma) {
        if (this.haciendoDash || this.inmunePorEspada || this.escudoActivo) return;
        this.tocarenemigo();
    }

    tocarPinchos(player, tile) {
        if (this.escudoActivo) {
            this.player.setVelocityY(-200);
            return;
        }
        if (this.dano || this.haciendoDash || this.inmunePorEspada) return;
        this.tocarenemigo();
        
        if (this.vida > 0) {
            this.player.setVelocityY(-220);
            this.player.setVelocityX(this.player.flipX ? 140 : -140);
        }
    }

    tocarenemigo() {
        if (this.dano || this.haciendoDash || this.inmunePorEspada || this.escudoActivo) return; 

        this.vida--;
        this.actualizarTexturaVida();

        if (this.vida <= 0) {
            this.respawnPlayer();
            return;
        }

        this.dano = true;
        this.player.setTint(0xff0000); 

        this.tweens.add({
            targets: this.player,
            alpha: 0.4,
            duration: 100,
            yoyo: true,
            repeat: 4 
        });

        this.time.delayedCall(1000, () => { 
            this.dano = false; 
            if (this.player && this.player.active) {
                this.player.clearTint(); 
                this.player.setAlpha(1);
            }
        });
    }

    respawnPlayer() {
        // Limpieza de bucles de ataque de enemigos
        this.enemigos.children?.iterate(enemigo => {
            enemigo?.temporizadorAtaque?.destroy();
        });
        this.enemigosFijos.children?.iterate(eneF => {
            eneF?.temporizadorAtaque?.destroy();
        });

        if (this.dashTrailTimer) {
            this.dashTrailTimer.destroy();
            this.dashTrailTimer = null;
        }
        this.scene.restart(); 
    }

    pasarDeNivel(player, puerta) {
        if (this.cambiandoNivel) return;
        this.cambiandoNivel = true;
        this.player.body.enable = false;
        this.player.setVelocity(0, 0);

        if (this.dashTrailTimer) {
            this.dashTrailTimer.destroy();
            this.dashTrailTimer = null;
        }

        this.scene.stop(this.sys.settings.key); 
        this.scene.start('PantallaTransicion', { nextLevel: this.nextLevelKey });
    }
    // =========================================================
    // SISTEMA DE POWER-UPS ALEATORIOS Y EN ENEMIGOS
    // =========================================================
    generarPowerUpAleatorioMapa() {
        if (!this.powerUpsGrupo || this.cambiandoNivel) return;
        if (this.powerUpsGrupo.getLength() >= 2) return;

        const esNivelJefe = this.sys.settings.key === 'Nivel2';
        const camX = this.cameras?.main ? this.cameras.main.scrollX : 0;
        const minX = esNivelJefe ? 70 : Math.max(80, camX + 60);
        const maxX = esNivelJefe ? 740 : Math.min(3760, camX + 940);

        if (maxX <= minX) return;

        // En Nivel 2 fase 2 no hay suelo: colocar sobre una plataforma móvil alcanzable
        if (esNivelJefe && this.fase2 && this.plataformasMoviles && this.plataformasMoviles.getLength() > 0) {
            const listaPlat = this.plataformasMoviles.getChildren().filter(p => p && p.active);
            if (listaPlat.length > 0) {
                const plat = Phaser.Utils.Array.GetRandom(listaPlat);
                this.crearPowerUpEn(plat.x, plat.y - 28, PowerUpsJuego.elegirAleatorio(this), false);
                return;
            }
        }

        const inicioY = Math.max(240, Math.floor((this.player ? this.player.y : 450) - 90));

        for (let intento = 0; intento < 20; intento++) {
            const rx = Phaser.Math.Between(Math.floor(minX), Math.floor(maxX));
            let espacioArribaLibre = false;

            // Buscar aire libre seguido de una superficie sólida (suelo o plataforma)
            for (let ty = inicioY; ty <= 576; ty += 16) {
                const haySuelo = this.suelo?.visible && this.suelo.hasTileAtWorldXY(rx, ty);
                const hayPlat = this.capaPlataformas?.visible && this.capaPlataformas.hasTileAtWorldXY(rx, ty);
                const hayPincho = this.capaPinchos?.hasTileAtWorldXY(rx, ty);

                if (!haySuelo && !hayPlat && !hayPincho) {
                    espacioArribaLibre = true;
                    continue;
                }

                if (hayPincho) {
                    espacioArribaLibre = false;
                    break;
                }

                if (espacioArribaLibre && (haySuelo || hayPlat)) {
                    const spawnY = ty - 24;
                    const libre24 = !this.suelo?.hasTileAtWorldXY(rx, spawnY) &&
                        !this.capaPlataformas?.hasTileAtWorldXY(rx, spawnY) &&
                        !this.capaPinchos?.hasTileAtWorldXY(rx, spawnY);

                    if (libre24 && spawnY >= 240 && spawnY <= 555) {
                        this.crearPowerUpEn(rx, spawnY, PowerUpsJuego.elegirAleatorio(this), false);
                        return;
                    }
                    espacioArribaLibre = false;
                }
            }
        }
    }

    crearPowerUpEn(x, y, def, desdeEnemigo = false) {
        if (!this.powerUpsGrupo || !def) return;

        const pu = this.powerUpsGrupo.create(x, y, def.textura);
        if (!pu) return;

        pu.setDisplaySize(24, 24);
        pu.body.setSize(24, 24);
        pu.setDepth(4);
        pu.powerUpId = def.id;

        if (desdeEnemigo) {
            pu.y = Math.max(80, y - 16);
        }

        this.tweens.add({
            targets: pu,
            y: pu.y - 8,
            duration: 650,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        this.time.delayedCall(14000, () => {
            if (pu && pu.active) {
                this.tweens.add({
                    targets: pu,
                    alpha: 0,
                    duration: 700,
                    onComplete: () => {
                        if (pu && pu.active) pu.destroy();
                    }
                });
            }
        });
    }

    recolectarPowerUp(player, pu) {
        if (!pu || !pu.active) return;
        const def = PowerUpsJuego.obtenerPorId(pu.powerUpId);
        pu.destroy();

        const ahora = this.time.now;
        let textoAviso = def.nombre.toUpperCase();

        switch (def.id) {
            case 'salud':
                if (this.vida < 3) {
                    this.vida++;
                    this.actualizarTexturaVida();
                    textoAviso = '+1 VIDA';
                } else {
                    this.puntuacion += 500;
                    this.textoPuntuacion.setText('PUNTUACION: ' + this.puntuacion);
                    textoAviso = '+500 PTS';
                }
                break;
            case 'municion':
                this.municion += 20;
                this.textoMunicion.setText('x ' + this.municion);
                textoAviso = '+20 SLIME';
                break;
            case 'escudo':
                this.escudoHasta = ahora + 6000;
                textoAviso = 'ESCUDO 6s';
                break;
            case 'furia':
                this.furiaHasta = ahora + 8000;
                textoAviso = 'DAÑO x2 (8s)';
                break;
            case 'velocidad':
                this.velocidadHasta = ahora + 8000;
                textoAviso = 'VELOCIDAD 8s';
                break;
            case 'triple':
                this.tripleHasta = ahora + 8000;
                textoAviso = 'DISPARO TRIPLE 8s';
                break;
        }

        this.mostrarTextoFlotante(this.player.x, this.player.y - 26, textoAviso, def.colorHex);
    }

    mostrarTextoFlotante(x, y, mensaje, colorHex) {
        const txt = this.add.text(x, y, mensaje, {
            fontSize: '15px',
            fill: colorHex || '#00ffcc',
            fontFamily: 'Arial',
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(20);

        this.tweens.add({
            targets: txt,
            y: y - 34,
            alpha: 0,
            duration: 1100,
            ease: 'Cubic.easeOut',
            onComplete: () => txt.destroy()
        });
    }

    actualizarEstadoPowerUps(tiempoActual) {
        this.escudoActivo = tiempoActual < this.escudoHasta;
        this.furiaActiva = tiempoActual < this.furiaHasta;
        this.velocidadActiva = tiempoActual < this.velocidadHasta;
        this.tripleActivo = tiempoActual < this.tripleHasta;

        if (this.auraEscudo) {
            this.auraEscudo.setPosition(this.player.x, this.player.y);
            this.auraEscudo.setVisible(this.escudoActivo);
            if (this.escudoActivo) {
                this.auraEscudo.setAlpha(0.2 + 0.15 * Math.sin(tiempoActual * 0.015));
            }
        }

        if (this.textoPowerUpsHUD) {
            const activos = [];
            if (this.escudoActivo) activos.push(`ESCUDO: ${Math.ceil((this.escudoHasta - tiempoActual) / 1000)}s`);
            if (this.furiaActiva) activos.push(`FURIA x2: ${Math.ceil((this.furiaHasta - tiempoActual) / 1000)}s`);
            if (this.velocidadActiva) activos.push(`TURBO: ${Math.ceil((this.velocidadHasta - tiempoActual) / 1000)}s`);
            if (this.tripleActivo) activos.push(`TRIPLE: ${Math.ceil((this.tripleHasta - tiempoActual) / 1000)}s`);
            this.textoPowerUpsHUD.setText(activos.join('\n'));
        }
    }

    obtenerVolumenMusica() {
        let vol = this.registry.get('volumenMusica');
        if (typeof vol !== 'number' || Number.isNaN(vol)) {
            try {
                const guardado = parseFloat(localStorage.getItem('volumenMusica'));
                if (!Number.isNaN(guardado)) {
                    vol = Phaser.Math.Clamp(guardado, 0, 1);
                }
            } catch (e) {
                // Ignorar si localStorage no está disponible
            }
        }
        if (typeof vol !== 'number' || Number.isNaN(vol)) {
            vol = 0.5;
        }
        this.registry.set('volumenMusica', vol);
        return vol;
    }

    abrirMenuPausa() {
        if (this.cambiandoNivel || this.scene.isActive('MenuPausa')) return;
        this.input.keyboard.resetKeys();
        this.scene.pause();
        this.scene.launch('MenuPausa', { nivelKey: this.sys.settings.key });
    }

    arrancarMusica() {
        const vol = this.obtenerVolumenMusica();
        const musicaJefe = this.sound.get('musicaJefe');
        if (musicaJefe && musicaJefe.isPlaying) {
            musicaJefe.stop();
        }

        let musica = this.sound.get('musica_fondo');
        if (!musica) {
            musica = this.sound.add('musica_fondo', {
                volume: vol,
                loop: true
            });
        }
        if (!musica.isPlaying) {
            musica.play({ volume: vol, loop: true });
        } else {
            musica.setVolume(vol);
        }
    }
}
