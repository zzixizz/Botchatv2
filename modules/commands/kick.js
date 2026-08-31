module.exports.config = {
    name: "kick",
    version: "2.0.0",
    hasPermssion: 1,
    credits: "HungPrcd",
    description: "Kick thành viên bằng mention hoặc reply",
    commandCategory: "group",
    usages: ".kick @mention hoặc reply tin nhắn",
    cooldowns: 5
};

module.exports.run = async function ({ api, event }) {
    const threadID = event.threadID;

    try {
        let targetID = null;

        // ==============================
        // 1. ƯU TIÊN REPLY
        // ==============================
        if (
            event.messageReply &&
            event.messageReply.senderID
        ) {
            targetID = event.messageReply.senderID;
        }

        // ==============================
        // 2. NẾU KHÔNG REPLY → LẤY MENTION
        // ==============================
        if (
            !targetID &&
            event.mentions &&
            Object.keys(event.mentions).length > 0
        ) {
            targetID = Object.keys(event.mentions)[0];
        }

        // ==============================
        // 3. KHÔNG CÓ ĐỐI TƯỢNG
        // ==============================
        if (!targetID) {
            return api.sendMessage(
                "❌ Hãy @mention người cần kick hoặc reply tin nhắn của người đó.",
                threadID,
                event.messageID
            );
        }

        // ==============================
        // 4. KHÔNG CHO KICK BOT
        // ==============================
        const botID = api.getCurrentUserID();

        if (String(targetID) === String(botID)) {
            return api.sendMessage(
                "❌ Không thể kick chính bot.",
                threadID,
                event.messageID
            );
        }

        // ==============================
        // 5. KICK
        // ==============================
        api.removeUserFromGroup(
            targetID,
            threadID,
            error => {
                if (error) {
                    console.log("[KICK ERROR]", error);

                    return api.sendMessage(
                        "❌ Không thể kick thành viên này.\n" +
                        "Có thể bot không có quyền quản trị hoặc người này không còn trong nhóm.",
                        threadID,
                        event.messageID
                    );
                }

                console.log(
                    `[KICK] ${targetID} -> ${threadID}`
                );

                return api.sendMessage(
                    `✅ Đã kick thành viên.\n🆔 ID: ${targetID}`,
                    threadID
                );
            }
        );

    } catch (error) {
        console.log("[KICK ERROR]", error);

        return api.sendMessage(
            "❌ Đã xảy ra lỗi khi kick:\n" +
            error.message,
            threadID,
            event.messageID
        );
    }
};