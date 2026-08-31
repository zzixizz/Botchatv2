"use strict";

const fs = require("fs-extra");
const path = require("path");

/*
 * =========================================================
 * CONFIG
 * =========================================================
 */

module.exports.config = {
    name: "cuop",
    version: "3.0.0",
    hasPermssion: 0,
    credits: "ChatGPT",
    description: "Cướp tiền người chơi",
    commandCategory: "GAME",
    usages: "[@tag / reply]",
    cooldowns: 5
};

/*
 * =========================================================
 * DATA
 * =========================================================
 */

const DATA_DIR = path.join(__dirname, "../data");
const PET_FILE = path.join(DATA_DIR, "pets.json");

fs.ensureDirSync(DATA_DIR);

/*
 * =========================================================
 * LOAD DATABASE
 * =========================================================
 */

function loadDB() {
    try {
        if (!fs.existsSync(PET_FILE)) {
            fs.writeJsonSync(
                PET_FILE,
                {},
                {
                    spaces: 4
                }
            );

            return {};
        }

        const data = fs.readJsonSync(PET_FILE);

        if (
            !data ||
            typeof data !== "object" ||
            Array.isArray(data)
        ) {
            return {};
        }

        return data;

    } catch (error) {

        console.error(
            "[CUOP] Lỗi đọc pets.json:",
            error
        );

        return {};
    }
}

/*
 * =========================================================
 * SAVE DATABASE
 * =========================================================
 */

function saveDB(db) {
    try {

        fs.writeJsonSync(
            PET_FILE,
            db,
            {
                spaces: 4
            }
        );

        return true;

    } catch (error) {

        console.error(
            "[CUOP] Lỗi ghi pets.json:",
            error
        );

        return false;
    }
}

/*
 * =========================================================
 * FORMAT MONEY
 * =========================================================
 */

function formatMoney(number) {

    return Math.floor(
        Number(number) || 0
    )
        .toString()
        .replace(
            /\B(?=(\d{3})+(?!\d))/g,
            "."
        );
}

/*
 * =========================================================
 * FORMAT TIME
 * =========================================================
 */

function formatTime(ms) {

    const totalSeconds =
        Math.max(
            0,
            Math.ceil(ms / 1000)
        );

    const minutes =
        Math.floor(
            totalSeconds / 60
        );

    const seconds =
        totalSeconds % 60;

    return (
        minutes +
        " phút " +
        String(seconds).padStart(2, "0") +
        " giây"
    );
}

/*
 * =========================================================
 * GET RELEASE TIME
 * =========================================================
 */

function getReleaseTime(timestamp) {

    const date =
        new Date(timestamp);

    const hh =
        String(
            date.getHours()
        ).padStart(2, "0");

    const mm =
        String(
            date.getMinutes()
        ).padStart(2, "0");

    const ss =
        String(
            date.getSeconds()
        ).padStart(2, "0");

    return `${hh}:${mm}:${ss}`;
}

/*
 * =========================================================
 * GET USER NAME
 * =========================================================
 */

async function getUserName(
    Users,
    userID
) {

    try {

        const data =
            await Users.getData(
                String(userID)
            );

        if (
            data &&
            data.name
        ) {
            return data.name;
        }

    } catch (e) {}

    return "Người chơi";
}

/*
 * =========================================================
 * GET TARGET
 *
 * Hỗ trợ:
 *
 * .cuop @tag
 *
 * .cuop reply
 *
 * =========================================================
 */

function getTargetID(event) {

    /*
     * REPLY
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
     * TAG
     */

    if (
        event.mentions &&
        Object.keys(event.mentions).length > 0
    ) {

        return String(
            Object.keys(
                event.mentions
            )[0]
        );
    }

    return null;
}

/*
 * =========================================================
 * CHECK REPLY BOT
 * =========================================================
 */

function isReplyToBot(
    event,
    botID
) {

    if (
        !event.messageReply ||
        !event.messageReply.senderID
    ) {
        return false;
    }

    return (
        String(
            event.messageReply.senderID
        ) ===
        String(botID)
    );
}

/*
 * =========================================================
 * MAIN
 * =========================================================
 */

module.exports.run = async function({
    api,
    event,
    Users
}) {

    try {

        const threadID =
            event.threadID;

        const messageID =
            event.messageID;

        const senderID =
            String(
                event.senderID
            );

        /*
         * =====================================================
         * BOT ID
         * =====================================================
         */

        const botID =
            String(
                api.getCurrentUserID()
            );

        /*
         * =====================================================
         * LOAD DB
         * =====================================================
         */

        const db =
            loadDB();

        /*
         * =====================================================
         * INIT USER
         * =====================================================
         */

        if (!db[senderID]) {
            db[senderID] = {};
        }

        /*
         * =====================================================
         * CHECK NGƯỜI DÙNG ĐANG Ở TÙ
         * =====================================================
         */

        const jailUntil =
            Number(
                db[senderID].cuopJailUntil
            ) || 0;

        if (
            jailUntil > Date.now()
        ) {

            return api.sendMessage(
                "🌸 ĐANG Ở TRONG TÙ 🌸\n" +
                "👮 Bạn vẫn đang bị giam giữ!\n" +
                "⛓️ Thời gian còn lại: " +
                formatTime(
                    jailUntil -
                    Date.now()
                ) +
                "\n" +
                "🚫 Không thể sử dụng .cuop lúc này.\n" +
                "🕐 Được thả lúc: " +
                getReleaseTime(
                    jailUntil
                ),
                threadID,
                messageID
            );
        }

        /*
         * =====================================================
         * XÓA TÙ ĐÃ HẾT HẠN
         * =====================================================
         */

        if (
            db[senderID].cuopJailUntil
        ) {

            delete db[
                senderID
            ].cuopJailUntil;

            saveDB(db);
        }

        /*
         * =====================================================
         * ĐẶC BIỆT:
         *
         * REPLY TIN NHẮN CỦA BOT
         *
         * => BỎ TÙ TRỰC TIẾP
         * =====================================================
         */

        if (
            isReplyToBot(
                event,
                botID
            )
        ) {

            const jailTime =
                30 * 60 * 1000;

            const releaseTime =
                Date.now() +
                jailTime;

            db[senderID].cuopJailUntil =
                releaseTime;

            if (!saveDB(db)) {

                return api.sendMessage(
                    "❌ Không thể lưu trạng thái tù.",
                    threadID,
                    messageID
                );
            }

            return api.sendMessage(
                "[ 𝗠𝗢𝗗𝗘 ] - Còn định cướp tiền của tao à 😼\n" +
                "⛓️ Bỏ tù 30 phút cho chừa nhé\n" +
                "🕐 Được thả lúc: " +
                getReleaseTime(
                    releaseTime
                ),
                threadID,
                messageID
            );
        }

        /*
         * =====================================================
         * TARGET
         * =====================================================
         */

        const targetID =
            getTargetID(event);

        if (!targetID) {

            return api.sendMessage(
                "🌸 CƯỚP 🌸\n" +
                "👤 Vui lòng tag người muốn cướp hoặc reply tin nhắn của người đó.",
                threadID,
                messageID
            );
        }

        /*
         * =====================================================
         * KHÔNG CƯỚP CHÍNH MÌNH
         * =====================================================
         */

        if (
            String(targetID) ===
            String(senderID)
        ) {

            return api.sendMessage(
                "🌸 CƯỚP 🌸\n" +
                "👤 Bạn có bệnh à mà cướp chính mình ?",
                threadID,
                messageID
            );
        }

        /*
         * =====================================================
         * BOT
         *
         * Trường hợp tag trực tiếp bot:
         * .cuop @bot
         *
         * Cũng bỏ tù trực tiếp.
         * =====================================================
         */

        if (
            String(targetID) ===
            botID
        ) {

            const jailTime =
                30 * 60 * 1000;

            const releaseTime =
                Date.now() +
                jailTime;

            db[senderID].cuopJailUntil =
                releaseTime;

            if (!saveDB(db)) {

                return api.sendMessage(
                    "❌ Không thể lưu trạng thái tù.",
                    threadID,
                    messageID
                );
            }

            return api.sendMessage(
                "[ 𝗠𝗢𝗗𝗘 ] - Còn định cướp tiền của tao à 😼\n" +
                "⛓️ Bỏ tù 30 phút cho chừa nhé\n" +
                "🕐 Được thả lúc: " +
                getReleaseTime(
                    releaseTime
                ),
                threadID,
                messageID
            );
        }

        /*
         * =====================================================
         * INIT TARGET
         * =====================================================
         */

        if (!db[targetID]) {
            db[targetID] = {};
        }

        /*
         * =====================================================
         * TIỀN
         * =====================================================
         */

        const money1 =
            Math.floor(
                Number(
                    db[senderID].money
                ) || 0
            );

        const money2 =
            Math.floor(
                Number(
                    db[targetID].money
                ) || 0
            );

        /*
         * =====================================================
         * NGƯỜI CƯỚP KHÔNG CÓ TIỀN
         * =====================================================
         */

        if (
            money1 < 1
        ) {

            return api.sendMessage(
                "🌸 CƯỚP 🌸\n" +
                "💸 Bạn không có tiền để thực hiện phi vụ cướp.",
                threadID,
                messageID
            );
        }

        /*
         * =====================================================
         * MỤC TIÊU KHÔNG CÓ TIỀN
         * =====================================================
         */

        if (
            money2 < 1
        ) {

            const targetName =
                await getUserName(
                    Users,
                    targetID
                );

            return api.sendMessage(
                "🌸 CƯỚP 🌸\n" +
                "👤 " +
                targetName +
                "Đối tượng nghèo hơn mày nữa!",
                threadID,
                messageID
            );
        }

        /*
         * =====================================================
         * RANDOM
         *
         * 1 - 40  : THÀNH CÔNG
         * 41 - 50 : BỊ BẮT
         * 51 - 100: THẤT BẠI
         * =====================================================
         */

        const random =
            Math.floor(
                Math.random() * 100
            ) + 1;

        const targetName =
            await getUserName(
                Users,
                targetID
            );

        /*
         * =====================================================
         * 40% CƯỚP THÀNH CÔNG
         * =====================================================
         */

        if (
            random <= 40
        ) {

            const phan =
                money2 < 10000
                    ? 4
                    : 8;

            let stolen =
                Math.floor(
                    Math.random() *
                    (money2 / phan)
                ) + 1;

            stolen =
                Math.min(
                    stolen,
                    money2
                );

            db[targetID].money =
                money2 -
                stolen;

            db[senderID].money =
                money1 +
                stolen;

            if (!saveDB(db)) {

                return api.sendMessage(
                    "❌ Không thể cập nhật tiền PET.",
                    threadID,
                    messageID
                );
            }

            return api.sendMessage(
                "🌸 CƯỚP THÀNH CÔNG 🌸\n" +
                "👤 Mục tiêu: " +
                targetName +
                "\n" +
                "💰 Số tiền cướp được: " +
                formatMoney(stolen) +
                "đ\n" +
                "💵 Tiền của bạn: " +
                formatMoney(
                    db[senderID].money
                ) +
                "đ\n" +
                "💸 Tiền mục tiêu còn: " +
                formatMoney(
                    db[targetID].money
                ) +
                "đ\n" +
                "🎲 Tỷ lệ: Thành công 40% | Bị bắt 10% | Thất bại 50%.",
                threadID,
                messageID
            );
        }

        /*
         * =====================================================
         * 10% BỊ BẮT
         * =====================================================
         */

        if (
            random <= 50
        ) {

            const jailTime =
                30 * 60 * 1000;

            const releaseTime =
                Date.now() +
                jailTime;

            db[senderID].cuopJailUntil =
                releaseTime;

            if (!saveDB(db)) {

                return api.sendMessage(
                    "❌ Không thể lưu trạng thái tù.",
                    threadID,
                    messageID
                );
            }

            return api.sendMessage(
                "🌸 CÔNG AN BẮT GIỮ 🌸\n" +
                "👤 Mục tiêu: " +
                targetName +
                "\n" +
                "👮 Bạn đã bị công an bắt khi đang cướp!\n" +
                "⛓️ Thời gian ngồi tù: 30 phút\n" +
                "🚫 Trong thời gian này bạn không thể sử dụng .cuop.\n" +
                "🕐 Được thả lúc: " +
                getReleaseTime(
                    releaseTime
                ) +
                "\n" +
                "🎲 Tỷ lệ bị bắt: 10%",
                threadID,
                messageID
            );
        }

        /*
         * =====================================================
         * 50% THẤT BẠI
         * =====================================================
         */

        const phanMat =
            money1 < 10000
                ? 4
                : 8;

        let lost =
            Math.floor(
                Math.random() *
                (money1 / phanMat)
            ) + 1;

        lost =
            Math.min(
                lost,
                money1
            );

        db[senderID].money =
            money1 -
            lost;

        db[targetID].money =
            money2 +
            lost;

        if (!saveDB(db)) {

            return api.sendMessage(
                "❌ Không thể cập nhật tiền PET.",
                threadID,
                messageID
            );
        }

        return api.sendMessage(
            "🌸 CƯỚP THẤT BẠI 🌸\n" +
            "👤 Mục tiêu: Bạn đã bị " +
            targetName +
            " gõ vào đầu\n" +
            "💸 Bạn bị mất: " +
            formatMoney(lost) +
            "đ\n" +
            "💵 Tiền còn lại: " +
            formatMoney(
                db[senderID].money
            ) +
            "đ\n" +
            "🎲 Bạn đã rơi vào tỷ lệ thất bại 50%.",
            threadID,
            messageID
        );

    } catch (error) {

        console.error(
            "[CUOP ERROR]",
            error
        );

        return api.sendMessage(
            "❌ Đã xảy ra lỗi khi thực hiện vụ cướp.",
            event.threadID,
            event.messageID
        );
    }
};