"use strict";

module.exports.config = {
    name: "box",
    version: "1.3.0",
    hasPermssion: 0,
    credits: "Modified",
    description: "Cài đặt và xem thông tin nhóm",
    commandCategory: "Nhóm",
    usages: "id | name | me setqtv | setqtv | emoji | image | info",
    cooldowns: 1
};

const fs = require("fs-extra");
const request = require("request");
const path = require("path");

function getID(id) {
    return String(id || "");
}

function getBotID(api) {
    try {
        return getID(api.getCurrentUserID());
    } catch (e) {
        return "";
    }
}

function getAdmins(threadInfo) {
    if (!threadInfo || !Array.isArray(threadInfo.adminIDs)) {
        return [];
    }

    return threadInfo.adminIDs.map(item => {
        if (typeof item === "object" && item !== null) {
            return getID(
                item.id ||
                item.userID ||
                item.uid ||
                item.userId
            );
        }

        return getID(item);
    }).filter(Boolean);
}

function isAdmin(threadInfo, userID) {
    return getAdmins(threadInfo).includes(getID(userID));
}

function getPrefix() {
    return global.config && global.config.PREFIX
        ? global.config.PREFIX
        : ".";
}

function getTotalMessages(threadID, api) {
    try {
        const filePath = path.join(
            __dirname,
            "tuongtac",
            "checktt",
            `${threadID}.json`
        );

        if (!fs.existsSync(filePath)) {
            return 0;
        }

        const data = fs.readJsonSync(filePath);

        if (!data || !Array.isArray(data.total)) {
            return 0;
        }

        const botID = getBotID(api);

        return data.total.reduce((total, user) => {
            if (!user) return total;

            const userID = getID(user.id);

            if (botID && userID === botID) {
                return total;
            }

            return total + (Number(user.count) || 0);
        }, 0);

    } catch (e) {
        console.error("[BOX] getTotalMessages:", e);
        return 0;
    }
}

module.exports.run = async function ({
    api,
    event,
    args
}) {

    const threadID = getID(event.threadID);

    if (!threadID) return;

    /*
     * Nếu args không tồn tại thì tạo mảng rỗng.
     */
    args = Array.isArray(args) ? args : [];

    /*
     * Lấy lệnh đầu tiên.
     */
    const command = getID(args[0]).toLowerCase();

    /*
     * =====================================================
     * HELP
     * =====================================================
     */

    if (!command) {
        return api.sendMessage(
            `📦 BOX

${getPrefix()}box id
${getPrefix()}box name
${getPrefix()}box info
${getPrefix()}box me setqtv
${getPrefix()}box setqtv
${getPrefix()}box emoji ❤️
${getPrefix()}box image`,
            threadID
        );
    }

    let threadInfo;

    try {
        threadInfo = await api.getThreadInfo(threadID);
    } catch (e) {
        console.error("[BOX] getThreadInfo:", e);

        return api.sendMessage(
            "❌ Không thể lấy thông tin nhóm.",
            threadID
        );
    }

    /*
     * =====================================================
     * ID
     * =====================================================
     */

    if (command === "id") {
        return api.sendMessage(
            `🆔 ID nhóm: ${threadID}`,
            threadID
        );
    }

    /*
     * =====================================================
     * NAME
     * =====================================================
     */

    if (command === "name") {
        return api.sendMessage(
            `🌐 Tên nhóm: ${threadInfo.threadName || "Không có tên"}`,
            threadID
        );
    }

    /*
     * =====================================================
     * INFO
     * =====================================================
     */

    if (command === "info") {

        const admins = getAdmins(threadInfo);

        const members = Array.isArray(threadInfo.userInfo)
            ? threadInfo.userInfo
            : [];

        let male = 0;
        let female = 0;

        for (const user of members) {
            if (!user) continue;

            if (user.gender === "MALE") {
                male++;
            }

            if (user.gender === "FEMALE") {
                female++;
            }
        }

        const memberCount =
            Array.isArray(threadInfo.participantIDs)
                ? threadInfo.participantIDs.length
                : members.length;

        const totalMessages =
            getTotalMessages(threadID, api);

        return api.sendMessage(
            `=== [ THÔNG TIN NHÓM ] ===

🌐 Tên nhóm: ${threadInfo.threadName || "Không có tên"}
🆔 ID nhóm: ${threadID}
👥 Thành viên: ${memberCount}
👨 Nam: ${male}
👩 Nữ: ${female}
🛡️ Quản trị viên: ${admins.length}
🔑 Prefix: ${getPrefix()}
💬 Tổng tin nhắn: ${totalMessages}`,
            threadID
        );
    }

    /*
     * =====================================================
     * ME SET QTV
     * =====================================================
     */

    if (
        command === "me" &&
        getID(args[1]).toLowerCase() === "setqtv"
    ) {

        const senderID = getID(event.senderID);

        const botAdmins =
            global.config &&
            Array.isArray(global.config.ADMINBOT)
                ? global.config.ADMINBOT.map(getID)
                : [];

        if (!botAdmins.includes(senderID)) {
            return api.sendMessage(
                "❌ Bạn không có quyền sử dụng chức năng này.",
                threadID
            );
        }

        const admins = getAdmins(threadInfo);

        if (admins.includes(senderID)) {
            return api.sendMessage(
                "ℹ️ Bạn đã là quản trị viên nhóm.",
                threadID
            );
        }

        try {

            /*
             * API FCA:
             * changeAdminStatus(threadID, userID, status)
             */

            await api.changeAdminStatus(
                threadID,
                senderID,
                true
            );

            return api.sendMessage(
                "✅ Đã thêm bạn làm quản trị viên nhóm.",
                threadID
            );

        } catch (e) {

            console.error("[BOX] me setqtv:", e);

            return api.sendMessage(
                "❌ Không thể thêm bạn làm quản trị viên.",
                threadID
            );
        }
    }

    /*
     * =====================================================
     * SET QTV
     * =====================================================
     */

    if (command === "setqtv") {

        const senderID = getID(event.senderID);

        if (!isAdmin(threadInfo, senderID)) {
            return api.sendMessage(
                "❌ Chỉ quản trị viên nhóm mới được sử dụng lệnh này.",
                threadID
            );
        }

        let targetID = null;

        /*
         * Ưu tiên reply.
         */

        if (
            event.messageReply &&
            event.messageReply.senderID
        ) {
            targetID =
                getID(event.messageReply.senderID);
        }

        /*
         * Nếu không reply thì lấy người tag.
         */

        if (
            !targetID &&
            event.mentions &&
            Object.keys(event.mentions).length > 0
        ) {
            targetID =
                getID(
                    Object.keys(event.mentions)[0]
                );
        }

        if (!targetID) {
            return api.sendMessage(
                "❌ Hãy tag hoặc reply người cần thêm quản trị viên.",
                threadID
            );
        }

        try {

            await api.changeAdminStatus(
                threadID,
                targetID,
                true
            );

            return api.sendMessage(
                "✅ Đã thêm thành viên làm quản trị viên.",
                threadID
            );

        } catch (e) {

            console.error("[BOX] setqtv:", e);

            return api.sendMessage(
                "❌ Không thể thêm thành viên làm quản trị viên.",
                threadID
            );
        }
    }

    /*
     * =====================================================
     * EMOJI
     * =====================================================
     */

    if (command === "emoji") {

        const emoji =
            args.slice(1).join(" ").trim();

        if (!emoji) {
            return api.sendMessage(
                `❌ Vui lòng nhập emoji.

Ví dụ:
${getPrefix()}box emoji ❤️`,
                threadID
            );
        }

        try {

            await api.changeThreadEmoji(
                emoji,
                threadID
            );

            return api.sendMessage(
                `✅ Đã đổi emoji nhóm thành ${emoji}`,
                threadID
            );

        } catch (e) {

            console.error("[BOX] emoji:", e);

            return api.sendMessage(
                "❌ Không thể đổi emoji nhóm.",
                threadID
            );
        }
    }

    /*
     * =====================================================
     * IMAGE
     * =====================================================
     */

    if (command === "image") {

        if (
            !event.messageReply ||
            !Array.isArray(
                event.messageReply.attachments
            ) ||
            event.messageReply.attachments.length === 0
        ) {
            return api.sendMessage(
                "❌ Hãy reply một tin nhắn có ảnh.",
                threadID
            );
        }

        const attachment =
            event.messageReply.attachments.find(
                item =>
                    item &&
                    item.type === "photo" &&
                    item.url
            ) ||
            event.messageReply.attachments.find(
                item =>
                    item &&
                    item.url
            );

        if (!attachment || !attachment.url) {
            return api.sendMessage(
                "❌ Không tìm thấy ảnh.",
                threadID
            );
        }

        const cacheDir =
            path.join(
                __dirname,
                "cache"
            );

        fs.ensureDirSync(cacheDir);

        const imagePath =
            path.join(
                cacheDir,
                `box_${Date.now()}.jpg`
            );

        await api.sendMessage(
            "⏳ Đang đổi ảnh nhóm...",
            threadID
        );

        try {

            await new Promise((resolve, reject) => {

                request
                    .get(attachment.url)
                    .on("error", reject)
                    .pipe(
                        fs.createWriteStream(imagePath)
                    )
                    .on("finish", resolve)
                    .on("error", reject);

            });

            await new Promise((resolve, reject) => {

                api.changeGroupImage(
                    fs.createReadStream(imagePath),
                    threadID,
                    err => {
                        if (err) {
                            return reject(err);
                        }

                        resolve();
                    }
                );

            });

            return api.sendMessage(
                "✅ Đã đổi ảnh nhóm thành công.",
                threadID
            );

        } catch (e) {

            console.error("[BOX] image:", e);

            return api.sendMessage(
                "❌ Không thể đổi ảnh nhóm.",
                threadID
            );

        } finally {

            try {
                if (fs.existsSync(imagePath)) {
                    fs.unlinkSync(imagePath);
                }
            } catch (e) {}

        }
    }

    /*
     * =====================================================
     * KHÔNG ĐÚNG LỆNH
     * =====================================================
     */

    return api.sendMessage(
        `❌ Lệnh không hợp lệ.

Dùng:
${getPrefix()}box id
${getPrefix()}box name
${getPrefix()}box info
${getPrefix()}box me setqtv
${getPrefix()}box setqtv
${getPrefix()}box emoji ❤️
${getPrefix()}box image`,
        threadID
    );
};