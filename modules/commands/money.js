"use strict";

const fs = require("fs-extra");
const path = require("path");

module.exports.config = {
    name: "money",
    version: "2.0.0",
    hasPermssion: 0,
    credits: "Mirai Team",
    description: "Kiểm tra số tiền của bản thân hoặc người được tag/reply",
    commandCategory: "GAME",
    usages: "[Tag/Reply]",
    cooldowns: 5
};

/*
 * =========================================================
 * ĐƯỜNG DẪN DỮ LIỆU
 * =========================================================
 *
 * GIỮ NGUYÊN NHƯ CODE CŨ:
 *
 * ../data/pets.json
 *
 */

const DATA_DIR =
    path.join(
        __dirname,
        "../data"
    );

const PET_FILE =
    path.join(
        DATA_DIR,
        "pets.json"
    );

/*
 * =========================================================
 * TẠO THƯ MỤC DATA NẾU CHƯA CÓ
 * =========================================================
 */

try {
    fs.ensureDirSync(DATA_DIR);
} catch (error) {
    console.log(
        "[MONEY] Không thể tạo thư mục data:",
        error.message || error
    );
}

/*
 * =========================================================
 * FORMAT TIỀN
 * =========================================================
 */

function formatNumber(number) {
    number =
        Math.floor(
            Number(number) || 0
        );

    return String(number).replace(
        /\B(?=(\d{3})+(?!\d))/g,
        "."
    );
}

/*
 * =========================================================
 * ĐỌC PETS.JSON
 * =========================================================
 */

function loadData() {
    try {
        if (
            !fs.existsSync(
                PET_FILE
            )
        ) {
            return {};
        }

        const data =
            fs.readJsonSync(
                PET_FILE
            );

        if (
            !data ||
            typeof data !== "object"
        ) {
            return {};
        }

        return data;

    } catch (error) {

        console.log(
            "[MONEY] Lỗi đọc pets.json:",
            error.message || error
        );

        return {};
    }
}

/*
 * =========================================================
 * LẤY ID NGƯỜI CẦN CHECK
 * =========================================================
 *
 * Ưu tiên:
 *
 * 1. Reply
 * 2. Tag
 * 3. Bản thân
 *
 */

function getTargetID(event) {

    /*
     * Reply tin nhắn
     */

    if (
        event.type === "message_reply" &&
        event.messageReply &&
        event.messageReply.senderID
    ) {
        return String(
            event.messageReply.senderID
        );
    }

    /*
     * Tag một người
     */

    const mentions =
        event.mentions || {};

    const mentionIDs =
        Object.keys(
            mentions
        );

    if (
        mentionIDs.length === 1
    ) {
        return String(
            mentionIDs[0]
        );
    }

    /*
     * Không reply/tag
     * => chính người dùng
     */

    return String(
        event.senderID
    );
}

/*
 * =========================================================
 * LẤY TÊN NGƯỜI DÙNG
 * =========================================================
 */

async function getUserName(
    Users,
    userID
) {

    /*
     * Cách 1:
     * Users.getData()
     */

    try {

        if (
            Users &&
            typeof Users.getData ===
                "function"
        ) {

            const userData =
                await Users.getData(
                    userID
                );

            if (
                userData &&
                userData.name
            ) {
                return userData.name;
            }
        }

    } catch (error) {

        console.log(
            "[MONEY] getData name:",
            error.message || error
        );
    }

    /*
     * Cách 2:
     * Users.getNameUser()
     */

    try {

        if (
            Users &&
            typeof Users.getNameUser ===
                "function"
        ) {

            const name =
                await Users.getNameUser(
                    userID
                );

            if (name) {
                return name;
            }
        }

    } catch (error) {

        console.log(
            "[MONEY] getNameUser:",
            error.message || error
        );
    }

    /*
     * Không lấy được tên
     */

    return "Người chơi";
}

/*
 * =========================================================
 * RUN
 * =========================================================
 */

module.exports.run = async function ({
    api,
    event,
    Users
}) {

    try {

        /*
         * Kiểm tra event
         */

        if (!event) {
            return;
        }

        const threadID =
            String(
                event.threadID || ""
            );

        const senderID =
            String(
                event.senderID || ""
            );

        if (
            !threadID ||
            !senderID
        ) {
            return;
        }

        /*
         * =================================================
         * XÁC ĐỊNH NGƯỜI DÙNG
         * =================================================
         */

        const targetID =
            getTargetID(
                event
            );

        /*
         * =================================================
         * LẤY TÊN
         * =================================================
         */

        const name =
            await getUserName(
                Users,
                targetID
            );

        /*
         * =================================================
         * ĐỌC DỮ LIỆU
         * =================================================
         */

        const db =
            loadData();

        /*
         * =================================================
         * LẤY DATA USER
         * =================================================
         *
         * GIỮ NGUYÊN:
         *
         * db[targetID]
         *
         */

        const user =
            db[targetID] || {};

        /*
         * =================================================
         * LẤY MONEY
         * =================================================
         *
         * GIỮ NGUYÊN:
         *
         * user.money
         *
         */

        const money =
            Number(
                user.money
            ) || 0;

        /*
         * =================================================
         * FORMAT
         * =================================================
         */

        const moneyText =
            formatNumber(
                money
            );

        /*
         * =================================================
         * KIỂM TRA BẢN THÂN / NGƯỜI KHÁC
         * =================================================
         */

        const isSelf =
            String(targetID) ===
            String(senderID);

        /*
         * =================================================
         * TẠO NỘI DUNG
         * =================================================
         */

        let message;

        if (isSelf) {

            message =
`💰 thông tin tài khoản

👤 tên: ${name}
🆔 id: ${targetID}

💵 số tiền hiện có: ${moneyText}$`;

        } else {

            message =
`💰 thông tin tài khoản

👤 tên: ${name}
🆔 id: ${targetID}

💵 số tiền hiện có: ${moneyText}$`;
        }

        /*
         * =================================================
         * GỬI TIN NHẮN
         * =================================================
         */

        return api.sendMessage(
            message,
            threadID,
            event.messageID
        );

    } catch (error) {

        /*
         * =================================================
         * CONSOLE ERROR
         * =================================================
         */

        console.log(
            "========================================"
        );

        console.log(
            "[MONEY ERROR]"
        );

        console.log(
            error
        );

        console.log(
            "========================================"
        );

        /*
         * =================================================
         * GỬI LỖI
         * =================================================
         */

        try {

            return api.sendMessage(
                "❌ không thể kiểm tra số tiền.\n\n" +
                "chi tiết lỗi: " +
                (
                    error.message ||
                    String(error)
                ),
                event.threadID,
                event.messageID
            );

        } catch (sendError) {

            console.log(
                "[MONEY SEND ERROR]",
                sendError
            );
        }
    }
};