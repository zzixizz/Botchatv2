"use strict";

const fs = require("fs-extra");
const path = require("path");

module.exports.config = {
    name: "rnamebot",
    version: "5.0.0",
    hasPermssion: 0,
    credits: "ChatGPT",
    description: "Đặt biệt danh bot trong tất cả nhóm",
    commandCategory: "ADMIN",
    usages: "setbotname",
    cooldowns: 10
};

module.exports.run = async function ({ api, event }) {

    const sleep = ms =>
        new Promise(resolve => setTimeout(resolve, ms));

    try {

        // ============================================
        // ĐỌC CONFIG
        // ============================================

        const configPath = path.join(
            process.cwd(),
            "config.json"
        );

        if (!fs.existsSync(configPath)) {
            return api.sendMessage(
                "❌ Không tìm thấy config.json.",
                event.threadID
            );
        }

        const config = fs.readJsonSync(configPath);

        // ============================================
        // KIỂM TRA ADMINBOT
        // ============================================

        const adminList = Array.isArray(config.ADMINBOT)
            ? config.ADMINBOT.map(id => String(id))
            : [];

        const senderID = String(event.senderID);

        if (!adminList.includes(senderID)) {

            return api.sendMessage(
                "⛔ Bạn không có quyền sử dụng lệnh này.\n\n" +
                "👑 Chỉ Admin Bot mới có thể sử dụng.",
                event.threadID
            );
        }

        // ============================================
        // PREFIX + BOTNAME
        // ============================================

        const prefix = String(
            config.PREFIX || "."
        ).trim();

        const botName = String(
            config.BOTNAME || ""
        ).trim();

        if (!botName) {
            return api.sendMessage(
                "❌ BOTNAME trong config.json đang trống.",
                event.threadID
            );
        }

        // ============================================
        // TẠO BIỆT DANH
        // ============================================

        const nickname =
            `[ ${prefix} ] • ${botName}`;

        // ============================================
        // LẤY BOT ID
        // ============================================

        let botID;

        try {
            botID = api.getCurrentUserID();
        } catch (err) {
            console.log(
                "[SETBOTNAME] getCurrentUserID:",
                err
            );
        }

        if (!botID) {
            return api.sendMessage(
                "❌ Không lấy được ID của bot.",
                event.threadID
            );
        }

        botID = String(botID);

        // ============================================
        // THÔNG BÁO BẮT ĐẦU
        // ============================================

        await new Promise(resolve => {

            api.sendMessage(
                `🔄 Đang cập nhật biệt danh bot...\n\n` +
                `🏷️ Biệt danh mới:\n${nickname}`,
                event.threadID,
                () => resolve()
            );

        });

        // ============================================
        // LẤY DANH SÁCH NHÓM
        // ============================================

        let threads;

        try {

            threads = await api.getThreadList(
                1000,
                null,
                ["INBOX"]
            );

        } catch (err) {

            console.log(
                "[SETBOTNAME] getThreadList:",
                err
            );

            return api.sendMessage(
                "❌ Không thể lấy danh sách nhóm.",
                event.threadID
            );
        }

        if (!Array.isArray(threads)) {

            return api.sendMessage(
                "❌ FCA trả về danh sách nhóm không hợp lệ.",
                event.threadID
            );
        }

        // ============================================
        // THỐNG KÊ
        // ============================================

        let total = 0;
        let success = 0;
        let failed = 0;

        // ============================================
        // DUYỆT NHÓM
        // ============================================

        for (const thread of threads) {

            try {

                const threadID =
                    thread.threadID ||
                    thread.threadFbId;

                if (!threadID) {
                    continue;
                }

                /*
                 * Bỏ qua chat cá nhân.
                 */

                if (
                    thread.isGroup === false &&
                    !Array.isArray(thread.participantIDs)
                ) {
                    continue;
                }

                total++;

                // ========================================
                // ĐỔI BIỆT DANH BOT
                // ========================================

                const changed =
                    await new Promise(resolve => {

                        try {

                            api.changeNickname(
                                nickname,
                                String(threadID),
                                botID,
                                err => {

                                    if (err) {

                                        console.log(
                                            `[SETBOTNAME] ❌ ${threadID}:`,
                                            err
                                        );

                                        resolve(false);

                                    } else {

                                        console.log(
                                            `[SETBOTNAME] ✅ ${threadID} -> ${nickname}`
                                        );

                                        resolve(true);
                                    }
                                }
                            );

                        } catch (err) {

                            console.log(
                                `[SETBOTNAME] ERROR ${threadID}:`,
                                err
                            );

                            resolve(false);
                        }

                    });

                // ========================================
                // THÔNG BÁO CHO NHÓM
                // ========================================

                if (changed) {

                    success++;

                    await sleep(500);

                    try {

                        await new Promise(resolve => {

                            api.sendMessage(
                                `🤖 BOT ĐÃ CẬP NHẬT BIỆT DANH\n\n` +
                                `🏷️ ${nickname}`,
                                String(threadID),
                                () => resolve()
                            );

                        });

                    } catch (err) {

                        console.log(
                            `[SETBOTNAME] Send error ${threadID}:`,
                            err
                        );
                    }

                } else {

                    failed++;
                }

                await sleep(1000);

            } catch (err) {

                failed++;

                console.log(
                    "[SETBOTNAME] Thread error:",
                    err
                );
            }
        }

        // ============================================
        // KẾT QUẢ
        // ============================================

        return api.sendMessage(

            `╭───────────╮\n` +
            `   🤖 SET BOT NAME\n` +
            `╰───────────╯\n\n` +

            `🏷️ Biệt danh:\n` +
            `${nickname}\n\n` +

            `📦 Tổng nhóm: ${total}\n` +
            `✅ Thành công: ${success}\n` +
            `❌ Thất bại: ${failed}`,

            event.threadID
        );

    } catch (err) {

        console.log(
            "[SETBOTNAME] ERROR:",
            err
        );

        return api.sendMessage(
            `❌ Lỗi:\n${err.message || err}`,
            event.threadID
        );
    }
};