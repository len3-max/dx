export const THEME_STORAGE_KEY = "jnuh-psy-theme";

// Runs in <head> before first paint so a saved (or OS) dark preference never flashes light.
export const themeInitScript = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t!=="light"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}})();`;
