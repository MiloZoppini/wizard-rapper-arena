// Main entry point - initializes everything
let game;

window.addEventListener('DOMContentLoaded', () => {
    // Init audio on first interaction
    document.addEventListener('click', () => {
        AudioManager.init();
        AudioManager.resume();
    }, { once: true });

    document.addEventListener('keydown', () => {
        AudioManager.init();
        AudioManager.resume();
    }, { once: true });

    // Create game instance
    game = new Game();

    // Init UI
    UI.init();

    // Start game loop (renders menu background)
    game.start();

    console.log('%c🧙 WIZARD RAPPER ARENA 🧙', 'font-size:24px; color:#a855f7; font-weight:bold;');
    console.log('%cCast Bars. Throw Potions. Win.', 'font-size:12px; color:#7c3aed;');
});
