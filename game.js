// ================= NEON VORTEX DUEL GAME ENGINE =================

// Color presets matching HSL palettes
const COLOR_PRESETS = {
    cyan: { hex: '#00f3ff', glow: 'rgba(0, 243, 255, 0.5)' },
    blue: { hex: '#0066ff', glow: 'rgba(0, 102, 255, 0.5)' },
    green: { hex: '#39ff14', glow: 'rgba(57, 255, 20, 0.5)' },
    yellow: { hex: '#ffff00', glow: 'rgba(255, 255, 0, 0.5)' },
    magenta: { hex: '#ff007f', glow: 'rgba(255, 0, 127, 0.5)' },
    purple: { hex: '#b026ff', glow: 'rgba(176, 38, 255, 0.5)' },
    orange: { hex: '#ff6c00', glow: 'rgba(255, 108, 0, 0.5)' },
    red: { hex: '#ff003c', glow: 'rgba(255, 0, 60, 0.5)' }
};

// Weapon types configuration
const WEAPONS = {
    PLASMA: { name: 'PLASMA CANNON', fireRate: 350, speed: 12, damage: 15, color: '#ffffff' },
    TRIPLE: { name: 'TRIPLE SHOT', fireRate: 450, speed: 10, damage: 12, color: '#ffff00' },
    RAILGUN: { name: 'HEAVY RAILGUN', fireRate: 1000, speed: 25, damage: 35, color: '#ff3300' },
    LASER: { name: 'BOUNCING LASER', fireRate: 300, speed: 9, damage: 10, color: '#00ff88', bounces: 2 }
};

// Powerup types configuration
const POWERUPS = {
    SHIELD: { name: 'SHIELD', color: '#00ffaa', symbol: '🛡️' },
    TRIPLE: { name: 'TRIPLE SHOT', color: '#ffff00', symbol: '💥' },
    RAILGUN: { name: 'HEAVY RAILGUN', color: '#ff3300', symbol: '⚡' },
    LASER: { name: 'BOUNCING LASER', color: '#00ff88', symbol: '🌀' },
    REPAIR: { name: 'HP REPAIR', color: '#ff0055', symbol: '❤️' }
};

// ================= PROCEDURAL AUDIO SYSTEM =================
class AudioEngine {
    constructor() {
        this.ctx = null;
        this.masterVolume = null;
        this.isMuted = false;
        this.isMusicEnabled = true;
        this.synthLoopInterval = null;
        this.seqStep = 0;
        this.bassSeq = [55, 55, 65.41, 65.41, 73.42, 73.42, 98, 87.31]; // A1, C2, D2, G2, F2 frequencies
    }

    init() {
        if (this.ctx) return;
        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioContextClass();
            this.masterVolume = this.ctx.createGain();
            this.masterVolume.gain.setValueAtTime(0.3, this.ctx.currentTime);
            this.masterVolume.connect(this.ctx.destination);
            
            if (this.isMusicEnabled) {
                this.startMusic();
            }
        } catch (e) {
            console.warn("Web Audio API not supported or blocked", e);
        }
    }

    resume() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    toggleMute(forceState = null) {
        this.isMuted = forceState !== null ? forceState : !this.isMuted;
        if (this.masterVolume) {
            this.masterVolume.gain.setValueAtTime(this.isMuted ? 0 : 0.3, this.ctx.currentTime);
        }
        return this.isMuted;
    }

    toggleMusic(forceState = null) {
        this.isMusicEnabled = forceState !== null ? forceState : !this.isMusicEnabled;
        if (this.isMusicEnabled) {
            this.startMusic();
        } else {
            this.stopMusic();
        }
        return this.isMusicEnabled;
    }

    // Play synthesized sound effects
    playShoot() {
        if (!this.ctx || this.isMuted) return;
        this.resume();
        
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.connect(gain);
        gain.connect(this.masterVolume);
        
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(800, this.ctx.currentTime);
        // Frequency sweep down (retro pew-pew)
        osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.15);
        
        gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);
        
        osc.start();
        osc.stop(this.ctx.currentTime + 0.16);
    }

    playRailgun() {
        if (!this.ctx || this.isMuted) return;
        this.resume();

        const osc = this.ctx.createOscillator();
        const noise = this.createNoiseNode();
        const gain = this.ctx.createGain();
        const noiseGain = this.ctx.createGain();

        osc.connect(gain);
        gain.connect(this.masterVolume);

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1200, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(80, this.ctx.currentTime + 0.4);

        gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.4);

        if (noise) {
            noise.connect(noiseGain);
            noiseGain.connect(this.masterVolume);
            noiseGain.gain.setValueAtTime(0.15, this.ctx.currentTime);
            noiseGain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.35);
            noise.start();
            noise.stop(this.ctx.currentTime + 0.4);
        }

        osc.start();
        osc.stop(this.ctx.currentTime + 0.4);
    }

    playHit() {
        if (!this.ctx || this.isMuted) return;
        this.resume();
        
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.connect(gain);
        gain.connect(this.masterVolume);
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, this.ctx.currentTime);
        osc.frequency.setValueAtTime(300, this.ctx.currentTime + 0.05);
        
        gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.08);
        
        osc.start();
        osc.stop(this.ctx.currentTime + 0.09);
    }

    playShieldHit() {
        if (!this.ctx || this.isMuted) return;
        this.resume();

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.connect(gain);
        gain.connect(this.masterVolume);

        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(600, this.ctx.currentTime + 0.12);

        gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.12);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.12);
    }

    playPowerup() {
        if (!this.ctx || this.isMuted) return;
        this.resume();
        
        const now = this.ctx.currentTime;
        // Simple arpeggio
        const freqs = [330, 440, 550, 660];
        
        freqs.forEach((f, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            
            osc.connect(gain);
            gain.connect(this.masterVolume);
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, now + i * 0.06);
            
            gain.gain.setValueAtTime(0, now);
            gain.gain.setValueAtTime(0.1, now + i * 0.06);
            gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.06 + 0.1);
            
            osc.start(now + i * 0.06);
            osc.stop(now + i * 0.06 + 0.12);
        });
    }

    playExplosion() {
        if (!this.ctx || this.isMuted) return;
        this.resume();
        
        const now = this.ctx.currentTime;
        const noise = this.createNoiseNode();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(400, now);
        filter.frequency.exponentialRampToValueAtTime(10, now + 0.8);
        
        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.8);
        
        if (noise) {
            noise.connect(filter);
            filter.connect(gain);
            gain.connect(this.masterVolume);
            
            noise.start(now);
            noise.stop(now + 0.8);
        }
        
        // Add a low-frequency rumble
        const osc = this.ctx.createOscillator();
        const oscGain = this.ctx.createGain();
        osc.connect(oscGain);
        oscGain.connect(this.masterVolume);
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(90, now);
        osc.frequency.linearRampToValueAtTime(10, now + 0.6);
        
        oscGain.gain.setValueAtTime(0.3, now);
        oscGain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);
        
        osc.start(now);
        osc.stop(now + 0.6);
    }

    playRoundWon() {
        if (!this.ctx || this.isMuted) return;
        this.resume();
        
        const now = this.ctx.currentTime;
        const melody = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5
        
        melody.forEach((f, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            
            osc.connect(gain);
            gain.connect(this.masterVolume);
            
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(f, now + i * 0.1);
            
            gain.gain.setValueAtTime(0, now);
            gain.gain.setValueAtTime(0.12, now + i * 0.1);
            gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.1 + 0.25);
            
            osc.start(now + i * 0.1);
            osc.stop(now + i * 0.1 + 0.3);
        });
    }

    // Noise buffer generator for explosions
    createNoiseNode() {
        if (!this.ctx) return null;
        const bufferSize = this.ctx.sampleRate * 1.5;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        return noise;
    }

    // Procedural background music engine
    startMusic() {
        this.stopMusic();
        if (!this.ctx || this.isMuted) return;

        this.synthLoopInterval = setInterval(() => {
            if (!this.ctx || this.isMuted || !this.isMusicEnabled) return;
            
            const now = this.ctx.currentTime;
            
            // 1. Play deep synth bass note on every step
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const filter = this.ctx.createBiquadFilter();
            
            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.masterVolume);
            
            // Basic cyber-sequence
            const baseFreq = this.bassSeq[this.seqStep % this.bassSeq.length];
            osc.frequency.setValueAtTime(baseFreq, now);
            osc.type = 'sawtooth';
            
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(150, now);
            filter.frequency.exponentialRampToValueAtTime(450, now + 0.05);
            filter.frequency.exponentialRampToValueAtTime(120, now + 0.15);
            
            gain.gain.setValueAtTime(0.07, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
            
            osc.start(now);
            osc.stop(now + 0.25);
            
            // 2. Simple hi-hat metallic sizzle on every off-beat (every 2nd step)
            if (this.seqStep % 2 === 1) {
                const hatOsc = this.ctx.createOscillator();
                const hatGain = this.ctx.createGain();
                const hatFilter = this.ctx.createBiquadFilter();
                
                hatOsc.connect(hatFilter);
                hatFilter.connect(hatGain);
                hatGain.connect(this.masterVolume);
                
                hatOsc.type = 'square';
                hatOsc.frequency.setValueAtTime(8000, now);
                
                hatFilter.type = 'highpass';
                hatFilter.frequency.setValueAtTime(7000, now);
                
                hatGain.gain.setValueAtTime(0.015, now);
                hatGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
                
                hatOsc.start(now);
                hatOsc.stop(now + 0.05);
            }
            
            this.seqStep++;
        }, 180); // ~166 BPM
    }

    stopMusic() {
        if (this.synthLoopInterval) {
            clearInterval(this.synthLoopInterval);
            this.synthLoopInterval = null;
        }
    }
}

const audio = new AudioEngine();

// ================= PARTICLE ENGINE =================
class Particle {
    constructor(x, y, vx, vy, color, size, life, decay, type = 'spark') {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.color = color;
        this.size = size;
        this.alpha = 1;
        this.life = life; // initial duration
        this.decay = decay; // alpha loss per frame
        this.type = type; // spark, dust, ring
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.alpha -= this.decay;
        if (this.type === 'ring') {
            this.size += 0.8;
        } else {
            this.size *= 0.98;
        }
        return this.alpha > 0;
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.shadowBlur = this.type === 'ring' ? 12 : 6;
        ctx.shadowColor = this.color;
        ctx.fillStyle = this.color;
        ctx.strokeStyle = this.color;
        
        if (this.type === 'ring') {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.lineWidth = 2;
            ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
}

// ================= WEAPON BULLET =================
class Bullet {
    constructor(x, y, angle, speed, damage, owner, color, weaponType) {
        this.x = x;
        this.y = y;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.angle = angle;
        this.damage = damage;
        this.owner = owner; // reference to Player
        this.color = color;
        this.weaponType = weaponType;
        
        this.size = weaponType === 'RAILGUN' ? 6 : 3;
        this.life = weaponType === 'RAILGUN' ? 40 : 120; // railgun bullet decays quickly but acts like a super-fast tracer
        this.bouncesLeft = weaponType === 'LASER' ? 2 : 0;
        
        // Spawn small muzzle flash particles
        for (let i = 0; i < 5; i++) {
            const pAngle = angle + (Math.random() - 0.5) * 0.4;
            const pSpeed = Math.random() * 4 + 2;
            particles.push(new Particle(
                x, y, 
                Math.cos(pAngle) * pSpeed, Math.sin(pAngle) * pSpeed, 
                color, Math.random() * 3 + 2, 1, Math.random() * 0.04 + 0.04
            ));
        }
    }

    update(width, height, obstacles) {
        this.x += this.vx;
        this.y += this.vy;
        this.life--;

        // Tail particles
        if (Math.random() < 0.4) {
            particles.push(new Particle(
                this.x, this.y, 
                -this.vx * 0.1, -this.vy * 0.1, 
                this.color, this.size * 0.6, 0.6, 0.08
            ));
        }

        // Check bounce or border wrap/destruct
        let collided = false;
        
        // Borders check
        if (this.x < 0 || this.x > width || this.y < 0 || this.y > height) {
            if (this.bouncesLeft > 0) {
                if (this.x < 0) { this.x = 0; this.vx *= -1; }
                else if (this.x > width) { this.x = width; this.vx *= -1; }
                if (this.y < 0) { this.y = 0; this.vy *= -1; }
                else if (this.y > height) { this.y = height; this.vy *= -1; }
                this.bouncesLeft--;
                this.angle = Math.atan2(this.vy, this.vx);
                audio.playHit();
            } else {
                collided = true;
            }
        }

        // Obstacles check
        if (!collided) {
            for (let obs of obstacles) {
                const dist = Math.hypot(this.x - obs.x, this.y - obs.y);
                if (dist < obs.r) {
                    if (this.bouncesLeft > 0) {
                        // Reflect off circular asteroid
                        const normalX = (this.x - obs.x) / dist;
                        const normalY = (this.y - obs.y) / dist;
                        const dot = this.vx * normalX + this.vy * normalY;
                        this.vx -= 2 * dot * normalX;
                        this.vy -= 2 * dot * normalY;
                        this.x += this.vx; // step out of collider
                        this.y += this.vy;
                        this.bouncesLeft--;
                        audio.playHit();
                    } else {
                        collided = true;
                        // Damage obstacle if it can be damaged
                        if (obs.takeDamage) obs.takeDamage(this.damage);
                    }
                    break;
                }
            }
        }

        if (collided || this.life <= 0) {
            // Hit particles
            for (let i = 0; i < 6; i++) {
                const pAngle = Math.random() * Math.PI * 2;
                const pSpeed = Math.random() * 3 + 1;
                particles.push(new Particle(
                    this.x, this.y, 
                    Math.cos(pAngle) * pSpeed, Math.sin(pAngle) * pSpeed, 
                    this.color, Math.random() * 2 + 1, 0.8, 0.05
                ));
            }
            return false;
        }

        return true;
    }

    draw(ctx) {
        ctx.save();
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.fillStyle = this.color;
        
        ctx.beginPath();
        if (this.weaponType === 'RAILGUN') {
            // Draw a long light beam tracer
            const length = 40;
            const backX = this.x - Math.cos(this.angle) * length;
            const backY = this.y - Math.sin(this.angle) * length;
            const grad = ctx.createLinearGradient(backX, backY, this.x, this.y);
            grad.addColorStop(0, 'transparent');
            grad.addColorStop(1, this.color);
            ctx.strokeStyle = grad;
            ctx.lineWidth = this.size;
            ctx.beginPath();
            ctx.moveTo(backX, backY);
            ctx.lineTo(this.x, this.y);
            ctx.stroke();
        } else {
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
}

// ================= ASTEROID/OBSTACLE HAZARD =================
class Asteroid {
    constructor(x, y, r) {
        this.x = x;
        this.y = y;
        this.r = r;
        this.maxHp = r * 1.5;
        this.hp = this.maxHp;
        this.rotation = Math.random() * Math.PI * 2;
        this.rotSpeed = (Math.random() - 0.5) * 0.015;
        
        // Generate a jagged polygon shape
        this.points = [];
        const numPoints = Math.floor(Math.random() * 5) + 8;
        for (let i = 0; i < numPoints; i++) {
            const angle = (i / numPoints) * Math.PI * 2;
            const offset = (Math.random() - 0.5) * (r * 0.3);
            this.points.push({
                x: Math.cos(angle) * (r + offset),
                y: Math.sin(angle) * (r + offset)
            });
        }
    }

    takeDamage(amount) {
        this.hp -= amount;
        audio.playHit();
        
        // Hit spark particles
        for (let i = 0; i < 4; i++) {
            const pAngle = Math.random() * Math.PI * 2;
            const pSpeed = Math.random() * 2 + 1;
            particles.push(new Particle(
                this.x + (Math.random() - 0.5) * this.r * 0.5,
                this.y + (Math.random() - 0.5) * this.r * 0.5,
                Math.cos(pAngle) * pSpeed, Math.sin(pAngle) * pSpeed,
                '#8b9bb4', Math.random() * 3 + 1, 0.7, 0.05
            ));
        }
    }

    update() {
        this.rotation += this.rotSpeed;
        return this.hp > 0;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        
        // Glowing damage indicator (gets more red-purple as it dies)
        const ratio = this.hp / this.maxHp;
        ctx.shadowBlur = 8;
        ctx.shadowColor = `rgba(${255 * (1 - ratio)}, ${100 * ratio + 30}, 200, 0.2)`;
        ctx.strokeStyle = `rgba(${130 + 125 * (1 - ratio)}, ${150 * ratio + 50}, 255, 0.7)`;
        ctx.lineWidth = 2.5;
        
        // Dark metallic center fill
        ctx.fillStyle = 'rgba(10, 12, 26, 0.85)';
        
        ctx.beginPath();
        ctx.moveTo(this.points[0].x, this.points[0].y);
        for (let i = 1; i < this.points.length; i++) {
            ctx.lineTo(this.points[i].x, this.points[i].y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        ctx.restore();
    }
}

// ================= POWERUP ENTITY =================
class Powerup {
    constructor(x, y, typeKey) {
        this.x = x;
        this.y = y;
        this.typeKey = typeKey;
        this.config = POWERUPS[typeKey];
        this.r = 16;
        this.pulse = 0;
        this.life = 600; // Despawns after 10 seconds if unclaimed
    }

    update() {
        this.pulse += 0.05;
        this.life--;
        return this.life > 0;
    }

    draw(ctx) {
        ctx.save();
        const pulseR = this.r + Math.sin(this.pulse) * 3;
        
        // Outer glowing ring
        ctx.shadowBlur = 15;
        ctx.shadowColor = this.config.color;
        ctx.strokeStyle = this.config.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(this.x, this.y, pulseR, 0, Math.PI * 2);
        ctx.stroke();
        
        // Semi-transparent center fill
        ctx.fillStyle = 'rgba(7, 9, 19, 0.8)';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r - 2, 0, Math.PI * 2);
        ctx.fill();

        // Draw HUD symbol text in center
        ctx.fillStyle = '#ffffff';
        ctx.font = '12px var(--font-body)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.config.symbol, this.x, this.y);
        
        ctx.restore();
    }
}

// ================= PLAYER SHIP CLASS =================
class Player {
    constructor(id, x, y, angle, colorHex, glowHex, controls) {
        this.id = id;
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.vx = 0;
        this.vy = 0;
        this.r = 15;
        
        this.colorHex = colorHex;
        this.glowHex = glowHex;
        this.controls = controls; // keys map
        
        this.maxHp = 100;
        this.hp = 100;
        this.shield = 0;
        this.maxShield = 50;
        
        this.weapon = 'PLASMA';
        this.weaponAmmo = 0; // Infinite for PLASMA
        this.lastShotTime = 0;
        
        // Ship control flags
        this.keysPressed = {
            forward: false,
            left: false,
            right: false,
            shoot: false
        };
        
        // Stats
        this.shotsFired = 0;
        this.shotsHit = 0;
        this.powerupsCollected = 0;
        this.roundsWon = 0;
    }

    reset(x, y, angle) {
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.vx = 0;
        this.vy = 0;
        this.hp = this.maxHp;
        this.shield = 0;
        this.weapon = 'PLASMA';
        this.weaponAmmo = 0;
        this.keysPressed = { forward: false, left: false, right: false, shoot: false };
    }

    takeDamage(amount) {
        let actualDamage = amount;
        
        if (this.shield > 0) {
            audio.playShieldHit();
            this.shield -= amount;
            if (this.shield < 0) {
                actualDamage = Math.abs(this.shield);
                this.shield = 0;
            } else {
                actualDamage = 0;
            }
            // Spawn shield ripple particles
            for (let i = 0; i < 8; i++) {
                const pAngle = Math.random() * Math.PI * 2;
                particles.push(new Particle(
                    this.x, this.y, 
                    Math.cos(pAngle) * 3, Math.sin(pAngle) * 3, 
                    '#00ffaa', Math.random() * 3 + 2, 0.7, 0.06
                ));
            }
        }
        
        if (actualDamage > 0) {
            audio.playHit();
            this.hp = Math.max(0, this.hp - actualDamage);
            triggerScreenShake();
            
            // Red ship spark particles
            for (let i = 0; i < 10; i++) {
                const pAngle = Math.random() * Math.PI * 2;
                const pSpeed = Math.random() * 4 + 1;
                particles.push(new Particle(
                    this.x, this.y, 
                    Math.cos(pAngle) * pSpeed, Math.sin(pAngle) * pSpeed, 
                    '#ff003c', Math.random() * 3 + 1, 0.8, 0.05
                ));
            }
        }

        // Update HTML HUD
        this.updateHUD();
    }

    addShield(amount) {
        this.shield = Math.min(this.maxShield, this.shield + amount);
        this.updateHUD();
        // Shield charge ring particle
        particles.push(new Particle(this.x, this.y, 0, 0, '#00ffaa', 5, 1, 0.04, 'ring'));
    }

    repair(amount) {
        this.hp = Math.min(this.maxHp, this.hp + amount);
        this.updateHUD();
        // Heal ring particle
        particles.push(new Particle(this.x, this.y, 0, 0, '#ff0055', 5, 1, 0.04, 'ring'));
    }

    collectPowerup(powerupKey) {
        this.powerupsCollected++;
        audio.playPowerup();
        
        if (powerupKey === 'SHIELD') {
            this.addShield(50);
        } else if (powerupKey === 'REPAIR') {
            this.repair(30);
        } else {
            // Weapon powerup
            this.weapon = powerupKey;
            this.weaponAmmo = powerupKey === 'RAILGUN' ? 5 : (powerupKey === 'TRIPLE' ? 15 : 20); // Ammo caps
            this.updateHUD();
        }

        // Text indicator
        textOverlays.push(new TextOverlay(
            this.x, this.y - 30, 
            POWERUPS[powerupKey].name, 
            POWERUPS[powerupKey].color
        ));
    }

    fire() {
        const now = Date.now();
        const weapConfig = WEAPONS[this.weapon];
        
        if (now - this.lastShotTime >= weapConfig.fireRate) {
            this.lastShotTime = now;
            this.shotsFired++;
            
            const muzzleDist = this.r + 5;
            const muzzleX = this.x + Math.cos(this.angle) * muzzleDist;
            const muzzleY = this.y + Math.sin(this.angle) * muzzleDist;

            // Recoil
            const recoilForce = this.weapon === 'RAILGUN' ? 2.5 : 0.6;
            this.vx -= Math.cos(this.angle) * recoilForce;
            this.vy -= Math.sin(this.angle) * recoilForce;

            // Sound
            if (this.weapon === 'RAILGUN') {
                audio.playRailgun();
            } else {
                audio.playShoot();
            }

            // Shoot logic based on weapon config
            if (this.weapon === 'TRIPLE') {
                const spread = 0.25; // radians
                bullets.push(new Bullet(muzzleX, muzzleY, this.angle, weapConfig.speed, weapConfig.damage, this, this.colorHex, 'TRIPLE'));
                bullets.push(new Bullet(muzzleX, muzzleY, this.angle - spread, weapConfig.speed, weapConfig.damage, this, this.colorHex, 'TRIPLE'));
                bullets.push(new Bullet(muzzleX, muzzleY, this.angle + spread, weapConfig.speed, weapConfig.damage, this, this.colorHex, 'TRIPLE'));
            } else {
                bullets.push(new Bullet(muzzleX, muzzleY, this.angle, weapConfig.speed, weapConfig.damage, this, this.colorHex, this.weapon));
            }

            // Decrement Ammo
            if (this.weapon !== 'PLASMA') {
                this.weaponAmmo--;
                if (this.weaponAmmo <= 0) {
                    this.weapon = 'PLASMA';
                }
            }

            this.updateHUD();
        }
    }

    update(width, height, obstacles, gravitationalCenter) {
        // Rotation
        const rotSpeed = 0.06;
        if (this.keysPressed.left) this.angle -= rotSpeed;
        if (this.keysPressed.right) this.angle += rotSpeed;

        // Thrust acceleration
        if (this.keysPressed.forward) {
            const acc = 0.15;
            this.vx += Math.cos(this.angle) * acc;
            this.vy += Math.sin(this.angle) * acc;

            // Emit rocket thruster particles
            if (Math.random() < 0.7) {
                const backAngle = this.angle + Math.PI + (Math.random() - 0.5) * 0.5;
                const backX = this.x - Math.cos(this.angle) * this.r;
                const backY = this.y - Math.sin(this.angle) * this.r;
                particles.push(new Particle(
                    backX, backY, 
                    Math.cos(backAngle) * 3 + this.vx, Math.sin(backAngle) * 3 + this.vy, 
                    this.colorHex, Math.random() * 4 + 2, 0.9, 0.08
                ));
            }
        }

        // Friction / damping
        this.vx *= 0.975;
        this.vy *= 0.975;

        // Gravity pull if Vortex is active
        if (gravitationalCenter) {
            const dx = gravitationalCenter.x - this.x;
            const dy = gravitationalCenter.y - this.y;
            const dist = Math.hypot(dx, dy);
            
            if (dist < 400 && dist > 20) {
                // Pull force inversely proportional to distance squared
                const pullStrength = 80 / (dist); 
                this.vx += (dx / dist) * pullStrength * 0.1;
                this.vy += (dy / dist) * pullStrength * 0.1;
            }
        }

        // Update positions
        this.x += this.vx;
        this.y += this.vy;

        // Wall collisions
        const margin = this.r;
        if (this.x < margin) { this.x = margin; this.vx *= -0.5; }
        if (this.x > width - margin) { this.x = width - margin; this.vx *= -0.5; }
        if (this.y < margin) { this.y = margin; this.vy *= -0.5; }
        if (this.y > height - margin) { this.y = height - margin; this.vy *= -0.5; }

        // Obstacles collision
        for (let obs of obstacles) {
            const dx = this.x - obs.x;
            const dy = this.y - obs.y;
            const dist = Math.hypot(dx, dy);
            const minDist = this.r + obs.r;
            
            if (dist < minDist) {
                // Bounce off obstacle
                const nx = dx / dist; // normal
                const ny = dy / dist;
                
                // Repel ship slightly
                this.x = obs.x + nx * minDist;
                this.y = obs.y + ny * minDist;
                
                // Reflect velocity
                const dot = this.vx * nx + this.vy * ny;
                this.vx -= 1.5 * dot * nx;
                this.vy -= 1.5 * dot * ny;
                
                // Damage ship if speed was high
                const collisionSpeed = Math.abs(dot);
                if (collisionSpeed > 2.5) {
                    this.takeDamage(Math.floor(collisionSpeed * 3));
                }
            }
        }

        // Auto Fire if holding down key
        if (this.keysPressed.shoot) {
            this.fire();
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        // Neon Glow effect
        ctx.shadowBlur = 15;
        ctx.shadowColor = this.colorHex;

        // Shield glowing overlay ring
        if (this.shield > 0) {
            ctx.strokeStyle = '#00ffaa';
            ctx.shadowColor = '#00ffaa';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(0, 0, this.r + 8 + Math.sin(Date.now() * 0.01) * 2, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Draw glowing vector ship
        ctx.strokeStyle = this.colorHex;
        ctx.lineWidth = 2.5;
        ctx.fillStyle = 'rgba(7, 9, 19, 0.9)'; // Dark center fill
        
        ctx.beginPath();
        ctx.moveTo(this.r, 0); // nose tip
        ctx.lineTo(-this.r * 0.8, this.r * 0.7); // back right
        ctx.lineTo(-this.r * 0.4, 0); // center indentation
        ctx.lineTo(-this.r * 0.8, -this.r * 0.7); // back left
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Small cockpit light
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(this.r * 0.1, 0, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    updateHUD() {
        const pre = this.id === 1 ? 'p1' : 'p2';
        
        // Update HP fill width
        const hpFill = document.getElementById(`${pre}-hp-fill`);
        if (hpFill) hpFill.style.width = `${Math.max(0, this.hp)}%`;
        
        // Update Shield fill width
        const shdFill = document.getElementById(`${pre}-shield-fill`);
        if (shdFill) shdFill.style.width = `${(this.shield / this.maxShield) * 100}%`;
        
        // Update active weapon text
        const weapText = document.getElementById(`${pre}-active-weapon`);
        if (weapText) {
            const weapName = WEAPONS[this.weapon].name;
            const ammoIndicator = this.weapon !== 'PLASMA' ? ` [${this.weaponAmmo}]` : '';
            weapText.textContent = weapName + ammoIndicator;
        }
    }
}

// ================= FLOATING TEXT OVERLAYS =================
class TextOverlay {
    constructor(x, y, text, color) {
        this.x = x;
        this.y = y;
        this.text = text;
        this.color = color;
        this.alpha = 1;
        this.vy = -0.8;
    }

    update() {
        this.y += this.vy;
        this.alpha -= 0.025;
        return this.alpha > 0;
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.font = '700 12px var(--font-header)';
        ctx.fillStyle = this.color;
        ctx.textAlign = 'center';
        ctx.shadowBlur = 6;
        ctx.shadowColor = this.color;
        ctx.fillText(this.text, this.x, this.y);
        ctx.restore();
    }
}

// ================= GLOBAL STATE VARIABLES =================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const container = document.getElementById('canvas-container');

// Virtual arena resolution (maintains aspect ratio on resize)
const GAME_WIDTH = 1200;
const GAME_HEIGHT = 700;

let player1 = null;
let player2 = null;
let bullets = [];
let particles = [];
let obstacles = [];
let powerups = [];
let textOverlays = [];

let gameActive = false;
let gamePaused = false;
let isGameOver = false;

let screenShakeFrames = 0;
let matchScoreLimit = 5;
let arenaStyle = 'hazards'; // clean, hazards, vortex
let spawnPowerupTimer = 180; // frames
let gameMode = 'vs-cpu';

// ================= INPUT EVENT LISTENER BINDINGS =================
const activeKeys = {};

function initInputListeners() {
    window.addEventListener('keydown', e => {
        // Prevent default scrolling for game keys
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
            e.preventDefault();
        }
        activeKeys[e.code] = true;
        updatePlayerKeyStates();
    });

    window.addEventListener('keyup', e => {
        activeKeys[e.code] = false;
        updatePlayerKeyStates();
    });
}

function updatePlayerKeyStates() {
    if (!gameActive || gamePaused || isGameOver) return;

    // Player 1 controls
    if (player1) {
        player1.keysPressed.forward = activeKeys['KeyW'] || false;
        player1.keysPressed.left = activeKeys['KeyA'] || false;
        player1.keysPressed.right = activeKeys['KeyD'] || false;
        player1.keysPressed.shoot = activeKeys['Space'] || false;
    }

    // Player 2 controls
    if (player2) {
        if (gameMode === 'vs-player') {
            player2.keysPressed.forward = activeKeys['ArrowUp'] || false;
            player2.keysPressed.left = activeKeys['ArrowLeft'] || false;
            player2.keysPressed.right = activeKeys['ArrowRight'] || false;
            player2.keysPressed.shoot = activeKeys['Enter'] || false;
        } else {
            // CPU keys are handled by AI loop, clear manual key press mappings
        }
    }
}

// ================= SCREEN SHAKE =================
function triggerScreenShake() {
    screenShakeFrames = 12;
    container.classList.add('shake-effect');
    setTimeout(() => {
        container.classList.remove('shake-effect');
    }, 200);
}

// ================= LOBBY & SETUP LOGIC =================
function setupLobbyColorPickers() {
    document.querySelectorAll('.card-p1 .color-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.card-p1 .color-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const colorName = btn.dataset.color;
            const preset = COLOR_PRESETS[colorName];
            document.documentElement.style.setProperty('--p1-color', preset.hex);
            document.documentElement.style.setProperty('--p1-glow', preset.glow);
            
            // Add sound effect
            audio.init();
            audio.playHit();
        });
    });

    document.querySelectorAll('.card-p2 .color-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.card-p2 .color-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const colorName = btn.dataset.color;
            const preset = COLOR_PRESETS[colorName];
            document.documentElement.style.setProperty('--p2-color', preset.hex);
            document.documentElement.style.setProperty('--p2-glow', preset.glow);
            
            // Add sound effect
            audio.init();
            audio.playHit();
        });
    });
}

function resizeCanvas() {
    const parentWidth = container.clientWidth;
    const parentHeight = container.clientHeight;
    
    // Scale fitting aspect ratio of virtual canvas 1200x700
    const ratio = GAME_WIDTH / GAME_HEIGHT;
    
    let w = parentWidth;
    let h = parentWidth / ratio;
    
    if (h > parentHeight) {
        h = parentHeight;
        w = parentHeight * ratio;
    }
    
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    
    // Physical drawing dimensions match virtual coordinates to avoid blurred pixels
    canvas.width = GAME_WIDTH;
    canvas.height = GAME_HEIGHT;
}

// Trigger initial scaling
window.addEventListener('resize', resizeCanvas);

// ================= GAMEPLAY SCENE HANDLERS =================
function initGame() {
    audio.init();
    
    // Read selections
    const scoreVal = parseInt(document.getElementById('score-limit').value);
    matchScoreLimit = isNaN(scoreVal) ? 5 : scoreVal;
    arenaStyle = document.getElementById('arena-style').value;
    
    const modeSelect = document.getElementById('game-mode');
    gameMode = modeSelect ? modeSelect.value : 'vs-cpu';
    
    // Audio toggles from settings lobby
    const soundOn = document.getElementById('sound-toggle').checked;
    audio.toggleMute(!soundOn);
    
    const musicOn = document.getElementById('music-toggle').checked;
    audio.toggleMusic(musicOn);
    
    // Set custom names
    const p1NameInput = document.getElementById('p1-name').value.trim() || 'Cyber Hunter';
    let p2NameInput = document.getElementById('p2-name').value.trim() || 'Neon Phantom';
    
    if (gameMode === 'vs-cpu') {
        p2NameInput = 'CPU Drone';
    }
    
    document.getElementById('hud-p1-name').textContent = p1NameInput;
    document.getElementById('hud-p2-name').textContent = p2NameInput;
    
    document.getElementById('stats-p1-header').textContent = p1NameInput;
    document.getElementById('stats-p2-header').textContent = p2NameInput;

    // Get Active Colors
    const p1ColorBtn = document.querySelector('.card-p1 .color-btn.active');
    const p2ColorBtn = document.querySelector('.card-p2 .color-btn.active');
    const p1Preset = COLOR_PRESETS[p1ColorBtn.dataset.color];
    const p2Preset = COLOR_PRESETS[p2ColorBtn.dataset.color];

    // Create player entities
    player1 = new Player(1, 150, GAME_HEIGHT / 2, 0, p1Preset.hex, p1Preset.glow);
    player2 = new Player(2, GAME_WIDTH - 150, GAME_HEIGHT / 2, Math.PI, p2Preset.hex, p2Preset.glow);

    // Initial scores setup
    player1.roundsWon = 0;
    player2.roundsWon = 0;
    updateScoresDisplay();

    // Prepare hazards
    initRoundEntities();

    // Reset loop states
    gameActive = true;
    gamePaused = false;
    isGameOver = false;
    
    document.getElementById('menu-screen').classList.remove('active');
    document.getElementById('game-screen').classList.add('active');
    
    resizeCanvas();
    
    // Start Game Loop if not already running
    if (animationFrameId === null) {
        lastTime = performance.now();
        gameLoop(lastTime);
    }
}

function initRoundEntities() {
    bullets = [];
    particles = [];
    powerups = [];
    textOverlays = [];
    obstacles = [];
    spawnPowerupTimer = 120; // reset spawning clock

    // Generate arena-specific environments
    if (arenaStyle === 'hazards') {
        // Place circular asteroid hazards in static points
        obstacles.push(new Asteroid(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 120, 50));
        obstacles.push(new Asteroid(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 120, 50));
        obstacles.push(new Asteroid(GAME_WIDTH / 4, GAME_HEIGHT / 2, 35));
        obstacles.push(new Asteroid(GAME_WIDTH * 0.75, GAME_HEIGHT / 2, 35));
    } else if (arenaStyle === 'vortex') {
        // Central black hole vortex (no solid asteroid obstacles, but gravitational center will be added)
        // Add tiny orbiting dust rings to visualize flow
        for (let i = 0; i < 40; i++) {
            const rad = Math.random() * 200 + 40;
            const a = Math.random() * Math.PI * 2;
            particles.push(new Particle(
                GAME_WIDTH / 2 + Math.cos(a) * rad,
                GAME_HEIGHT / 2 + Math.sin(a) * rad,
                -Math.sin(a) * 1.5, Math.cos(a) * 1.5,
                '#b026ff', Math.random() * 2 + 1, 0.9, Math.random() * 0.005, 'dust'
            ));
        }
    }
}

function updateScoresDisplay() {
    document.getElementById('p1-score').textContent = player1.roundsWon;
    document.getElementById('p2-score').textContent = player2.roundsWon;
    
    // Match HUD indicator
    const limitLabel = matchScoreLimit === 999 ? 'PRACTICE' : `FIRST TO ${matchScoreLimit}`;
    document.getElementById('match-status-text').textContent = `SCORE: ${player1.roundsWon} - ${player2.roundsWon} (${limitLabel})`;
}

// Spawns powerups dynamically
function handlePowerupSpawning() {
    spawnPowerupTimer--;
    if (spawnPowerupTimer <= 0) {
        spawnPowerupTimer = Math.random() * 250 + 250; // Every 4-8 seconds
        
        // Spawn coordinates away from borders and players
        let px, py;
        let valid = false;
        
        while (!valid) {
            px = Math.random() * (GAME_WIDTH - 200) + 100;
            py = Math.random() * (GAME_HEIGHT - 160) + 80;
            
            // Check distance from players
            const d1 = Math.hypot(px - player1.x, py - player1.y);
            const d2 = Math.hypot(px - player2.x, py - player2.y);
            
            // Check distance from hazards
            let tooCloseToHazard = false;
            for (let obs of obstacles) {
                if (Math.hypot(px - obs.x, py - obs.y) < obs.r + 30) {
                    tooCloseToHazard = true;
                }
            }

            if (d1 > 100 && d2 > 100 && !tooCloseToHazard) {
                valid = true;
            }
        }
        
        // Decide type
        const keys = Object.keys(POWERUPS);
        const randomKey = keys[Math.floor(Math.random() * keys.length)];
        
        powerups.push(new Powerup(px, py, randomKey));
    }
}

// Start next round setup
function startNextRound() {
    player1.reset(150, GAME_HEIGHT / 2, 0);
    player2.reset(GAME_WIDTH - 150, GAME_HEIGHT / 2, Math.PI);
    
    player1.updateHUD();
    player2.updateHUD();
    
    initRoundEntities();
    
    gamePaused = false;
    document.getElementById('pause-overlay').classList.remove('active');
    triggerScreenShake();
}

// End single round
function endRound(winner) {
    winner.roundsWon++;
    updateScoresDisplay();
    audio.playRoundWon();

    // Check if match is finished
    if (matchScoreLimit !== 999 && (player1.roundsWon >= matchScoreLimit || player2.roundsWon >= matchScoreLimit)) {
        endMatch();
    } else {
        // Brief freeze before restarting
        gameActive = false;
        const msg = `${winner.id === 1 ? player1Name() : player2Name()} SCORED!`;
        textOverlays.push(new TextOverlay(GAME_WIDTH / 2, GAME_HEIGHT / 2, msg, winner.colorHex));
        
        setTimeout(() => {
            gameActive = true;
            startNextRound();
        }, 2200);
    }
}

function player1Name() { return document.getElementById('hud-p1-name').textContent; }
// Helper
function player2Name() { return document.getElementById('hud-p2-name').textContent; }

function endMatch() {
    isGameOver = true;
    gameActive = false;

    // Set Victory Announcement Text
    const winnerName = player1.roundsWon >= matchScoreLimit ? player1Name() : player2Name();
    const winnerColor = player1.roundsWon >= matchScoreLimit ? player1.colorHex : player2.colorHex;
    
    const announce = document.getElementById('winner-announcement');
    announce.textContent = `${winnerName} WINS!`.toUpperCase();
    announce.style.color = winnerColor;
    announce.style.textShadow = `0 0 20px ${winnerColor}`;

    // Fill scoreboard values
    document.getElementById('stat-p1-score').textContent = player1.roundsWon;
    document.getElementById('stat-p2-score').textContent = player2.roundsWon;
    
    document.getElementById('stat-p1-shots').textContent = player1.shotsFired;
    document.getElementById('stat-p2-shots').textContent = player2.shotsFired;

    // Accuracy calculations
    const p1Acc = player1.shotsFired > 0 ? Math.round((player1.shotsHit / player1.shotsFired) * 100) : 0;
    const p2Acc = player2.shotsFired > 0 ? Math.round((player2.shotsHit / player2.shotsFired) * 100) : 0;
    
    document.getElementById('stat-p1-accuracy').textContent = `${p1Acc}%`;
    document.getElementById('stat-p2-accuracy').textContent = `${p2Acc}%`;
    
    document.getElementById('stat-p1-powerups').textContent = player1.powerupsCollected;
    document.getElementById('stat-p2-powerups').textContent = player2.powerupsCollected;

    document.getElementById('gameover-overlay').classList.add('active');
}

// ================= CANVAS DRAWING HELPER ROUTINES =================
function drawCyberGrid() {
    ctx.strokeStyle = 'rgba(0, 243, 255, 0.04)';
    ctx.lineWidth = 1;
    const gridSize = 45;

    // Draw grid lines
    ctx.beginPath();
    for (let x = 0; x < GAME_WIDTH; x += gridSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, GAME_HEIGHT);
    }
    for (let y = 0; y < GAME_HEIGHT; y += gridSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(GAME_WIDTH, y);
    }
    ctx.stroke();

    // Draw central vector design
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(GAME_WIDTH / 2, GAME_HEIGHT / 2, 80, 0, Math.PI * 2);
    ctx.stroke();
    
    // Crosshairs in center
    ctx.beginPath();
    ctx.moveTo(GAME_WIDTH / 2 - 120, GAME_HEIGHT / 2);
    ctx.lineTo(GAME_WIDTH / 2 + 120, GAME_HEIGHT / 2);
    ctx.moveTo(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 120);
    ctx.lineTo(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 120);
    ctx.stroke();
    ctx.restore();
}

function drawVortexBlackhole() {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const pulse = Math.sin(Date.now() * 0.005) * 6;
    
    ctx.save();
    // Inner black core
    ctx.shadowBlur = 25 + pulse;
    ctx.shadowColor = '#b026ff';
    ctx.fillStyle = '#000000';
    ctx.strokeStyle = '#b026ff';
    ctx.lineWidth = 3;
    
    ctx.beginPath();
    ctx.arc(cx, cy, 32 + pulse / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Outer gravity ripple ring
    ctx.strokeStyle = 'rgba(176, 38, 255, 0.15)';
    ctx.beginPath();
    ctx.arc(cx, cy, 140 - pulse, 0, Math.PI * 2);
    ctx.stroke();
    
    ctx.restore();
}

// ================= MAIN GAME LOOP =================
let animationFrameId = null;
let lastTime = 0;

function gameLoop(currentTime) {
    animationFrameId = requestAnimationFrame(gameLoop);
    
    // Cap updates to target 60FPS
    const elapsed = currentTime - lastTime;
    if (elapsed < 16) return; 
    lastTime = currentTime;

    // Clear Canvas
    ctx.fillStyle = '#03040a';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // 1. Draw static bg
    drawCyberGrid();

    // 2. Draw blackhole if vortex mode
    let gravityCenter = null;
    if (arenaStyle === 'vortex') {
        gravityCenter = { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 };
        drawVortexBlackhole();
        
        // Spawn orbital particle trails pulling in
        if (Math.random() < 0.3) {
            const angle = Math.random() * Math.PI * 2;
            const dist = Math.random() * 150 + 80;
            const px = gravityCenter.x + Math.cos(angle) * dist;
            const py = gravityCenter.y + Math.sin(angle) * dist;
            const tangentX = -Math.sin(angle) * 1.5;
            const tangentY = Math.cos(angle) * 1.5;
            particles.push(new Particle(
                px, py, 
                tangentX - (Math.cos(angle) * 0.4), tangentY - (Math.sin(angle) * 0.4), 
                '#b026ff', Math.random() * 2 + 1, 0.8, 0.02, 'dust'
            ));
        }
    }

    if (gameActive && !gamePaused && !isGameOver) {
        // Run AI decision-making before ship updates
        if (gameMode === 'vs-cpu' && player2 && player2.hp > 0) {
            updateCPUAI(player2, player1, obstacles, powerups, bullets);
        }

        // Update Game Entities
        player1.update(GAME_WIDTH, GAME_HEIGHT, obstacles, gravityCenter);
        player2.update(GAME_WIDTH, GAME_HEIGHT, obstacles, gravityCenter);

        // Black Hole damage check
        if (gravityCenter) {
            [player1, player2].forEach(p => {
                const dist = Math.hypot(p.x - gravityCenter.x, p.y - gravityCenter.y);
                if (dist < 35) {
                    p.takeDamage(1); // slow ticks
                }
            });
        }

        // Spawn powerups
        handlePowerupSpawning();

        // Update Bullets
        bullets = bullets.filter(b => b.update(GAME_WIDTH, GAME_HEIGHT, obstacles));

        // Bullet hitting players check
        bullets.forEach((b, idx) => {
            // Hit P1
            if (b.owner.id !== 1) {
                const d = Math.hypot(b.x - player1.x, b.y - player1.y);
                if (d < player1.r + b.size) {
                    player1.takeDamage(b.damage);
                    b.owner.shotsHit++;
                    bullets.splice(idx, 1);
                    return;
                }
            }
            // Hit P2
            if (b.owner.id !== 2) {
                const d = Math.hypot(b.x - player2.x, b.y - player2.y);
                if (d < player2.r + b.size) {
                    player2.takeDamage(b.damage);
                    b.owner.shotsHit++;
                    bullets.splice(idx, 1);
                    return;
                }
            }
        });

        // Player collisions with powerups
        powerups.forEach((pw, idx) => {
            // P1 collect
            if (Math.hypot(pw.x - player1.x, pw.y - player1.y) < player1.r + pw.r) {
                player1.collectPowerup(pw.typeKey);
                powerups.splice(idx, 1);
                return;
            }
            // P2 collect
            if (Math.hypot(pw.x - player2.x, pw.y - player2.y) < player2.r + pw.r) {
                player2.collectPowerup(pw.typeKey);
                powerups.splice(idx, 1);
                return;
            }
        });

        // Check player-to-player body collisions
        const shipDist = Math.hypot(player1.x - player2.x, player1.y - player2.y);
        if (shipDist < player1.r + player2.r) {
            // Direct bounce back force
            const angle = Math.atan2(player1.y - player2.y, player1.x - player2.x);
            const repelForce = 5;
            
            player1.vx = Math.cos(angle) * repelForce;
            player1.vy = Math.sin(angle) * repelForce;
            player2.vx = -Math.cos(angle) * repelForce;
            player2.vy = -Math.sin(angle) * repelForce;
            
            player1.takeDamage(10);
            player2.takeDamage(10);
            
            triggerScreenShake();
        }

        // Update Asteroids HP
        obstacles = obstacles.filter(obs => obs.update());

        // Check player death conditions
        if (player1.hp <= 0 && player2.hp <= 0) {
            // Double KO
            gameActive = false;
            audio.playExplosion();
            createExplosionRing(player1.x, player1.y, player1.colorHex);
            createExplosionRing(player2.x, player2.y, player2.colorHex);
            
            textOverlays.push(new TextOverlay(GAME_WIDTH / 2, GAME_HEIGHT / 2, "DOUBLE DRAW!", "#ffffff"));
            setTimeout(() => {
                gameActive = true;
                startNextRound();
            }, 2200);
        } else if (player1.hp <= 0) {
            audio.playExplosion();
            createExplosionRing(player1.x, player1.y, player1.colorHex);
            endRound(player2);
        } else if (player2.hp <= 0) {
            audio.playExplosion();
            createExplosionRing(player2.x, player2.y, player2.colorHex);
            endRound(player1);
        }
    }

    // Update powerups expiry
    powerups = powerups.filter(pw => pw.update());

    // Update Particles
    particles = particles.filter(p => p.update());

    // Update Overlays
    textOverlays = textOverlays.filter(t => t.update());

    // Draw Entities
    obstacles.forEach(obs => obs.draw(ctx));
    powerups.forEach(pw => pw.draw(ctx));
    bullets.forEach(b => b.draw(ctx));
    
    if (player1 && player1.hp > 0) player1.draw(ctx);
    if (player2 && player2.hp > 0) player2.draw(ctx);
    
    particles.forEach(p => p.draw(ctx));
    textOverlays.forEach(t => t.draw(ctx));
}

function createExplosionRing(x, y, color) {
    // Large circle wave
    particles.push(new Particle(x, y, 0, 0, color, 12, 1, 0.02, 'ring'));
    
    // Multicolored spark burst
    for (let i = 0; i < 40; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 8 + 2;
        particles.push(new Particle(
            x, y, 
            Math.cos(angle) * speed, Math.sin(angle) * speed, 
            color, Math.random() * 5 + 2, 1, Math.random() * 0.03 + 0.02
        ));
    }
}

// ================= CPU AI BEHAVIOR AGENT =================
function updateCPUAI(cpu, target, obstacles, powerups, bullets) {
    if (!cpu || !target || target.hp <= 0) {
        cpu.keysPressed.forward = false;
        cpu.keysPressed.left = false;
        cpu.keysPressed.right = false;
        cpu.keysPressed.shoot = false;
        return;
    }

    // Default target coords (player ship)
    let aimX = target.x;
    let aimY = target.y;
    let state = 'attack'; // attack, seek_powerup

    const distToTarget = Math.hypot(target.x - cpu.x, target.y - cpu.y);

    // 1. Decision state: Health / Shield or Weapon seeking
    let closestPowerup = null;
    let minPowerupDist = Infinity;
    powerups.forEach(pw => {
        const d = Math.hypot(pw.x - cpu.x, pw.y - cpu.y);
        if (d < minPowerupDist) {
            minPowerupDist = d;
            closestPowerup = pw;
        }
    });

    if (closestPowerup && minPowerupDist < 450) {
        const needsHealth = cpu.hp < 60 && closestPowerup.typeKey === 'REPAIR';
        const needsShield = cpu.shield < 15 && closestPowerup.typeKey === 'SHIELD';
        const wantsWeapon = cpu.weapon === 'PLASMA' && ['RAILGUN', 'TRIPLE', 'LASER'].includes(closestPowerup.typeKey);
        
        if (needsHealth || needsShield || wantsWeapon || minPowerupDist < 160) {
            state = 'seek_powerup';
            aimX = closestPowerup.x;
            aimY = closestPowerup.y;
        }
    }

    // Dodging incoming enemy bullets
    let dodgeX = 0;
    let dodgeY = 0;
    let mustDodge = false;
    bullets.forEach(b => {
        if (b.owner.id !== cpu.id) {
            const bulletToCpuX = cpu.x - b.x;
            const bulletToCpuY = cpu.y - b.y;
            const distToBullet = Math.hypot(bulletToCpuX, bulletToCpuY);
            if (distToBullet < 180) {
                const bVelocityMag = Math.hypot(b.vx, b.vy);
                if (bVelocityMag > 0) {
                    const dot = (b.vx * bulletToCpuX + b.vy * bulletToCpuY) / (bVelocityMag * distToBullet);
                    if (dot > 0.82) { // travelling towards CPU
                        mustDodge = true;
                        // Turn perpendicular to bullet path
                        dodgeX += -b.vy;
                        dodgeY += b.vx;
                    }
                }
            }
        }
    });

    // 2. Obstacle / hazard / vortex avoidance
    let avoidForceX = 0;
    let avoidForceY = 0;
    let nearObstacle = false;
    obstacles.forEach(obs => {
        const dx = cpu.x - obs.x;
        const dy = cpu.y - obs.y;
        const dist = Math.hypot(dx, dy);
        const limitDist = obs.r + 75;
        if (dist < limitDist) {
            nearObstacle = true;
            avoidForceX += (dx / dist) * (limitDist - dist) * 1.6;
            avoidForceY += (dy / dist) * (limitDist - dist) * 1.6;
        }
    });

    // Central vortex pull avoidance
    if (arenaStyle === 'vortex') {
        const dx = cpu.x - (GAME_WIDTH / 2);
        const dy = cpu.y - (GAME_HEIGHT / 2);
        const dist = Math.hypot(dx, dy);
        if (dist < 240) {
            nearObstacle = true;
            avoidForceX += (dx / dist) * (240 - dist) * 2;
            avoidForceY += (dy / dist) * (240 - dist) * 2;
        }
    }

    // Screen border buffer avoidance
    const borderLimit = 95;
    if (cpu.x < borderLimit) { avoidForceX += (borderLimit - cpu.x) * 0.85; nearObstacle = true; }
    if (cpu.x > GAME_WIDTH - borderLimit) { avoidForceX -= (cpu.x - (GAME_WIDTH - borderLimit)) * 0.85; nearObstacle = true; }
    if (cpu.y < borderLimit) { avoidForceY += (borderLimit - cpu.y) * 0.85; nearObstacle = true; }
    if (cpu.y > GAME_HEIGHT - borderLimit) { avoidForceY -= (cpu.y - (GAME_HEIGHT - borderLimit)) * 0.85; nearObstacle = true; }

    // Combine desired travel vector with steering modifications
    let desiredX = aimX - cpu.x;
    let desiredY = aimY - cpu.y;
    
    // Normalize target vector
    const desiredDist = Math.hypot(desiredX, desiredY);
    if (desiredDist > 0) {
        desiredX = (desiredX / desiredDist);
        desiredY = (desiredY / desiredDist);
    }

    // Apply dodge vector force
    if (mustDodge) {
        const dodgeMag = Math.hypot(dodgeX, dodgeY);
        if (dodgeMag > 0) {
            desiredX = desiredX * 0.3 + (dodgeX / dodgeMag) * 0.7;
            desiredY = desiredY * 0.3 + (dodgeY / dodgeMag) * 0.7;
        }
    }

    // Apply obstacle repellence force
    if (nearObstacle) {
        const avoidMag = Math.hypot(avoidForceX, avoidForceY);
        if (avoidMag > 0) {
            desiredX = desiredX * 0.15 + (avoidForceX / avoidMag) * 0.85;
            desiredY = desiredY * 0.15 + (avoidForceY / avoidMag) * 0.85;
        }
    }

    // 3. Aiming and rotation calculations
    const targetAngle = Math.atan2(desiredY, desiredX);
    let angleDiff = targetAngle - cpu.angle;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;

    cpu.keysPressed.left = angleDiff < -0.15;
    cpu.keysPressed.right = angleDiff > 0.15;

    // 4. Thrust decision
    const aligned = Math.abs(angleDiff) < 0.45;
    let shouldThrust = false;

    if (nearObstacle) {
        shouldThrust = true; // High priority thruster blast to escape obstacle/vortex pull
    } else if (state === 'seek_powerup' && aligned) {
        shouldThrust = true;
    } else if (state === 'attack' && aligned) {
        if (distToTarget > 220) {
            shouldThrust = true;
        } else if (distToTarget < 140) {
            shouldThrust = false; // Stop accelerating to avoid head-on crashes
        }
    }
    
    cpu.keysPressed.forward = shouldThrust;

    // 5. Weapon fire decision
    let shouldShoot = false;
    if (aligned && state === 'attack' && distToTarget < 550) {
        shouldShoot = true;
    }
    
    // CPU fires with a tiny tick probability to make it beatable
    cpu.keysPressed.shoot = shouldShoot && (Math.random() < 0.45 || cpu.weapon === 'RAILGUN');
}

// ================= CONTROLS & HUD ACTIONS =================
function togglePause() {
    if (!gameActive || isGameOver) return;
    
    gamePaused = !gamePaused;
    const pausePanel = document.getElementById('pause-overlay');
    
    if (gamePaused) {
        pausePanel.classList.add('active');
        audio.stopMusic();
    } else {
        pausePanel.classList.remove('active');
        if (audio.isMusicEnabled) {
            audio.startMusic();
        }
    }
}

// ================= INITIAL CODE BINDING =================
document.addEventListener('DOMContentLoaded', () => {
    setupLobbyColorPickers();
    initInputListeners();

    // Start Launch button
    document.getElementById('start-game-btn').addEventListener('click', initGame);

    // Pause buttons listeners
    document.getElementById('hud-pause-btn').addEventListener('click', togglePause);
    document.getElementById('resume-btn').addEventListener('click', togglePause);
    
    document.getElementById('restart-btn').addEventListener('click', () => {
        startNextRound();
    });

    document.getElementById('quit-btn').addEventListener('click', () => {
        gameActive = false;
        audio.stopMusic();
        document.getElementById('pause-overlay').classList.remove('active');
        document.getElementById('game-screen').classList.remove('active');
        document.getElementById('menu-screen').classList.add('active');
    });

    // Audio HUD controllers
    const muteBtn = document.getElementById('hud-mute-btn');
    muteBtn.addEventListener('click', () => {
        audio.init();
        const muted = audio.toggleMute();
        muteBtn.innerHTML = muted ? '<i class="fa-solid fa-volume-xmark"></i>' : '<i class="fa-solid fa-volume-high"></i>';
    });

    // Gameover actions
    document.getElementById('rematch-btn').addEventListener('click', () => {
        document.getElementById('gameover-overlay').classList.remove('active');
        initGame();
    });

    document.getElementById('lobby-btn').addEventListener('click', () => {
        document.getElementById('gameover-overlay').classList.remove('active');
        document.getElementById('game-screen').classList.remove('active');
        document.getElementById('menu-screen').classList.add('active');
    });
});
