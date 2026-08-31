"use strict";

const fs = require("fs-extra");
const path = require("path");

module.exports.config = {
name: "autosetname",
eventType: ["log:subscribe"],
version: "2.0.0",
credits: "HungPrcd",
description: "Tự động set biệt danh thành viên mới"
};

const DATA_FILE = path.join(
__dirname,
"../commands/data/autosetname.json"
);

function loadData() {
try {
if (!fs.existsSync(DATA_FILE)) {
return [];
}

    const json = JSON.parse(
        fs.readFileSync(DATA_FILE, "utf8")
    );

    return Array.isArray(json) ? json : [];
} catch (e) {
    console.log(
        "[AUTOSETNAME EVENT] Lỗi đọc data:",
        e.message || e
    );

    return [];
}

}

function getPrefix(data, threadID) {
const config = data.find(
item =>
String(item.threadID) === String(threadID)
);

if (!config) {
    return null;
}

/*
 * Hỗ trợ cả dữ liệu cũ:
 *
 * nameUser: ["Tea"]
 *
 * và dữ liệu mới:
 *
 * nameUser: "Tea"
 */
if (Array.isArray(config.nameUser)) {
    return config.nameUser[0] || null;
}

return config.nameUser || null;

}

module.exports.run = async function ({
api,
event
}) {
try {
const threadID = String(event.threadID);

    if (
        !event.logMessageData ||
        typeof event.logMessageData !== "object"
    ) {
        console.log(
            "[AUTOSETNAME EVENT] Không có logMessageData"
        );
        return;
    }

    /*
     * Một số bản FCA dùng:
     *
     * addedParticipants
     *
     * Một số bản có thể trả về mảng khác.
     */
    const addedParticipants =
        Array.isArray(
            event.logMessageData.addedParticipants
        )
            ? event.logMessageData.addedParticipants
            : [];

    if (addedParticipants.length === 0) {
        console.log(
            "[AUTOSETNAME EVENT] Không tìm thấy thành viên mới."
        );
        return;
    }

    const data = loadData();

    const prefix = getPrefix(
        data,
        threadID
    );

    /*
     * Nhóm chưa bật autosetname
     */
    if (!prefix) {
        return;
    }

    const success = [];
    const failed = [];

    for (
        const participant of addedParticipants
    ) {
        try {
            if (!participant) {
                continue;
            }

            /*
             * Hỗ trợ nhiều format ID
             */
            const userID = String(
                participant.userFbId ||
                participant.userID ||
                participant.id ||
                ""
            );

            if (!userID) {
                continue;
            }

            /*
             * Lấy tên Facebook
             */
            let facebookName = "";

            try {
                const userInfo =
                    await api.getUserInfo(userID);

                if (
                    userInfo &&
                    userInfo[userID]
                ) {
                    facebookName =
                        userInfo[userID].name ||
                        "";
                }
            } catch (e) {
                console.log(
                    `[AUTOSETNAME] Không lấy được tên ${userID}:`,
                    e.message || e
                );
            }

            /*
             * Nếu API không trả tên
             */
            if (!facebookName) {
                facebookName =
                    participant.name ||
                    participant.fullName ||
                    "Thành viên mới";
            }

            /*
             * Tên cuối cùng:
             *
             * Tea Nguyễn Văn A
             */
            const nickname =
                `${String(prefix).trim()} ${String(facebookName).trim()}`
                    .replace(/\s+/g, " ")
                    .trim();

            /*
             * Chờ một chút để Facebook cập nhật
             * thành viên vào nhóm.
             */
            await new Promise(
                resolve =>
                    setTimeout(resolve, 1500)
            );

            /*
             * Set biệt danh
             */
            await new Promise(
                (resolve, reject) => {
                    let finished = false;

                    const done = err => {
                        if (finished) return;

                        finished = true;

                        if (err) {
                            reject(err);
                        } else {
                            resolve();
                        }
                    };

                    try {
                        const result =
                            api.changeNickname(
                                nickname,
                                threadID,
                                userID,
                                done
                            );

                        /*
                         * Một số FCA trả Promise
                         */
                        if (
                            result &&
                            typeof result.then ===
                                "function"
                        ) {
                            result
                                .then(() => done())
                                .catch(done);
                        }
                    } catch (e) {
                        done(e);
                    }

                    setTimeout(() => {
                        if (!finished) {
                            done(
                                new Error(
                                    "changeNickname timeout"
                                )
                            );
                        }
                    }, 15000);
                }
            );

            success.push(
                `${facebookName} → ${nickname}`
            );

        } catch (e) {
            failed.push(
                e.message || String(e)
            );
        }
    }

    /*
     * Chỉ thông báo nếu có thành viên được xử lý.
     */
    if (success.length > 0) {
        let msg =
            `🌸 AUTOSETNAME\n` +
            `━━━━━━━━━━━━━━\n` +
            `✅ Đã set biệt danh cho ${success.length} thành viên.`;

        if (success.length) {
            msg +=
                "\n\n" +
                success.join("\n");
        }

        if (failed.length) {
            msg +=
                "\n\n❌ Thất bại:\n" +
                failed.join("\n");
        }

        return api.sendMessage(
            msg,
            threadID,
            event.messageID
        );
    }

} catch (e) {
    console.log(
        "[AUTOSETNAME EVENT ERROR]",
        e.message || e
    );
}

};