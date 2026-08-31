"use strict";

const fs = require("fs-extra");
const path = require("path");

module.exports.config = {
name: "autosetname",
version: "2.0.0",
hasPermssion: 1,
credits: "HungPrcd",
description: "Tự động đặt biệt danh cho thành viên mới",
commandCategory: "Quản trị nhóm",
usages: "add <tiền tố> / remove",
cooldowns: 0
};

const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "autosetname.json");

function ensureData() {
try {
if (!fs.existsSync(DATA_DIR)) {
fs.mkdirSync(DATA_DIR, { recursive: true });
}

    if (!fs.existsSync(DATA_FILE)) {
        fs.writeFileSync(
            DATA_FILE,
            JSON.stringify([], null, 4),
            "utf8"
        );
    }
} catch (e) {
    console.log("[AUTOSETNAME] Lỗi tạo data:", e);
}

}

function loadData() {
ensureData();

try {
    const data = fs.readFileSync(DATA_FILE, "utf8");
    const json = JSON.parse(data);

    return Array.isArray(json) ? json : [];
} catch (e) {
    console.log("[AUTOSETNAME] Lỗi đọc data:", e);

    try {
        fs.writeFileSync(
            DATA_FILE,
            JSON.stringify([], null, 4),
            "utf8"
        );
    } catch (err) {}

    return [];
}

}

function saveData(data) {
ensureData();

fs.writeFileSync(
    DATA_FILE,
    JSON.stringify(data, null, 4),
    "utf8"
);

}

module.exports.onLoad = function () {
ensureData();
};

module.exports.run = async function ({
api,
event,
args
}) {
try {
ensureData();

    const threadID = String(event.threadID);
    const action = args && args[0]
        ? String(args[0]).toLowerCase()
        : "";

    const data = loadData();

    const index = data.findIndex(
        item => String(item.threadID) === threadID
    );

    if (action === "add") {
        const prefix = args
            .slice(1)
            .join(" ")
            .trim();

        if (!prefix) {
            return api.sendMessage(
                "❌ Vui lòng nhập tiền tố.\n\nVí dụ:\n.autosetname add Tea",
                threadID,
                event.messageID
            );
        }

        if (index !== -1) {
            return api.sendMessage(
                `❌ Nhóm đã có cấu hình autosetname: ${data[index].nameUser}\n\nDùng .autosetname remove trước khi đổi cấu hình.`,
                threadID,
                event.messageID
            );
        }

        data.push({
            threadID: threadID,
            nameUser: prefix
        });

        saveData(data);

        return api.sendMessage(
            `✅ Đã bật autosetname!\n\nTiền tố: ${prefix}\n\nKhi thành viên mới vào nhóm, bot sẽ đặt:\n${prefix} + Tên Facebook\n\nVí dụ: ${prefix} Nguyễn Văn A`,
            threadID,
            event.messageID
        );
    }

    if (action === "remove") {
        if (index === -1) {
            return api.sendMessage(
                "❌ Nhóm này chưa có cấu hình autosetname.",
                threadID,
                event.messageID
            );
        }

        data.splice(index, 1);
        saveData(data);

        return api.sendMessage(
            "✅ Đã tắt autosetname cho nhóm.",
            threadID,
            event.messageID
        );
    }

    let current = "Chưa bật";

    if (index !== -1) {
        current = data[index].nameUser;
    }

    return api.sendMessage(
        `🌸 AUTOSETNAME

📌 Trạng thái: ${current}

━━━━━━━━━━━━━━
➤ Bật:
.autosetname add Tea

➤ Tắt:
.autosetname remove

📖 Ví dụ:
.autosetname add Tea

Thành viên Nguyễn Văn A vào nhóm
→ Tea Nguyễn Văn A`,
threadID,
event.messageID
);

} catch (e) {
    console.log(
        "[AUTOSETNAME COMMAND ERROR]",
        e
    );

    return api.sendMessage(
        "❌ Lỗi autosetname:\n" +
        (e.message || String(e)),
        event.threadID,
        event.messageID
    );
}

};