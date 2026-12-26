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
    const playButton = document.getElementById("playButton");
    const nextButton = document.getElementById("nextButton");
    const titleEl = document.getElementById("trackTitle");
    const counterEl = document.getElementById("trackCounter");
    const currentEl = document.getElementById("currentTime");
    const durationEl = document.getElementById("duration");
    const progressEl = document.getElementById("progress");
    const statusEl = document.getElementById("playerStatus");
    const playerEl = document.querySelector(".player");

    if (audio && playButton && nextButton && titleEl && counterEl && currentEl && durationEl && progressEl && statusEl && playerEl) {
        let trackIndex = new Date().getDay();
        let loadedIndex = -1;

        const formatTime = (seconds) => {
            if (!Number.isFinite(seconds) || seconds < 0) {
                return "0:00";
            }
            const total = Math.floor(seconds);
            return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
        };

        const setStatus = (text) => {
            statusEl.textContent = text;
        };

        const setProgress = (percent) => {
            const value = Math.min(100, Math.max(0, percent));
            progressEl.value = String(value);
            progressEl.style.setProperty("--progress", `${value}%`);
        };

        const setPlayingUI = (playing) => {
            playButton.setAttribute("aria-pressed", String(playing));
            playButton.setAttribute("aria-label", playing ? "暂停" : "播放今日曲目");
            playerEl.classList.toggle("is-playing", playing);
        };

        const updateTrackLabel = () => {
            titleEl.textContent = tracks[trackIndex].title;
            counterEl.textContent = `${trackIndex + 1} / ${tracks.length}`;
        };

        const resetPlayer = () => {
            audio.pause();
            audio.removeAttribute("src");
            audio.load();
            loadedIndex = -1;
            progressEl.disabled = true;
            setProgress(0);
            currentEl.textContent = "0:00";
            durationEl.textContent = "0:00";
            setPlayingUI(false);
            updateTrackLabel();
        };

        const startPlayback = async () => {
            if (loadedIndex !== trackIndex) {
                audio.src = `/audio/${tracks[trackIndex].file}.m4a`;
                loadedIndex = trackIndex;
                audio.load();
            }
            setStatus("正在载入…");
            try {
                await audio.play();
            } catch (error) {
                setPlayingUI(false);
                setStatus("无法播放，请稍后再试。");
            }
        };

        playButton.addEventListener("click", () => {
            if (audio.paused) {
                startPlayback();
            } else {
                audio.pause();
                setPlayingUI(false);
                setStatus("已暂停");
            }
        });

        nextButton.addEventListener("click", () => {
            const wasPlaying = !audio.paused;
            trackIndex = (trackIndex + 1) % tracks.length;
            resetPlayer();
            if (wasPlaying) {
                startPlayback();
            } else {
                setStatus("已切换到下一首，点击播放。");
            }
        });

        audio.addEventListener("playing", () => {
            setPlayingUI(true);
            setStatus("正在播放");
        });

        audio.addEventListener("pause", () => {
            if (!audio.ended) {
                setPlayingUI(false);
            }
        });

        audio.addEventListener("loadedmetadata", () => {
            progressEl.disabled = false;
            durationEl.textContent = formatTime(audio.duration);
        });

        audio.addEventListener("timeupdate", () => {
            if (!Number.isFinite(audio.duration) || audio.duration <= 0) {
                return;
            }
            const percent = (audio.currentTime / audio.duration) * 100;
            setProgress(percent);
            currentEl.textContent = formatTime(audio.currentTime);
        });

        audio.addEventListener("error", () => {
            setPlayingUI(false);
            setStatus("音频加载失败，请稍后再试。");
        });

        progressEl.addEventListener("input", () => {
            if (!Number.isFinite(audio.duration) || audio.duration <= 0) {
                return;
            }
            const percent = Number(progressEl.value);
            audio.currentTime = (percent / 100) * audio.duration;
            setProgress(percent);
            currentEl.textContent = formatTime(audio.currentTime);
        });

        updateTrackLabel();
    }

    // The scene is a separate file so the identity and links render before
    // WebGL starts; the fallback gradient covers unsupported browsers.
    let sceneRequested = false;

    const loadScene = () => {
        if (sceneRequested || document.querySelector("script[data-sakura]")) {
            return;
        }
        sceneRequested = true;
        const script = document.createElement("script");
        script.src = "/sakura.js";
        script.async = true;
        script.dataset.sakura = "";
        script.addEventListener("error", () => {
            document.documentElement.classList.add("scene-unavailable");
        }, { once: true });
        document.body.appendChild(script);
    };

    const scheduleScene = () => {
        if ("requestIdleCallback" in window) {
            window.requestIdleCallback(loadScene, { timeout: 500 });
        } else {
            requestAnimationFrame(() => window.setTimeout(loadScene, 50));
        }
    };

    if (document.readyState === "complete") {
        scheduleScene();
    } else {
        window.addEventListener("load", scheduleScene, { once: true });
    }
})();
