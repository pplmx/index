(() => {
    "use strict";

    // Track order matches Date#getDay(): Sunday first.
    const tracks = [
        { title: "乾坤鸣动", file: "universe" },
        { title: "飞雪玉花", file: "snow_flower" },
        { title: "国色天香", file: "beautiful" },
        { title: "罗生堂下", file: "hall" },
        { title: "纵横天下", file: "invincible" },
        { title: "谁主沉浮", file: "dominate" },
        { title: "阴阳无极", file: "chaos" },
    ];

    const audio = document.getElementById("audio");
    const musicToggle = document.getElementById("musicToggle");
    const titleEl = document.getElementById("trackTitle");
    const statusEl = document.getElementById("playerStatus");

    if (audio && musicToggle && titleEl && statusEl) {
        const trackIndex = new Date().getDay();
        const track = tracks[trackIndex];
        let loaded = false;
        musicToggle.hidden = false;

        const setStatus = (text) => {
            statusEl.textContent = text;
        };

        const setPlayingUI = (playing) => {
            musicToggle.setAttribute("aria-pressed", String(playing));
            musicToggle.setAttribute(
                "aria-label",
                `${playing ? "暂停" : "播放"}今日配乐：秦时明月 · ${track.title}`
            );
        };

        titleEl.textContent = track.title;
        setPlayingUI(false);

        const startPlayback = async () => {
            if (!loaded) {
                audio.src = `/audio/${track.file}.m4a`;
                loaded = true;
                audio.load();
            }
            setStatus("正在载入…");
            try {
                await audio.play();
            } catch (error) {
                if (error && error.name === "AbortError") {
                    return;
                }
                loaded = false;
                setPlayingUI(false);
                setStatus("无法播放，请点击重试。");
            }
        };

        musicToggle.addEventListener("click", () => {
            if (audio.paused) {
                startPlayback();
            } else {
                audio.pause();
            }
        });

        audio.addEventListener("playing", () => {
            setPlayingUI(true);
            setStatus(`正在播放：${track.title}`);
        });

        audio.addEventListener("pause", () => {
            if (!audio.ended && !audio.error) {
                setPlayingUI(false);
                setStatus("已暂停");
            }
        });

        audio.addEventListener("error", () => {
            loaded = false;
            setPlayingUI(false);
            setStatus("音频加载失败，请点击重试。");
        });
    }

    // The scene is a separate file so the identity and links render before
    // WebGL starts; the fallback gradient covers unsupported browsers.
    let sceneRequested = false;

    const loadScene = () => {
        if (document.hidden || sceneRequested || document.querySelector("script[data-sakura]")) {
            return;
        }
        sceneRequested = true;
        const script = document.createElement("script");
        script.src = "/sakura.js?v=00fa188a97";
        script.async = true;
        script.dataset.sakura = "";
        script.addEventListener("error", () => {
            document.documentElement.classList.add("scene-unavailable");
        }, { once: true });
        document.body.appendChild(script);
    };

    const scheduleScene = () => {
        if (document.hidden) {
            return;
        }
        if ("requestIdleCallback" in window) {
            window.requestIdleCallback(loadScene, { timeout: 500 });
        } else {
            requestAnimationFrame(() => window.setTimeout(loadScene, 50));
        }
    };

    const onLoad = () => {
        scheduleScene();
        document.addEventListener("visibilitychange", () => {
            if (document.readyState === "complete" && !document.hidden) {
                scheduleScene();
            }
        });
    };

    if (document.readyState === "complete") {
        onLoad();
    } else {
        window.addEventListener("load", onLoad, { once: true });
    }
})();
