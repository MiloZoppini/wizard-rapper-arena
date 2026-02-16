// Pixel Art Renderer - draws characters and effects on canvas
const PixelRenderer = {
    scale: 3,

    drawPixelArray(ctx, pixelData, x, y, scale, flipX = false) {
        const s = scale || this.scale;
        for (let row = 0; row < pixelData.length; row++) {
            for (let col = 0; col < pixelData[row].length; col++) {
                const color = pixelData[row][col];
                if (color === 0 || color === null) continue;
                ctx.fillStyle = color;
                const px = flipX
                    ? x + (pixelData[row].length - 1 - col) * s
                    : x + col * s;
                ctx.fillRect(px, y + row * s, s, s);
            }
        }
    },

    // Generate a sprite preview as a small canvas for UI
    spriteToCanvas(pixelData, scale) {
        const s = scale || 4;
        const w = pixelData[0].length * s;
        const h = pixelData.length * s;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        this.drawPixelArray(ctx, pixelData, 0, 0, s);
        return canvas;
    },

    // Animation frame helper
    getFrame(frames, timer, speed) {
        const idx = Math.floor(timer / speed) % frames.length;
        return frames[idx];
    }
};
