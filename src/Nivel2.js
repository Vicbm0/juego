class Nivel2 extends BaseLevel {
    constructor() {
        super('Nivel2', 'mapa2');
    }

    preload() {
        super.preload();

        // Assets específicos del jefe
        this.load.image('jefe', 'assets/jefe.png');
        this.load.image('roca', 'assets/roca.png');

        // Música del jefe
        this.load.audio('musicaJefe', 'assets/musicajefe.mp3');
    }

    // CONTROL PERSONALIZADO DE LA MÚSICA DEL JEFE
    arrancarMusica() {
        const vol = this.obtenerVolumenMusica();
        const musicaFondo = this.sound.get('musica_fondo');
        if (musicaFondo && musicaFondo.isPlaying) {
            musicaFondo.stop();
        }

        let musica = this.sound.get('musicaJefe');
        if (!musica) {
            musica = this.sound.add('musicaJefe', {
                loop: true,
                volume: vol
            });
        }
        if (!musica.isPlaying) {
            musica.play({ loop: true, volume: vol });
        } else {
            musica.setVolume(vol);
        }
    }

    create() {
        // ====================================
        // REINICIO TOTAL DE VARIABLES DE CONTROL
        // ====================================
        this.jefe = null;
        this.vidaJefe = 150; 
        this.fase2 = false;
        this.fase3 = false; 
        this.jefeActivo = false;
        this.golpeEspadaCooldown = false;
        
        // Candado especial exclusivo para evitar el doble hit de los pinchos del suelo
        this.inmunePinchosJefe = false;

        // Inicializaciones de la clase padre (Esto cargará automáticamente tu mapa de Tiled)
        super.create();

        // El jugador inicia con 500 balas en este nivel
        this.municion = 500;
        this.textoMunicion.setText('x ' + this.municion);

        // ====================================
        // CREACIÓN Y CONFIGURACIÓN DEL JEFE
        // ====================================
        this.jefe = this.physics.add.sprite(912, 304, 'jefe');
        this.jefe.setDisplaySize(224, 608);
        this.jefe.body.setSize(224, 608);
        this.jefe.body.setAllowGravity(false);
        this.jefe.setImmovable(true);

        // ====================================
        // GRUPOS DE ATAQUES Y OBJETOS DINÁMICOS
        // ====================================
        this.rocas1 = this.physics.add.group({ allowGravity: false });
        this.rocas2 = this.physics.add.group({ allowGravity: false });
        
        this.pinchosFase2 = this.physics.add.group({ allowGravity: false, immovable: true });

        // Grupo para monedas curativas (vuelan libres sin chocar con plataformas)
        this.monedasCurativas = this.physics.add.group({ allowGravity: false });

        // ====================================
        // COLISIONES Y OVERLAPS DEL COMBATE
        // ====================================
        this.physics.add.overlap(this.player, this.jefe, () => {
            if (this.escudoActivo) {
                this.player.setVelocityX(-260);
                return;
            }
            this.vida = 0;
            this.respawnPlayer();
        });

        this.physics.add.overlap(this.player, this.rocas1, this.golpeRoca, null, this);
        this.physics.add.overlap(this.player, this.rocas2, this.golpeRoca, null, this);
        
        // Overlap para recolectar la moneda que cura un corazón
        this.physics.add.overlap(this.player, this.monedasCurativas, this.recolectarMonedaCurativa, null, this);

        this.physics.add.overlap(this.balas, this.jefe, (param1, param2) => {
            if (!this.jefeActivo || !this.jefe || !this.jefe.active) return;
            let bala = (param1 === this.jefe) ? param2 : param1;
            if (bala && bala.active) {
                bala.body.enable = false; 
                bala.destroy();           
                this.danarJefe(this.furiaActiva ? 2 : 1);        
            }
        });

        this.physics.add.overlap(this.espadaJugador, this.jefe, () => {
            if (!this.jefeActivo || !this.jefe || !this.jefe.active) return;
            if (!this.golpeEspadaCooldown) {
                this.golpeEspadaCooldown = true;
                this.danarJefe(this.furiaActiva ? 8 : 4); 
                this.time.delayedCall(300, () => { this.golpeEspadaCooldown = false; });
            }
        });

        this.physics.add.overlap(this.balas, this.rocas2, this.destruirRocaGrandeConBala, null, this);
        this.physics.add.overlap(this.espadaJugador, this.rocas2, this.destruirRocaGrandeConEspada, null, this);

        // Overlap general único para el daño de la cama de pinchos inferior
        this.physics.add.overlap(this.player, this.pinchosFase2, this.tocarPinchoFase2, null, this);

        // ====================================
        // ACTIVACIÓN DE INTELIGENCIA ARTIFICIAL
        // ====================================
        this.time.delayedCall(2000, () => {
            if (!this.jefe || !this.jefe.active) return;
            this.jefeActivo = true;

            this.temporizadorRocas1 = this.time.addEvent({
                delay: 600, 
                callback: this.lanzarAtaqueRocas1,
                callbackScope: this,
                loop: true
            });

            this.temporizadorRocas2 = this.time.addEvent({
                delay: 2500, 
                callback: this.lanzarAtaqueRocas2,
                callbackScope: this,
                loop: true
            });
        });

        this.textoVidaJefe = this.add.text(500, 60, 'JEFE: 150 / 150', {
            fontSize: '24px',
            fill: '#ff0000',
            fontWeight: 'bold'
        }).setScrollFactor(0).setOrigin(0.5, 0);
    }

    update() {
        super.update();

        this.rocas1.children.iterate((roca) => {
            if (roca && roca.active && roca.x < -50) roca.destroy();
        });
        this.rocas2.children.iterate((roca) => {
            if (roca && roca.active && roca.x < -50) roca.destroy();
        });

        // Limpieza de monedas flotantes
        this.monedasCurativas.children.iterate((moneda) => {
            if (moneda && moneda.active && (moneda.y > 650 || moneda.y < -50 || moneda.x < -50)) {
                moneda.destroy();
            }
        });
    }

    // =========================================================
    // ATAQUES Y LANZAMIENTO DE OBJETOS
    // =========================================================
    lanzarAtaqueRocas1() {
        if (!this.jefeActivo || !this.jefe || !this.jefe.active) return;

        // 2% de probabilidad ultra rara de lanzar una moneda de salud en lugar de rocas
        if (Phaser.Math.Between(1, 100) <= 2) {
            this.lanzarMonedaCurativa();
            return; 
        }

        let cantidadPorRafaga = 2;
        if (this.fase3) {
            cantidadPorRafaga = 6; 
        } else if (this.fase2) {
            cantidadPorRafaga = 4;
        }

        for (let i = 0; i < cantidadPorRafaga; i++) {
            let yAleatorio = Phaser.Math.Between(30, 570);
            
            const rocaChica = this.rocas1.create(this.jefe.x - 110, yAleatorio, 'roca');
            rocaChica.setScale(2); 
            rocaChica.body.setSize(8, 8); 

            let velX = (this.fase2 || this.fase3) ? -320 : -200;
            rocaChica.setVelocity(velX, Phaser.Math.Between(-30, 30));
        }
    }

    lanzarMonedaCurativa() {
        let yAleatorio = Phaser.Math.Between(150, 400);
        const moneda = this.monedasCurativas.create(this.jefe.x - 110, yAleatorio, 'coin');
        
        if (moneda) {
            moneda.setDisplaySize(24, 24);
            moneda.body.setSize(24, 24);
            
            // Atraviesa suavemente el mapa flotando como una bala
            moneda.setVelocity(Phaser.Math.Between(-150, -230), Phaser.Math.Between(-40, 40));
            moneda.setTint(0xffff00); 

            this.time.delayedCall(7000, () => {
                if (moneda && moneda.active) {
                    this.tweens.add({
                        targets: moneda,
                        alpha: 0,
                        duration: 500,
                        onComplete: () => { if (moneda.active) moneda.destroy(); }
                    });
                }
            });
        }
    }

    recolectarMonedaCurativa(player, moneda) {
        if (!moneda || !moneda.active) return;
        moneda.destroy();

        if (this.vida < 3) {
            this.vida++;
            this.actualizarTexturaVida();
        }

        this.cameras.main.flash(200, 0, 255, 0);
    }

    lanzarAtaqueRocas2() {
        if (!this.jefeActivo || !this.jefe || !this.jefe.active) return;

        let cantidadRocas2 = this.fase3 ? 2 : 1;

        for (let i = 0; i < cantidadRocas2; i++) {
            let yAleatorio = Phaser.Math.Between(100, 500);
            
            const rocaGrande = this.rocas2.create(this.jefe.x - 110, yAleatorio, 'roca');
            rocaGrande.setScale(3); 
            rocaGrande.body.setSize(12, 12);
            rocaGrande.setTint(0xff9900); 
            rocaGrande.vida = 2; 

            this.physics.moveTo(rocaGrande, this.player.x, this.player.y, 180);

            rocaGrande.timerRuptura = this.time.delayedCall(3000, () => {
                if (rocaGrande && rocaGrande.active) {
                    this.fragmentarRocaGrande(rocaGrande);
                }
            });

            this.tweens.add({
                targets: rocaGrande,
                angle: 360,
                duration: 2000,
                repeat: -1
            });
        }
    }

    destruirRocaGrandeConBala(bala, roca) {
        if (bala && bala.active) {
            bala.body.enable = false;
            bala.destroy();
        }
        if (!roca || !roca.active) return;

        roca.vida--;
        roca.setTint(0xff0000); 
        this.time.delayedCall(50, () => { if (roca.active) roca.clearTint(); });

        if (roca.vida <= 0) {
            this.fragmentarRocaGrande(roca);
        }
    }

    destruirRocaGrandeConEspada(espada, roca) {
        if (!roca || !roca.active) return;
        this.fragmentarRocaGrande(roca);
    }

    fragmentarRocaGrande(roca) {
        if (!roca || !roca.active) return;
        if (roca.timerRuptura) roca.timerRuptura.destroy();

        let posX = roca.x;
        let posY = roca.y;
        roca.destroy(); 

        let cantidadFragmentos = 6;
        for (let i = 0; i < cantidadFragmentos; i++) {
            let angulo = (Math.PI * 2 / cantidadFragmentos) * i;
            
            const fragmento = this.rocas1.create(posX, posY, 'roca');
            fragmento.setScale(2); 
            fragmento.body.setSize(8, 8);
            
            let velocidadFragmento = 220;
            fragmento.setVelocity(
                Math.cos(angulo) * velocidadFragmento,
                Math.sin(angulo) * velocidadFragmento
            );
        }
    }

    golpeRoca(player, roca) {
        if (!roca || !roca.active) return;
        roca.destroy();
        this.tocarenemigo();
    }

    // Candado anti-doble golpe instantáneo para los pinchos inferiores
    tocarPinchoFase2(player, pincho) {
        if (this.escudoActivo) {
            this.player.setVelocityY(-340);
            return;
        }
        if (this.dano || this.haciendoDash || this.inmunePorEspada || this.inmunePinchosJefe) return; 

        this.inmunePinchosJefe = true;
        this.dano = true;

        this.tocarenemigo(); 

        this.player.setVelocityY(-380); 

        this.time.delayedCall(1000, () => {
            this.inmunePinchosJefe = false;
        });
    }

    // =========================================================
    // ADMINISTRACIÓN DE DAÑO Y CAMBIOS DE FASE
    // =========================================================
    danarJefe(cantidad) {
        if (!this.jefe || !this.jefe.active) return;

        this.vidaJefe -= cantidad;
        if (this.vidaJefe < 0) this.vidaJefe = 0;

        this.textoVidaJefe.setText('JEFE: ' + this.vidaJefe + ' / 150');

        this.jefe.setTint(0xff0000);
        this.time.delayedCall(100, () => {
            if (this.jefe && this.jefe.active) this.jefe.clearTint();
        });

        if (this.vidaJefe <= 75 && !this.fase2) {
            this.activarFase2();
        }

        if (this.vidaJefe <= 35 && !this.fase3) {
            this.activarFase3();
        }

        if (this.vidaJefe <= 0) {
            this.morirJefe();
        }
    }

    activarFase2() {
        this.fase2 = true;

        if (this.temporizadorRocas1) this.temporizadorRocas1.destroy();
        this.temporizadorRocas1 = this.time.addEvent({
            delay: 300, 
            callback: this.lanzarAtaqueRocas1,
            callbackScope: this,
            loop: true
        });

        if (this.suelo) {
            this.suelo.setVisible(false);
            this.suelo.setCollisionByExclusion([-1], false);
        }
        if (this.capaPlataformas) {
            this.capaPlataformas.setVisible(false);
            this.capaPlataformas.setCollisionByExclusion([-1], false);
        }

        // Generación de los pinchos en la base al activarse la Fase 2
        for (let x = 16; x < 950; x += 32) {
            const pincho = this.pinchosFase2.create(x, 592, 'pinchos');
            pincho.body.setSize(32, 32);
        }
    }

    activarFase3() {
        this.fase3 = true;

        // CORREGIDO: Eliminamos el "this.vida = 3" que te saboteaba las pruebas de vida
        this.actualizarTexturaVida();

        this.cameras.main.flash(400, 255, 0, 0);

        if (this.temporizadorRocas2) this.temporizadorRocas2.destroy();
        this.temporizadorRocas2 = this.time.addEvent({
            delay: 2000, 
            callback: this.lanzarAtaqueRocas2,
            callbackScope: this,
            loop: true
        });
    }

    // ====================================
    // CONCLUSIÓN DEL COMBATE
    // ====================================
    morirJefe() {
        this.jefeActivo = false;

        if (this.temporizadorRocas1) this.temporizadorRocas1.destroy();
        if (this.temporizadorRocas2) this.temporizadorRocas2.destroy();

        this.rocas1.clear(true, true);
        this.rocas2.clear(true, true);
        this.pinchosFase2.clear(true, true);
        this.monedasCurativas.clear(true, true); 

        let musica = this.sound.get('musicaJefe');
        if (musica) {
            this.tweens.add({
                targets: musica,
                volume: 0,
                duration: 2500,
                onComplete: () => {
                    musica.stop();
                }
            });
        }

        this.jefe.setTint(0xffffff);

        this.tweens.add({
            targets: this.jefe,
            alpha: 0,
            duration: 2500,
            angle: 25,
            onComplete: () => {
                this.jefe.destroy();
                this.add.text(
                    this.cameras.main.scrollX + 500,
                    250,
                    'JEFE DERROTADO',
                    { fontSize: '48px', fill: '#00ff00', fontWeight: 'bold' }
                ).setOrigin(0.5);
            }
        });

        this.puntuacion += 10000;
        this.textoPuntuacion.setText('PUNTUACION: ' + this.puntuacion);
    }
}