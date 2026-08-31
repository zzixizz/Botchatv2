"use strict";

const fs = require("fs-extra");
const path = require("path");

/* =========================================================
 * BO - TỰ ĐỘNG REACTION + REPLY CHỮ "BÒ"
 * ========================================================= */

const DATA_DIR = path.join(__dirname, "..", "data");
const DATA_FILE = path.join(DATA_DIR, "bo.json");

const REACTION = "😼";
const REPLY_TEXT =
    "Mày mới là bò 😼" ;

/* =========================================================
 * TẠO DATA
 * ========================================================= */

function ensureData() {
    try {
        if (!fs.existsSync(DATA_DIR)) {
            fs.mkdirSync(DATA_DIR, {
                recursive: true
            });
        }

        if (!fs.existsSync(DATA_FILE)) {
            fs.writeFileSync(
                DATA_FILE,
                "{}",
                "utf8"
            );
        }
    } catch (e) {
        console.log(
            "[BO] Không thể tạo data:",
            e.message
        );
    }
}

/* =========================================================
 * LOAD DATA
 * ========================================================= */

function loadData() {
    ensureData();

    try {
        const data = fs.readFileSync(
            DATA_FILE,
            "utf8"
        );

        if (!data.trim()) {
            return {};
        }

        const json = JSON.parse(data);

        if (
            !json ||
            typeof json !== "object" ||
            Array.isArray(json)
        ) {
            return {};
        }

        return json;

    } catch (e) {
        console.log(
            "[BO] Lỗi đọc data:",
            e.message
        );

        return {};
    }
}

/* =========================================================
 * SAVE DATA
 * ========================================================= */

function saveData(data) {
    ensureData();

    try {
        fs.writeFileSync(
            DATA_FILE,
            JSON.stringify(data, null, 4),
            "utf8"
        );

        return true;

    } catch (e) {
        console.log(
            "[BO] Lỗi lưu data:",
            e.message
        );

        return false;
    }
}

/* =========================================================
 * CONFIG
 * ========================================================= */

module.exports.config = {
    name: "bo",
    version: "3.0.0",
    hasPermssion: 0,
    credits: "Mirai Prime",
    description: "Tự động thả 😼 và reply khi có chữ bò",
    commandCategory: "Tiện ích",
    usages: "bo [on/off]",
    cooldowns: 2
};

/* =========================================================
 * COMMAND
 * ========================================================= */

module.exports.run = async function ({
    api,
    event
}) {
    try {

        const threadID = event.threadID;

        if (!threadID) return;

        const args = String(event.body || "")
            .trim()
            .split(/\s+/)
            .slice(1);

        const action = (
            args[0] || ""
        ).toLowerCase();

        const data = loadData();

        /* =========================
         * ON
         * ========================= */

        if (
            action === "on" ||
            action === "bật" ||
            action === "bat"
        ) {

            data[threadID] = true;

            saveData(data);

            return api.sendMessage(
                "😼 Đã bật chế độ bắt bò!\n\n" +
                "🐮 Ai nhắn có chữ \"bò\"\n" +
                "😼 Bot sẽ thả reaction và trả lời.",
                threadID
            );
        }

        /* =========================
         * OFF
         * ========================= */

        if (
            action === "off" ||
            action === "tắt" ||
            action === "tat"
        ) {

            data[threadID] = false;

            saveData(data);

            return api.sendMessage(
                "😼 Đã tắt chế độ bắt bò.",
                threadID
            );
        }

        /* =========================
         * STATUS
         * ========================= */

        const status =
            data[threadID] === true
                ? "🟢 ĐANG BẬT"
                : "🔴 ĐANG TẮT";

        return api.sendMessage(
            "🐮 CHẾ ĐỘ BÒ\n\n" +
            "⚡ Trạng thái: " + status + "\n\n" +
            "😼 .bo on → Bật\n" +
            "😼 .bo off → Tắt\n" +
            "😼 .bo → Xem trạng thái",
            threadID
        );

    } catch (e) {

        console.log(
            "[BO] Command error:",
            e
        );
    }
};

/* =========================================================
 * HANDLE EVENT
 * ========================================================= */

module.exports.handleEvent = async function ({
    api,
    event
}) {
    try {

        const {
            threadID,
            messageID,
            body
        } = event;

        /* =========================
         * KIỂM TRA EVENT
         * ========================= */

        if (!threadID) return;
        if (!messageID) return;
        if (!body) return;

        /* =========================
         * KIỂM TRA NHÓM
         * ========================= */

        const data = loadData();

        if (data[threadID] !== true) {
            return;
        }

        /* =========================
         * KIỂM TRA CHỮ BÒ
         * ========================= */

        const text = String(body)
            .toLowerCase()
            .normalize("NFC");

        if (!text.includes("bò")) {
            return;
        }

        console.log(
            `[BO] Phát hiện "bò" | Thread: ${threadID} | Message: ${messageID}`
        );

        /* =================================================
         * REACTION
         * ================================================= */

        try {

            api.setMessageReaction(
                REACTION,
                messageID,
                function (err) {

                    if (err) {
                        console.log(
                            "[BO] Reaction lỗi:",
                            err.message || err
                        );
                    }

                },
                true
            );

        } catch (e) {

            console.log(
                "[BO] Reaction exception:",
                e.message
            );
        }

        /* =================================================
         * REPLY
         * ================================================= */

        try {

            api.sendMessage(
                REPLY_TEXT,
                threadID,
                function (err) {

                    if (err) {

                        console.log(
                            "[BO] Reply lỗi:",
                            err.message || err
                        );

                    } else {

                        console.log(
                            `[BO] Đã reply | Thread: ${threadID}`
                        );
                    }

                },
                messageID
            );

        } catch (e) {

            console.log(
                "[BO] Reply exception:",
                e.message
            );
        }

    } catch (e) {

        console.log(
            "[BO] handleEvent error:",
            e.message
        );
    }
};