"use strict";

const fs = require("fs");
const path = require("path");

const cacheDir = path.join(__dirname, "cache");
const dataFile = path.join(cacheDir, "tinder.json");

if (!fs.existsSync(cacheDir)) {
    fs.mkdirSync(cacheDir, { recursive: true });
}

function loadData() {
    try {
        if (!fs.existsSync(dataFile)) {
            fs.writeFileSync(dataFile, "{}");
        }

        return JSON.parse(
            fs.readFileSync(dataFile, "utf8")
        );
    } catch (e) {
        return {};
    }
}

function saveData(data) {
    fs.writeFileSync(
        dataFile,
        JSON.stringify(data, null, 2),
        "utf8"
    );
}

function makeKey(threadID, user1, user2) {
    return (
        String(threadID) +
        "_" +
        [String(user1), String(user2)]
            .sort()
            .join("_")
    );
}

function findPair(data, threadID, userID) {
    for (const key of Object.keys(data)) {
        const pair = data[key];

        if (!pair) continue;

        if (
            String(pair.threadID) === String(threadID) &&
            (
                String(pair.user1) === String(userID) ||
                String(pair.user2) === String(userID)
            )
        ) {
            return {
                key,
                pair
            };
        }
    }

    return null;
}

function getDating(data, threadID, userID) {
    const result = findPair(
        data,
        threadID,
        userID
    );

    if (
        result &&
        result.pair.status === "dating"
    ) {
        return result;
    }

    return null;
}

function convertGender(gender) {

    if (
        gender === 1 ||
        gender === "1"
    ) {
        return "Nữ";
    }

    if (
        gender === 2 ||
        gender === "2"
    ) {
        return "Nam";
    }

    if (typeof gender === "string") {

        const g =
            gender.toLowerCase().trim();

        if (
            g === "male" ||
            g === "nam"
        ) {
            return "Nam";
        }

        if (
            g === "female" ||
            g === "nữ" ||
            g === "nu"
        ) {
            return "Nữ";
        }
    }

    return "Không xác định";
}

function getName(info, userID) {

    userID = String(userID);

    if (
        info.nicknames &&
        typeof info.nicknames === "object" &&
        info.nicknames[userID]
    ) {
        return info.nicknames[userID];
    }

    if (
        Array.isArray(info.userInfo)
    ) {
        const user =
            info.userInfo.find(
                x =>
                    String(x.id) === userID
            );

        if (
            user &&
            user.name
        ) {
            return user.name;
        }
    }

    if (
        Array.isArray(info.participants)
    ) {
        const user =
            info.participants.find(
                x =>
                    String(
                        x.userID || x.id
                    ) === userID
            );

        if (
            user &&
            user.name
        ) {
            return user.name;
        }
    }

    return "Người ấy";
}

function getGender(info, userID) {

    userID = String(userID);

    if (
        Array.isArray(info.userInfo)
    ) {
        const user =
            info.userInfo.find(
                x =>
                    String(x.id) === userID
            );

        if (
            user &&
            user.gender !== undefined
        ) {
            return convertGender(
                user.gender
            );
        }
    }

    if (
        Array.isArray(info.participants)
    ) {
        const user =
            info.participants.find(
                x =>
                    String(
                        x.userID || x.id
                    ) === userID
            );

        if (
            user &&
            user.gender !== undefined
        ) {
            return convertGender(
                user.gender
            );
        }
    }

    return "Không xác định";
}

function getPercent() {
    return Math.floor(
        Math.random() * 41
    ) + 60;
}

function getDays(startDate) {

    if (!startDate) {
        return 0;
    }

    const start =
        new Date(startDate).getTime();

    if (isNaN(start)) {
        return 0;
    }

    return Math.max(
        0,
        Math.floor(
            (Date.now() - start) /
            86400000
        )
    );
}

module.exports.config = {
    name: "tinder",
    version: "12.0.0",
    hasPermssion: 0,
    credits: "ChatGPT",
    description: "Tinder ghép đôi theo giới tính",
    commandCategory: "Tình Yêu",
    usages: ".tinder nam | .tinder nữ | .tinder info | .tinder chia tay",
    cooldowns: 5
};

module.exports.run = function ({
    api,
    event
}) {

    const threadID =
        String(event.threadID);

    const senderID =
        String(event.senderID);

    const data =
        loadData();

    const args =
        String(event.body || "")
            .trim()
            .split(/\s+/)
            .slice(1);

    const command =
        args[0]
            ? args[0].toLowerCase()
            : "";

    // ==========================================
    // INFO
    // ==========================================

    if (command === "info") {

        const dating =
            getDating(
                data,
                threadID,
                senderID
            );

        if (!dating) {
            return api.sendMessage(
                "💔 Bạn hiện chưa có người yêu.\n\n" +
                "💡 Dùng .tinder nam hoặc .tinder nữ để tìm người.",
                threadID,
                event.messageID
            );
        }

        const pair =
            dating.pair;

        const isUser1 =
            String(pair.user1) === senderID;

        const loverID =
            isUser1
                ? pair.user2
                : pair.user1;

        const loverName =
            isUser1
                ? pair.name2
                : pair.name1;

        const loverGender =
            isUser1
                ? pair.gender2
                : pair.gender1;

        const myName =
            isUser1
                ? pair.name1
                : pair.name2;

        const days =
            getDays(pair.startDate);

        return api.sendMessage(
            {
                body:
                    "💖━━━━ THÔNG TIN HẸN HÒ ━━━━💖\n\n" +

                    "👤 Bạn: " +
                    myName +
                    "\n\n" +

                    "💑 Người yêu: @" +
                    loverName +
                    "\n" +

                    "⚧️ Giới tính: " +
                    loverGender +
                    "\n\n" +

                    "💯 Độ hợp đôi: " +
                    pair.percent +
                    "%\n" +

                    "📅 Bắt đầu: " +
                    pair.startDateText +
                    "\n" +

                    "⏰ Đã hẹn hò: " +
                    days +
                    " ngày\n\n" +

                    "❤️ Chúc hai bạn luôn hạnh phúc!",

                mentions: [
                    {
                        tag:
                            "@" + loverName,
                        id:
                            String(loverID)
                    }
                ]
            },
            threadID,
            event.messageID
        );
    }

    // ==========================================
    // CHIA TAY
    // ==========================================

    if (
        command === "chia" ||
        command === "chiatay" ||
        command === "chia-tay"
    ) {

        const dating =
            getDating(
                data,
                threadID,
                senderID
            );

        if (!dating) {
            return api.sendMessage(
                "💔 Bạn hiện chưa có người yêu.",
                threadID,
                event.messageID
            );
        }

        const pair =
            dating.pair;

        delete data[dating.key];

        saveData(data);

        return api.sendMessage(
            {
                body:
                    "💔━━━━━━ CHIA TAY ━━━━━━💔\n\n" +

                    "👤 " +
                    pair.name1 +
                    "\n" +

                    "💔\n" +

                    "👤 " +
                    pair.name2 +
                    "\n\n" +

                    "🥀 Hai bạn đã chính thức chia tay.\n\n" +

                    "🌹 Sau khi chia tay, cả hai có thể sử dụng Tinder lại.",

                mentions: [
                    {
                        tag:
                            "@" + pair.name1,
                        id:
                            String(pair.user1)
                    },
                    {
                        tag:
                            "@" + pair.name2,
                        id:
                            String(pair.user2)
                    }
                ]
            },
            threadID,
            event.messageID
        );
    }

    // ==========================================
    // ĐANG CÓ NGƯỜI YÊU
    // ==========================================

    const alreadyDating =
        getDating(
            data,
            threadID,
            senderID
        );

    if (alreadyDating) {

        const pair =
            alreadyDating.pair;

        const isUser1 =
            String(pair.user1) === senderID;

        const loverID =
            isUser1
                ? pair.user2
                : pair.user1;

        const loverName =
            isUser1
                ? pair.name2
                : pair.name1;

        return api.sendMessage(
            {
                body:
                    "💑 Bạn đang có người yêu!\n\n" +

                    "❤️ Người yêu: @" +
                    loverName +
                    "\n\n" +

                    "🚫 Bạn không thể dùng Tinder để tìm người khác.\n\n" +

                    "💡 .tinder info → Xem thông tin\n" +
                    "💔 .tinder chia tay → Chia tay",

                mentions: [
                    {
                        tag:
                            "@" + loverName,
                        id:
                            String(loverID)
                    }
                ]
            },
            threadID,
            event.messageID
        );
    }

    // ==========================================
    // CHỌN GIỚI TÍNH
    // ==========================================

    if (
        command !== "nam" &&
        command !== "nữ" &&
        command !== "nu"
    ) {

        return api.sendMessage(
            "💘━━━━━━ TINDER ━━━━━━💘\n\n" +

            "🎯 Hãy chọn giới tính người bạn muốn tìm:\n\n" +

            "👨 .tinder nam\n" +
            "→ Tìm một bạn nam ❤️\n\n" +

            "👩 .tinder nữ\n" +
            "→ Tìm một bạn nữ ❤️\n\n" +

            "💡 Bạn chỉ có thể có một người yêu tại một thời điểm.",

            threadID,
            event.messageID
        );
    }

    // ==========================================
    // QUAN TRỌNG:
    // NAM -> TÌM NAM
    // NỮ -> TÌM NỮ
    // ==========================================

    const wantGender =
        command === "nam"
            ? "Nam"
            : "Nữ";

    // ==========================================
    // LẤY THÔNG TIN NHÓM
    // ==========================================

    api.getThreadInfo(
        threadID,
        function (
            error,
            info
        ) {

            if (
                error ||
                !info ||
                !Array.isArray(
                    info.participantIDs
                )
            ) {
                return api.sendMessage(
                    "❌ Không thể lấy danh sách thành viên.",
                    threadID,
                    event.messageID
                );
            }

            // ======================================
            // BOT ID
            // ======================================

            let botID = "";

            try {
                botID =
                    String(
                        api.getCurrentUserID()
                    );
            } catch (e) {}

            // ======================================
            // DANH SÁCH
            // ======================================

            let candidates =
                info.participantIDs
                    .map(String)
                    .filter(
                        id =>
                            id !== senderID
                    )
                    .filter(
                        id =>
                            id !== botID
                    );

            // ======================================
            // LOẠI NGƯỜI ĐANG YÊU
            // ======================================

            candidates =
                candidates.filter(
                    id => {

                        const dating =
                            getDating(
                                data,
                                threadID,
                                id
                            );

                        return !dating;
                    }
                );

            // ======================================
            // LỌC GIỚI TÍNH
            // ======================================

            candidates =
                candidates.filter(
                    id => {

                        const gender =
                            getGender(
                                info,
                                id
                            );

                        return (
                            gender ===
                            wantGender
                        );
                    }
                );

            if (
                candidates.length === 0
            ) {

                return api.sendMessage(
                    "😢 Không tìm thấy thành viên giới tính " +
                    wantGender +
                    " phù hợp trong nhóm.",
                    threadID,
                    event.messageID
                );
            }

            // ======================================
            // RANDOM
            // ======================================

            const targetID =
                candidates[
                    Math.floor(
                        Math.random() *
                        candidates.length
                    )
                ];

            const senderName =
                getName(
                    info,
                    senderID
                );

            const targetName =
                getName(
                    info,
                    targetID
                );

            const senderGender =
                getGender(
                    info,
                    senderID
                );

            const targetGender =
                getGender(
                    info,
                    targetID
                );

            const percent =
                getPercent();

            const pairKey =
                makeKey(
                    threadID,
                    senderID,
                    targetID
                );

            // ======================================
            // LƯU CẶP
            // ======================================

            data[pairKey] = {

                threadID,

                user1:
                    senderID,

                user2:
                    String(targetID),

                name1:
                    senderName,

                name2:
                    targetName,

                gender1:
                    senderGender,

                gender2:
                    targetGender,

                percent:

                    percent,

                accept1:
                    false,

                accept2:
                    false,

                status:
                    "waiting",

                createdAt:
                    Date.now(),

                messageID:
                    null
            };

            saveData(data);

            // ======================================
            // TIN TINDER
            // ======================================

            const text =
                "💘━━━━━━ TINDER ━━━━━━💘\n\n" +

                "🎯 Đã tìm thấy một người cho bạn!\n\n" +

                "👤 Bạn: " +
                senderName +
                "\n" +

                "⚧️ Giới tính: " +
                senderGender +
                "\n\n" +

                "💞 Người được chọn: @" +
                targetName +
                "\n" +

                "⚧️ Giới tính: " +
                targetGender +
                "\n\n" +

                "💯 Độ hợp đôi: " +
                percent +
                "%\n\n" +

                "🟢 Reply: Đồng ý\n" +

                "🔴 Reply: Từ chối\n\n" +

                "💌 Cả hai cùng Đồng ý → MATCH!\n" +

                "💔 Một người Từ chối → Hủy!\n\n" +

                "🍀 Chúc hai bạn may mắn!";

            api.sendMessage(
                {
                    body: text,

                    mentions: [
                        {
                            tag:
                                "@" +
                                targetName,
                            id:
                                String(targetID)
                        }
                    ]
                },

                threadID,

                function (
                    sendError,
                    sent
                ) {

                    if (
                        sendError ||
                        !sent
                    ) {

                        delete data[pairKey];

                        saveData(data);

                        return;
                    }

                    data[pairKey].messageID =
                        sent.messageID;

                    saveData(data);

                    if (
                        !global.client.handleReply
                    ) {
                        global.client.handleReply =
                            [];
                    }

                    global.client.handleReply.push({

                        name:
                            "tinder",

                        type:
                            "tinder",

                        messageID:
                            sent.messageID,

                        author:
                            senderID,

                        threadID:
                            threadID,

                        pairKey:
                            pairKey
                    });
                }
            );
        }
    );
};

// ======================================================
// HANDLE REPLY
// ======================================================

module.exports.handleReply =
function ({
    api,
    event
}) {

    if (!event.messageReply) {
        return;
    }

    const threadID =
        String(event.threadID);

    const senderID =
        String(event.senderID);

    const replyID =
        String(
            event.messageReply.messageID
        );

    const data =
        loadData();

    let pair = null;
    let pairKey = null;

    // ==========================================
    // TÌM CẶP
    // ==========================================

    for (
        const key of Object.keys(data)
    ) {

        const item =
            data[key];

        if (!item) continue;

        if (
            String(item.threadID) === threadID &&
            String(item.messageID) === replyID
        ) {

            pair =
                item;

            pairKey =
                key;

            break;
        }
    }

    if (!pair) {
        return;
    }

    // ==========================================
    // CHỈ 2 NGƯỜI ĐƯỢC REPLY
    // ==========================================

    if (
        senderID !== String(pair.user1) &&
        senderID !== String(pair.user2)
    ) {
        return;
    }

    const body =
        String(
            event.body || ""
        )
        .trim()
        .toLowerCase();

    // ==========================================
    // TỪ CHỐI
    // ==========================================

    if (
        body === "từ chối" ||
        body === "tu choi"
    ) {

        delete data[pairKey];

        saveData(data);

        api.sendMessage(
            "💔━━━━ TINDER HỦY ━━━━💔\n\n" +

            "👤 " +
            pair.name1 +
            "\n" +

            "👤 " +
            pair.name2 +
            "\n\n" +

            "😢 Một người đã từ chối.\n\n" +

            "🌹 Chúc hai bạn may mắn lần sau!",
            threadID
        );

        if (pair.messageID) {

            setTimeout(
                function () {
                    api.unsendMessage(
                        pair.messageID
                    );
                },
                500
            );
        }

        if (event.messageID) {

            setTimeout(
                function () {
                    api.unsendMessage(
                        event.messageID
                    );
                },
                1000
            );
        }

        return;
    }

    // ==========================================
    // ĐỒNG Ý
    // ==========================================

    if (
        body === "đồng ý" ||
        body === "dong y"
    ) {

        if (
            senderID ===
            String(pair.user1)
        ) {
            pair.accept1 = true;
        }

        if (
            senderID ===
            String(pair.user2)
        ) {
            pair.accept2 = true;
        }

        saveData(data);

        // Chưa đủ 2 người
        if (
            !pair.accept1 ||
            !pair.accept2
        ) {

            return api.sendMessage(
                "✅ Đã ghi nhận: Đồng ý!\n\n" +
                "⏳ Đang chờ người còn lại xác nhận...",
                threadID,
                event.messageID
            );
        }

        // ==========================================
        // MATCH
        // ==========================================

        pair.status =
            "dating";

        pair.startDate =
            new Date().toISOString();

        pair.startDateText =
            new Date().toLocaleDateString(
                "vi-VN"
            );

        saveData(data);

        return api.sendMessage(
            {
                body:

                    "💖━━━━━━ MATCH! ━━━━━━💖\n\n" +

                    "💑 " +
                    pair.name1 +
                    " ❤️ " +
                    pair.name2 +
                    "\n\n" +

                    "⚧️ " +
                    pair.name1 +
                    ": " +
                    pair.gender1 +
                    "\n" +

                    "⚧️ " +
                    pair.name2 +
                    ": " +
                    pair.gender2 +
                    "\n\n" +

                    "💯 Độ hợp đôi: " +
                    pair.percent +
                    "%\n\n" +

                    "🎉 CẢ HAI ĐÃ CHÍNH THỨC HẸN HÒ!\n\n" +

                    "📅 Ngày bắt đầu: " +
                    pair.startDateText +
                    "\n\n" +

                    "🔒 Tinder đã khóa đối với hai bạn.\n\n" +

                    "💡 .tinder info → Xem thông tin\n" +

                    "💔 .tinder chia tay → Chia tay",

                mentions: [
                    {
                        tag:
                            "@" +
                            pair.name1,
                        id:
                            String(pair.user1)
                    },
                    {
                        tag:
                            "@" +
                            pair.name2,
                        id:
                            String(pair.user2)
                    }
                ]
            },

            threadID,

            event.messageID
        );
    }
};