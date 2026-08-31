"use strict";

const fs = require("fs-extra");
const path = require("path");

module.exports.config = {
    name: "pay",
    version: "2.0.0",
    hasPermssion: 0,
    credits: "Ai code && Modified",
    description: "Chuyển tiền cho người khác",
    commandCategory: "Nhóm",
    usages: "pay [Tag | Reply] [Coins]",
    cooldowns: 5
};

/*
 * =========================================================
 * ĐƯỜNG DẪN DỮ LIỆU
 * =========================================================
 *
 * Giữ giống lệnh money:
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
 * Tạo thư mục nếu chưa có
 */

try {
    fs.ensureDirSync(
        DATA_DIR
    );
} catch (error) {
    console.log(
        "[PAY] Không thể tạo thư mục data:",
        error.message || error
    );
}

/*
 * =========================================================
 * ĐỌC DATABASE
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
            "[PAY] Lỗi đọc pets.json:",
            error.message || error
        );

        return null;
    }
}

/*
 * =========================================================
 * LƯU DATABASE
 * =========================================================
 */

function saveData(data) {
    try {

        fs.writeJsonSync(
            PET_FILE,
            data,
            {
                spaces: 4
            }
        );

        return true;

    } catch (error) {

        console.log(
            "[PAY] Lỗi lưu pets.json:",
            error.message || error
        );

        return false;
    }
}

/*
 * =========================================================
 * FORMAT SỐ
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
 * LẤY ID NGƯỜI NHẬN
 * =========================================================
 */

function getReceiveID(event) {

    /*
     * Reply
     */

    if (
        event.messageReply &&
        event.messageReply.senderID
    ) {
        return String(
            event.messageReply.senderID
        );
    }

    /*
     * Tag
     */

    const mentions =
        event.mentions || {};

    const mentionIDs =
        Object.keys(
            mentions
        );

    if (
        mentionIDs.length > 0
    ) {
        return String(
            mentionIDs[0]
        );
    }

    return null;
}

/*
 * =========================================================
 * LẤY SỐ TIỀN
 * =========================================================
 */

function getAmount(
    event,
    args
) {

    /*
     * Reply:
     *
     * .pay 5000
     *
     */

    if (
        event.messageReply &&
        event.messageReply.senderID
    ) {

        return Number(
            args[0]
        );
    }

    /*
     * Tag:
     *
     * .pay @user 5000
     *
     *
     * mentions có dạng:
     *
     * {
     *   "123456": "@user"
     * }
     *
     */

    const mentions =
        event.mentions || {};

    const mentionIDs =
        Object.keys(
            mentions
        );

    if (
        mentionIDs.length > 0
    ) {

        const receiveID =
            mentionIDs[0];

        const mentionName =
            String(
                mentions[receiveID] || ""
            );

        const nameLength =
            mentionName
                .trim()
                .split(/\s+/)
                .filter(Boolean)
                .length;

        return Number(
            args[nameLength]
        );
    }

    return NaN;
}

/*
 * =========================================================
 * RUN
 * =========================================================
 */

module.exports.run = async function ({
    event,
    api,
    args,
    Users
}) {

    try {

        const threadID =
            String(
                event.threadID || ""
            );

        const messageID =
            event.messageID;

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
         * KIỂM TRA NGƯỜI NHẬN
         * =================================================
         */

        const receiveID =
            getReceiveID(
                event
            );

        if (!receiveID) {

            return api.sendMessage(
                "cách dùng:\n" +
                "» pay + tag + số tiền\n" +
                "» reply tin nhắn + pay + số tiền\n\n" +
                "ví dụ:\n" +
                "» pay @user 5000\n" +
                "» reply người cần nhận rồi dùng: pay 5000",
                threadID,
                messageID
            );
        }

        /*
         * Không cho chuyển cho chính mình
         */

        if (
            receiveID ===
            senderID
        ) {

            return api.sendMessage(
                "❌ bạn không thể chuyển tiền cho chính mình.",
                threadID,
                messageID
            );
        }

        /*
         * =================================================
         * LẤY SỐ TIỀN
         * =================================================
         */

        const amount =
            getAmount(
                event,
                args
            );

        if (
            !Number.isFinite(amount) ||
            amount <= 0
        ) {

            return api.sendMessage(
                "❌ số tiền phải là một số lớn hơn 0.",
                threadID,
                messageID
            );
        }

        /*
         * Chỉ nhận số nguyên
         */

        if (
            !Number.isInteger(
                amount
            )
        ) {

            return api.sendMessage(
                "❌ số tiền phải là số nguyên.",
                threadID,
                messageID
            );
        }

        /*
         * =================================================
         * ĐỌC DATABASE
         * =================================================
         */

        const db =
            loadData();

        if (!db) {

            return api.sendMessage(
                "❌ không thể đọc dữ liệu tiền.",
                threadID,
                messageID
            );
        }

        /*
         * =================================================
         * TẠO TÀI KHOẢN NẾU CHƯA CÓ
         * =================================================
         */

        if (
            !db[senderID] ||
            typeof db[senderID] !== "object"
        ) {
            db[senderID] = {};
        }

        if (
            !db[receiveID] ||
            typeof db[receiveID] !== "object"
        ) {
            db[receiveID] = {};
        }

        /*
         * =================================================
         * LẤY SỐ DƯ
         * =================================================
         */

        const senderBalance =
            Number(
                db[senderID].money
            ) || 0;

        const receiveBalance =
            Number(
                db[receiveID].money
            ) || 0;

        /*
         * =================================================
         * KIỂM TRA SỐ DƯ
         * =================================================
         */

        if (
            amount >
            senderBalance
        ) {

            return api.sendMessage(
                `❌ bạn không đủ tiền.\n\n` +
                `💰 số dư hiện tại: ${formatNumber(senderBalance)}$\n` +
                `💸 số tiền muốn chuyển: ${formatNumber(amount)}$`,
                threadID,
                messageID
            );
        }

        /*
         * =================================================
         * TRỪ TIỀN NGƯỜI GỬI
         * =================================================
         */

        const newSenderBalance =
            senderBalance -
            amount;

        /*
         * =================================================
         * CỘNG TIỀN NGƯỜI NHẬN
         * =================================================
         */

        const newReceiveBalance =
            receiveBalance +
            amount;

        /*
         * =================================================
         * CẬP NHẬT DATABASE
         * =================================================
         */

        db[senderID].money =
            newSenderBalance;

        db[receiveID].money =
            newReceiveBalance;

        /*
         * =================================================
         * LƯU FILE
         * =================================================
         */

        const saved =
            saveData(
                db
            );

        if (!saved) {

            return api.sendMessage(
                "❌ không thể lưu giao dịch. tiền chưa được chuyển.",
                threadID,
                messageID
            );
        }

        /*
         * =================================================
         * LẤY TÊN NGƯỜI NHẬN
         * =================================================
         */

        let receiveName =
            "người nhận";

        try {

            if (
                Users &&
                typeof Users.getNameUser ===
                    "function"
            ) {

                const name =
                    await Users.getNameUser(
                        receiveID
                    );

                if (name) {
                    receiveName =
                        name;
                }
            }

        } catch (error) {

            console.log(
                "[PAY] Không lấy được tên:",
                error.message || error
            );
        }

        /*
         * =================================================
         * THÔNG BÁO THÀNH CÔNG
         * =================================================
         */

        const message =
`💸 chuyển tiền thành công

👤 người nhận: ${receiveName}
💰 số tiền: ${formatNumber(amount)}$

💵 số dư còn lại:
${formatNumber(newSenderBalance)}$`;

        return api.sendMessage(
            message,
            threadID,
            messageID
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
            "[PAY ERROR]"
        );

        console.log(
            error
        );

        console.log(
            "========================================"
        );

        return api.sendMessage(
            "❌ đã xảy ra lỗi khi chuyển tiền.\n\n" +
            "chi tiết: " +
            (
                error.message ||
                String(error)
            ),
            event.threadID,
            event.messageID
        );
    }
};