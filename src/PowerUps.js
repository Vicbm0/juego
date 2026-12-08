const PowerUpsJuego = (() => {
    const LISTA = [
        {
            id: 'salud',
            nombre: 'Corazón de Vida',
            textura: 'pu_salud',
            colorHex: '#ff4d6d',
            colorNum: 0xff4d6d,
            duracionSeg: 0,
            descripcion: 'Restaura +1 corazón de salud. Si ya tienes el máximo (3), suma +500 puntos.'
        },
        {
            id: 'municion',
            nombre: 'Bolitas de Slime',
            textura: 'pu_municion',
            colorHex: '#7bff4f',
            colorNum: 0x7bff4f,
            duracionSeg: 0,
            descripcion: 'Otorga +20 bolitas de slime (munición) para tu ataque a distancia.'
        },
        {
            id: 'escudo',
            nombre: 'Escudo Slime',
            textura: 'pu_escudo',
            colorHex: '#00ffcc',
            colorNum: 0x00ffcc,
            duracionSeg: 6,
            descripcion: 'Crea una barrera protectora por 6s que bloquea daño de enemigos, rocas y pinchos.'
        },
        {
            id: 'furia',
            nombre: 'Furia Guerrera',
            textura: 'pu_furia',
            colorHex: '#ff9f1c',
            colorNum: 0xff9f1c,
            duracionSeg: 8,
            descripcion: 'Duplica (x2) el daño de tu espada y bolitas de slime durante 8s (también al jefe).'
        },
        {
            id: 'velocidad',
            nombre: 'Turbo Slime',
            textura: 'pu_velocidad',
            colorHex: '#5ce1e6',
            colorNum: 0x5ce1e6,
            duracionSeg: 8,
            descripcion: 'Aumenta tu velocidad de movimiento y acelera la recarga del dash durante 8s.'
        },
        {
            id: 'triple',
            nombre: 'Disparo Triple',
            textura: 'pu_triple',
            colorHex: '#b8ff3b',
            colorNum: 0xb8ff3b,
            duracionSeg: 8,
            descripcion: 'Cada disparo lanza 3 bolitas de slime en abanico gastando solo 1 de munición por 8s.'
        }
    ];

    // Cuadrículas pixel art 12x12 (escaladas 2x -> 24x24)
    const SPRITES = {
        pu_salud: {
            paleta: { '.': null, 'K': '#000000', 'R': '#e61938', 'L': '#ff6b81', 'W': '#ffffff', 'D': '#960a22' },
            grid: [
                '..KKK..KKK..',
                '.KLLK..KRRK.',
                'KLWRRKKRRRRK',
                'KLRRRRRRRRRK',
                'KRRRRRRRRRDK',
                'KRRRRRRRRDK.',
                '.KRRRRRRDK..',
                '..KRRRRDK...',
                '...KRRDK....',
                '....KDK.....',
                '.....K......',
                '............'
            ]
        },
        pu_municion: {
            paleta: { '.': null, 'K': '#000000', 'G': '#54d633', 'L': '#a6ff66', 'W': '#eaffd0', 'D': '#1d7a36' },
            grid: [
                '....KKKK....',
                '...KLLLLK...',
                '..KLWWGGGK..',
                '.KLWGGGGGGK.',
                '.KGGGGGGGGK.',
                '.KGGGGGGGDK.',
                '.KGGGGGGDDK.',
                '..KGGGGDDK..',
                '...KDDDDK...',
                '....KKKK....',
                '.KK......KK.',
                'KGGK....KGGK'
            ]
        },
        pu_escudo: {
            paleta: { '.': null, 'K': '#000000', 'C': '#00e6b8', 'L': '#8affea', 'W': '#ffffff', 'D': '#0d7362' },
            grid: [
                '.KKKKKKKKKK.',
                'KLLLLLLLLLLK',
                'KLWWCCCCCCDK',
                'KLWCCCCCCDDK',
                'KCCCCCCCCDDK',
                'KCCCCCCCCDDK',
                '.KCCCCCCDDK.',
                '.KCCCCCCDDK.',
                '..KCCCCDDK..',
                '...KCCDDK...',
                '....KCDK....',
                '.....KK.....'
            ]
        },
        pu_furia: {
            paleta: { '.': null, 'K': '#000000', 'O': '#ff7b00', 'Y': '#ffd166', 'W': '#fff3b0', 'R': '#d62828' },
            grid: [
                '.....KK.....',
                '....KYYK....',
                '...KYWWYK...',
                '..KYYWWYYK..',
                '..KOOYYOOK..',
                '.KROOOOOORK.',
                '.KROYYYYORK.',
                '.KROYWWYORK.',
                '..KROYYORK..',
                '..KRRYYRRK..',
                '...KRRRRK...',
                '....KKKK....'
            ]
        },
        pu_velocidad: {
            paleta: { '.': null, 'K': '#000000', 'B': '#00b4d8', 'L': '#90e0ef', 'W': '#ffffff', 'Y': '#ffd166' },
            grid: [
                '.....KKKKK..',
                '....KLLLLK..',
                '...KLWWLK...',
                '..KLWWLK....',
                '.KBBBBKKKK..',
                'KBBBBYYYYYK.',
                '.KKKKYYYKK..',
                '....KYYK....',
                '...KYYK.....',
                '..KYYK......',
                '..KKK.......',
                '............'
            ]
        },
        pu_triple: {
            paleta: { '.': null, 'K': '#000000', 'G': '#70e000', 'L': '#ccff33', 'W': '#ffffff', 'D': '#007200' },
            grid: [
                '.......KKKK.',
                '......KLWWK.',
                '......KGGDK.',
                '.......KKKK.',
                '.KKKK.......',
                'KLWWK..KKKK.',
                'KGGDK.KLWWK.',
                '.KKKK.KGGDK.',
                '.......KKKK.',
                '....KKKK....',
                '...KLWWK....',
                '...KGGDK....'
            ]
        }
    };

    function registrarTexturas(scene) {
        if (!scene || !scene.textures) return;
        Object.keys(SPRITES).forEach((key) => {
            if (scene.textures.exists(key)) return;
            const def = SPRITES[key];
            const escala = 2;
            const tex = scene.textures.createCanvas(key, 12 * escala, 12 * escala);
            if (!tex) return;
            const ctx = tex.getContext();
            ctx.clearRect(0, 0, 24, 24);
            for (let y = 0; y < 12; y++) {
                const fila = def.grid[y];
                for (let x = 0; x < 12; x++) {
                    const ch = fila[x];
                    const color = def.paleta[ch];
                    if (color) {
                        ctx.fillStyle = color;
                        ctx.fillRect(x * escala, y * escala, escala, escala);
                    }
                }
            }
            tex.refresh();
        });
    }

    function obtenerPorId(id) {
        return LISTA.find((p) => p.id === id) || LISTA[0];
    }

    function elegirAleatorio(scene) {
        const pesos = LISTA.map((p) => {
            let peso = 10;
            if (p.id === 'salud' && scene && scene.vida < 3) peso = 15;
            if (p.id === 'municion' && scene && scene.municion <= 10) peso = 14;
            return { item: p, peso };
        });

        const total = pesos.reduce((acc, el) => acc + el.peso, 0);
        let r = Math.random() * total;
        for (let i = 0; i < pesos.length; i++) {
            r -= pesos[i].peso;
            if (r <= 0) return pesos[i].item;
        }
        return LISTA[0];
    }

    return {
        LISTA,
        registrarTexturas,
        obtenerPorId,
        elegirAleatorio
    };
})();
