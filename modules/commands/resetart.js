"use strict";

module.exports.config = {
    name: "resetart",
    version: "4.0.0",
    hasPermssion: 3,
    credits: "Aanh",
    description: "Khởi động lại bot",
    commandCategory: "ADMIN",
    usages: "",
    cooldowns: 5
};

module.exports.run = async function ({ api, event }) {

    const threadID = event.threadID;

    try {

        console.log(
            `[RESETART] Yêu cầu restart từ ${event.senderID}`
        );

        api.sendMessage(
            "🔄 Bot đang khởi động lại...\n" +
            "⏳ Vui lòng chờ khoảng 5 giây.",
            threadID,
            (error) => {

                if (error) {
                    console.error(
                        "[RESETART] Lỗi gửi thông báo:",
                        error
                    );
                }

                setTimeout(() => {

                    console.log(
                        "[RESETART] Đang tắt main.js..."
                    );

                    /*
                     * Không spawn main.js ở đây.
                     *
                     * start.js sẽ phát hiện main.js
                     * đã thoát và tự động chạy lại.
                     */

                    process.exit(0);

                }, 1500);
            }
        );

    } catch (error) {

        console.error(
            "[RESETART] Lỗi:",
            error
        );

        try {

            api.sendMessage(
                "❌ Không thể restart bot.\n" +
                `Lỗi: ${error.message}`,
                threadID
            );

        } catch (e) {
            console.error(
                "[RESETART] Không thể gửi lỗi:",
                e
            );
        }
    }
};