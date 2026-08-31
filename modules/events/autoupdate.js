"use strict";

const fs = require("fs-extra");
const path = require("path");
const moment = require("moment-timezone");

module.exports.config = {
    name: "autoupdate",
    eventType: [
        "log:thread-name",
        "log:thread-icon"
    ],
    version: "17.0.0",
    author: "Aanh",
    description: "Tự động thông báo thay đổi tên và emoji nhóm"
};

// ==================================================
// CẤU HÌNH
// ==================================================

const DELETE_TIME = 60000;

// ==================================================
// TỰ XÓA TIN NHẮN
// ==================================================

function autoDelete(api, messageID) {

    if (!messageID) {
        return;
    }

    setTimeout(() => {

        try {

            api.unsendMessage(
                messageID,
                () => {}
            );

        } catch (e) {}

    }, DELETE_TIME);
}

// ==================================================
// GỬI MESSAGE
// ==================================================

function sendMessage(
    api,
    message,
    threadID
) {

    return new Promise(
        (resolve, reject) => {

            try {

                api.sendMessage(
                    message,
                    threadID,
                    (error, info) => {

                        if (error) {
                            reject(error);
                            return;
                        }

                        if (
                            info &&
                            info.messageID
                        ) {

                            autoDelete(
                                api,
                                info.messageID
                            );
                        }

                        resolve(info);
                    }
                );

            } catch (error) {

                reject(error);
            }
        }
    );
}

// ==================================================
// LẤY TÊN USER
// ==================================================

async function getUserName(
    api,
    uid
) {

    if (!uid) {
        return "Không xác định";
    }

    try {

        const info =
            await api.getUserInfo(
                String(uid)
            );

        const user =
            info &&
            info[String(uid)];

        if (
            user &&
            user.name
        ) {

            return user.name;
        }

    } catch (error) {

        console.log(
            "[AUTOUPDATE] GET USER ERROR:",
            error
        );
    }

    return String(uid);
}

// ==================================================
// LẤY TÊN NHÓM
// ==================================================

async function getThreadName(
    api,
    threadID
) {

    try {

        const info =
            await api.getThreadInfo(
                String(threadID)
            );

        if (
            info &&
            info.threadName
        ) {

            return info.threadName;
        }

    } catch (error) {}

    return "Không xác định";
}

// ==================================================
// LẤY BOT ID
// ==================================================

function getBotID(api) {

    try {

        if (
            api &&
            typeof api.getCurrentUserID ===
                "function"
        ) {

            return String(
                api.getCurrentUserID()
            );
        }

    } catch (error) {

        console.log(
            "[AUTOUPDATE] BOT ID ERROR:",
            error
        );
    }

    return "";
}

// ==================================================
// MAIN
// ==================================================

module.exports.run = async function ({
    api,
    event
}) {

    try {

        if (!event) {
            return;
        }

        // ==================================================
        // CHỈ XỬ LÝ 2 EVENT
        // ==================================================

        const type =
            String(
                event.logMessageType ||
                event.type ||
                ""
            );

        if (
            type !== "log:thread-name" &&
            type !== "log:thread-icon"
        ) {

            return;
        }

        // ==================================================
        // THREAD ID
        // ==================================================

        const threadID =
            String(
                event.threadID || ""
            );

        if (!threadID) {
            return;
        }

        // ==================================================
        // DATA
        // ==================================================

        const data =
            event.logMessageData || {};

        // ==================================================
        // BOT ID
        // ==================================================

        const botID =
            getBotID(api);

        // ==================================================
        // AUTHOR
        // ==================================================

        const authorID =
            String(
                event.author ||
                data.author ||
                event.senderID ||
                ""
            );

        /*
         * Nếu event do chính bot tạo
         * thì không cần thông báo.
         */

        if (
            botID &&
            authorID &&
            authorID === botID
        ) {

            return;
        }

        // ==================================================
        // CONFIG
        // ==================================================

        let config = {};

        try {

            const configPath =
                path.join(
                    process.cwd(),
                    "config.json"
                );

            if (
                fs.existsSync(
                    configPath
                )
            ) {

                config =
                    await fs.readJson(
                        configPath
                    );
            }

        } catch (error) {

            console.log(
                "[AUTOUPDATE] CONFIG ERROR:",
                error
            );
        }

        const prefix =
            String(
                config.PREFIX || "."
            ).trim();

        const botName =
            String(
                config.BOTNAME ||
                "MiraiProject"
            ).trim();

        // ==================================================
        // THỜI GIAN
        // ==================================================

        const time =
            moment
                .tz(
                    "Asia/Ho_Chi_Minh"
                )
                .format(
                    "HH:mm DD/MM/YYYY"
                );

        // ==================================================
        // TÊN NGƯỜI THAY ĐỔI
        // ==================================================

        const authorName =
            await getUserName(
                api,
                authorID
            );

        // ==================================================
        // TÊN NHÓM
        // ==================================================

        const oldThreadName =
            await getThreadName(
                api,
                threadID
            );

        // ==================================================
        // ĐỔI TÊN NHÓM
        // ==================================================

        if (
            type ===
            "log:thread-name"
        ) {

            /*
             * FCA có thể trả tên mới
             * ở nhiều field khác nhau.
             */

            const newName =
                String(
                    data.name ||
                    data.threadName ||
                    event.logMessageBody ||
                    "Không xác định"
                ).trim();

            const message =
`╭───〔 📝 ĐỔI TÊN NHÓM 〕───╮
│
│ 👤 Người đổi: ${authorName}
│ 🏠 Tên mới: ${newName}
│ 🕐 Thời gian: ${time}
│
│ 🤖 ${botName}
╰────────────────────╯`;

            await sendMessage(
                api,
                message,
                threadID
            );

            console.log(
                `[AUTOUPDATE] ${threadID} đổi tên nhóm thành: ${newName}`
            );

            return;
        }

        // ==================================================
        // ĐỔI EMOJI NHÓM
        // ==================================================

        if (
            type ===
            "log:thread-icon"
        ) {

            const newIcon =
                String(
                    data.threadIcon ||
                    data.thread_icon ||
                    data.icon ||
                    event.logMessageBody ||
                    "Không xác định"
                ).trim();

            const message =
`╭───〔 🎨 ĐỔI EMOJI NHÓM 〕───╮
│
│ 👤 Người đổi: ${authorName}
│ 🏠 Nhóm: ${oldThreadName}
│ 🎨 Emoji mới: ${newIcon}
│ 🕐 Thời gian: ${time}
│
│ 🤖 ${botName}
╰────────────────────╯`;

            await sendMessage(
                api,
                message,
                threadID
            );

            console.log(
                `[AUTOUPDATE] ${threadID} đổi emoji nhóm: ${newIcon}`
            );

            return;
        }

    } catch (error) {

        console.error(
            "[AUTOUPDATE] ERROR:",
            error &&
            error.stack
                ? error.stack
                : error
        );
    }
};

// ==================================================
// LOAD
// ==================================================

console.log(
    "[AUTOUPDATE] autoupdate.js loaded successfully."
);