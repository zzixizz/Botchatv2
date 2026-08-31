"use strict";

const { spawn } = require("child_process");
const path = require("path");

const MAIN_FILE = path.join(__dirname, "main.js");
const RESTART_DELAY = 5000;

let botProcess = null;
let stopping = false;
let restarting = false;

function startBot() {
    if (stopping) return;

    console.log("");
    console.log("========================================");
    console.log("[START] Đang khởi động main.js...");
    console.log("========================================");

    botProcess = spawn(
        process.execPath,
        [MAIN_FILE],
        {
            cwd: __dirname,
            stdio: "inherit",
            env: process.env
        }
    );

    console.log(
        `[START] PID main.js: ${botProcess.pid}`
    );

    botProcess.on("error", (error) => {
        console.error(
            "[START] Lỗi chạy main.js:",
            error
        );
    });

    botProcess.on("exit", (code, signal) => {

        botProcess = null;

        if (stopping) {
            console.log(
                "[START] Bot đã được dừng."
            );
            return;
        }

        console.log("");
        console.log(
            `[START] main.js đã thoát. Code: ${code}, Signal: ${signal}`
        );

        if (restarting) {
            console.log(
                `[START] Đang restart bot sau ${RESTART_DELAY / 1000} giây...`
            );
        } else {
            console.log(
                `[START] main.js bị dừng. Tự động chạy lại sau ${RESTART_DELAY / 1000} giây...`
            );
        }

        restarting = false;

        setTimeout(() => {

            if (!stopping) {
                startBot();
            }

        }, RESTART_DELAY);
    });
}

/*
 * Cho phép dừng start.js bằng Ctrl+C
 */
process.on("SIGINT", () => {

    console.log(
        "[START] Nhận tín hiệu dừng..."
    );

    stopping = true;

    if (botProcess) {
        botProcess.kill("SIGINT");
    } else {
        process.exit(0);
    }
});

process.on("SIGTERM", () => {

    console.log(
        "[START] Nhận SIGTERM..."
    );

    stopping = true;

    if (botProcess) {
        botProcess.kill("SIGTERM");
    } else {
        process.exit(0);
    }
});

/*
 * Bắt đầu chạy bot
 */
startBot();