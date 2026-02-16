// Audio Manager - Web Audio API synthesized sounds
const AudioManager = {
    ctx: null,
    enabled: true,

    init() {
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('Audio not available');
            this.enabled = false;
        }
    },

    resume() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    },

    playSound(type) {
        if (!this.enabled || !this.ctx) return;
        this.resume();

        switch (type) {
            case 'click':
                this.playTone(800, 0.05, 'square', 0.15);
                break;
            case 'start':
                this.playTone(440, 0.1, 'square', 0.2);
                setTimeout(() => this.playTone(660, 0.1, 'square', 0.2), 100);
                setTimeout(() => this.playTone(880, 0.15, 'square', 0.2), 200);
                break;
            case 'cast':
                this.playTone(600 + Math.random() * 400, 0.1, 'sawtooth', 0.12);
                this.playTone(300, 0.05, 'sine', 0.1);
                break;
            case 'hit':
                this.playNoise(0.08, 0.2);
                this.playTone(200, 0.1, 'square', 0.15);
                break;
            case 'death':
                this.playTone(400, 0.15, 'sawtooth', 0.2);
                setTimeout(() => this.playTone(300, 0.15, 'sawtooth', 0.2), 100);
                setTimeout(() => this.playTone(200, 0.2, 'sawtooth', 0.2), 200);
                break;
            case 'dodge':
                this.playTone(1200, 0.05, 'sine', 0.1);
                this.playTone(900, 0.05, 'sine', 0.08);
                break;
            case 'roundWin':
                this.playTone(523, 0.15, 'square', 0.15);
                setTimeout(() => this.playTone(659, 0.15, 'square', 0.15), 150);
                setTimeout(() => this.playTone(784, 0.2, 'square', 0.15), 300);
                setTimeout(() => this.playTone(1047, 0.3, 'square', 0.2), 450);
                break;
        }
    },

    playTone(freq, duration, type, volume) {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = type || 'square';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(volume || 0.1, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + duration + 0.01);
    },

    playNoise(duration, volume) {
        if (!this.ctx) return;
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * 0.5;
        }

        const source = this.ctx.createBufferSource();
        source.buffer = buffer;

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(volume || 0.1, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

        source.connect(gain);
        gain.connect(this.ctx.destination);
        source.start();
    }
};
