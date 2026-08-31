"use strict";

const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");
const moment = require("moment-timezone");

module.exports.config = {
    name: "leavenoti",
    eventType: [
        "log:unsubscribe"
    ],
    version: "1.0.0",
    author: "Aanh",
    description: "Thông báo thành viên rời hoặc bị kick khỏi nhóm"
};

// ==================================================
// CẤU HÌNH
// ==================================================

const DELETE_TIME = 60000;
const VIDEO_TIMEOUT = 60000;
const MAX_VIDEO_TRY = 8;

// ==================================================
// VIDEO LEAVE
// ==================================================

const RANDOM_VIDEOS = [
    "https://i.imgur.com/yXmwWRn.mp4",
    "https://i.imgur.com/bGbUEuB.mp4",
    "https://i.imgur.com/sXpNXzp.mp4",
    "https://i.imgur.com/S1QMCtt.mp4",
    "https://i.imgur.com/0mADwWP.mp4",
    "https://i.imgur.com/rnhcpv8.mp4",
    "https://i.imgur.com/gi5VtDj.mp4",
    "https://i.imgur.com/gpGq8Rz.mp4",
    "https://i.imgur.com/y1C6YqX.mp4",
    "https://i.imgur.com/83BA3L0.mp4",
    "https://i.imgur.com/OLgehvl.mp4",
    "https://i.imgur.com/SWINAmC.mp4",
    "https://i.imgur.com/iEDBQcM.mp4",
    "https://i.imgur.com/c3BqoXV.mp4",
    "https://i.imgur.com/9FeoxqQ.mp4",
    "https://i.imgur.com/Y80DcM9.mp4",
    "https://i.imgur.com/MpPGjjz.mp4",
    "https://i.imgur.com/BNS4xZk.mp4",
    "https://i.imgur.com/UWbEfhN.mp4",
    "https://i.imgur.com/apoBMiH.mp4",
    "https://i.imgur.com/XNk8L61.mp4",
    "https://i.imgur.com/NqYh8QQ.mp4",
    "https://i.imgur.com/tE1vqgv.mp4",
    "https://i.imgur.com/1E32c69.mp4",
    "https://i.imgur.com/pe8wbpk.mp4",
    "https://i.imgur.com/x818gBi.mp4",
    "https://i.imgur.com/EE6yFDf.mp4",
    "https://i.imgur.com/6g4Abkd.mp4",
    "https://i.imgur.com/pgTByLl.mp4",
    "https://i.imgur.com/axZSwP5.mp4",
    "https://i.imgur.com/SVqByRi.mp4",
    "https://i.imgur.com/IpGGWqI.mp4",
    "https://i.imgur.com/ak4Ufsz.mp4",
    "https://i.imgur.com/X8tOhWY.mp4",
    "https://i.imgur.com/ASbiICR.mp4",
    "https://i.imgur.com/jmJqneU.mp4",
    "https://i.imgur.com/dP2qiYG.mp4",
    "https://i.imgur.com/3bTruRd.mp4",
    "https://i.imgur.com/Ud9R04f.mp4",
    "https://i.imgur.com/vxQ0ALk.mp4",
    "https://i.imgur.com/P1c4v43.mp4",
    "https://i.imgur.com/BcbVeBP.mp4",
    "https://i.imgur.com/LaEHPw9.mp4",
    "https://i.imgur.com/6RnSaFW.mp4",
    "https://i.imgur.com/u80RQlL.mp4",
    "https://i.imgur.com/MEZkXS2.mp4",
    "https://i.imgur.com/MiL7BGF.mp4",
    "https://i.imgur.com/WH6edoq.mp4",
    "https://i.imgur.com/8xJjbIH.mp4",
    "https://i.imgur.com/GfcTwy9.mp4"
];

const VIDEO_LIST = [
    ...new Set(
        RANDOM_VIDEOS.filter(
            url =>
                typeof url === "string" &&
                /^https:\/\/i\.imgur\.com\/[A-Za-z0-9]+\.mp4$/.test(url)
        )
    )
];

// ==================================================
// RANDOM VIDEO
// ==================================================

function getRandomVideo(excluded = []) {

    const available =
        VIDEO_LIST.filter(
            url => !excluded.includes(url)
        );

    const list =
        available.length
            ? available
            : VIDEO_LIST;

    if (!list.length) {
        return null;
    }

    return list[
        Math.floor(
            Math.random() * list.length
        )
    ];
}

// ==================================================
// TỰ XÓA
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
// TẢI VIDEO
// ==================================================

async function downloadVideo(
    url,
    filePath
) {

    const response =
        await axios.get(
            url,
            {
                responseType: "arraybuffer",

                timeout:
                    VIDEO_TIMEOUT,

                maxContentLength:
                    100 * 1024 * 1024,

                maxBodyLength:
                    100 * 1024 * 1024,

                headers: {
                    "User-Agent":
                        "Mozilla/5.0"
                },

                validateStatus:
                    status =>
                        status >= 200 &&
                        status < 300
            }
        );

    await fs.writeFile(
        filePath,
        Buffer.from(
            response.data
        )
    );

    return filePath;
}

// ==================================================
// GỬI VIDEO
// ==================================================

async function sendLeaveVideo(
    api,
    threadID,
    body,
    mentions = []
) {

    const tried = [];

    for (
        let attempt = 0;
        attempt <
            Math.min(
                MAX_VIDEO_TRY,
                VIDEO_LIST.length
            );
        attempt++
    ) {

        const videoURL =
            getRandomVideo(tried);

        if (!videoURL) {
            break;
        }

        tried.push(videoURL);

        const cacheDir =
            path.join(
                process.cwd(),
                "cache"
            );

        const fileName =
            `leave_${Date.now()}_${attempt}.mp4`;

        const filePath =
            path.join(
                cacheDir,
                fileName
            );

        try {

            await fs.ensureDir(
                cacheDir
            );

            console.log(
                "[LEAVENOTI] Thử video:",
                videoURL
            );

            await downloadVideo(
                videoURL,
                filePath
            );

            await new Promise(
                (resolve, reject) => {

                    const messageData = {
                        body:
                            body || "",

                        attachment:
                            fs.createReadStream(
                                filePath
                            )
                    };

                    if (
                        Array.isArray(
                            mentions
                        ) &&
                        mentions.length
                    ) {

                        messageData.mentions =
                            mentions;
                    }

                    api.sendMessage(
                        messageData,
                        threadID,
                        (
                            error,
                            info
                        ) => {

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
                }
            );

            console.log(
                "[LEAVENOTI] VIDEO OK:",
                videoURL
            );

            setTimeout(() => {

                try {

                    if (
                        fs.existsSync(
                            filePath
                        )
                    ) {

                        fs.unlinkSync(
                            filePath
                        );
                    }

                } catch (e) {}

            }, DELETE_TIME + 5000);

            return true;

        } catch (error) {

            const status =
                error &&
                error.response
                    ? error.response.status
                    : "UNKNOWN";

            console.log(
                "[LEAVENOTI] VIDEO ERROR:",
                status,
                videoURL
            );

            try {

                if (
                    fs.existsSync(
                        filePath
                    )
                ) {

                    fs.unlinkSync(
                        filePath
                    );
                }

            } catch (e) {}

            if (
                status === 429
            ) {

                await new Promise(
                    resolve =>
                        setTimeout(
                            resolve,
                            1500
                        )
                );
            }
        }
    }

    console.log(
        "[LEAVENOTI] Không gửi được video."
    );

    return false;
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
            "[LEAVENOTI] GET USER ERROR:",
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
                threadID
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
        // CHỈ XỬ LÝ THÀNH VIÊN RỜI
        // ==================================================

        const type =
            event.logMessageType ||
            event.type ||
            "";

        if (
            type !==
            "log:unsubscribe"
        ) {
            return;
        }

        const data =
            event.logMessageData || {};

        const threadID =
            String(
                event.threadID || ""
            );

        if (!threadID) {
            return;
        }

        // ==================================================
        // BOT ID
        // ==================================================

        let botID = "";

        try {

            botID =
                String(
                    api.getCurrentUserID()
                );

        } catch (error) {

            console.log(
                "[LEAVENOTI] Không lấy được BOT ID:",
                error
            );

            return;
        }

        // ==================================================
        // NGƯỜI BỊ RỜI / KICK
        // ==================================================

        const leftID =
            String(
                data.leftParticipantFbId ||
                data.removedParticipantFbId ||
                data.userFbId ||
                data.userId ||
                ""
            );

        if (!leftID) {
            return;
        }

        // ==================================================
        // NẾU BOT BỊ KICK / RỜI
        // ==================================================

        if (
            leftID === botID
        ) {

            console.log(
                "[LEAVENOTI] Bot đã rời khỏi nhóm:",
                threadID
            );

            return;
        }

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
        // NGƯỜI THỰC HIỆN
        // ==================================================

        const authorID =
            String(
                event.author ||
                data.author ||
                event.senderID ||
                ""
            );

        const leftName =
            await getUserName(
                api,
                leftID
            );

        const authorName =
            authorID
                ? await getUserName(
                    api,
                    authorID
                )
                : "Không xác định";

        const threadName =
            await getThreadName(
                api,
                threadID
            );

        // ==================================================
        // PHÂN BIỆT RỜI / BỊ KICK
        // ==================================================

        let message = "";

        let mentions = [];

        /*
         * Nếu author khác leftID
         * => người khác thực hiện hành động
         * => thường là bị kick
         */

        if (
            authorID &&
            authorID !== leftID
        ) {

            const tag =
                `@${leftName}`;

            message =
`🚪 TẠM BIỆT THÀNH VIÊN
👤 ${tag}
👮 Người thực hiện: @${authorName}
🏠 Nhóm: ${threadName}
🕐 Thời gian: ${time}
💨 Thành viên trên đã rời khỏi nhóm.
Chúc bạn may mắn ở nơi khác!`;

            const leftIndex =
                message.indexOf(
                    tag
                );

            const authorTag =
                `@${authorName}`;

            const authorIndex =
                message.indexOf(
                    authorTag
                );

            if (
                leftIndex !== -1
            ) {

                mentions.push({
                    tag,
                    id: leftID,
                    fromIndex:
                        leftIndex,
                    length:
                        tag.length
                });
            }

            if (
                authorIndex !== -1
            ) {

                mentions.push({
                    tag:
                        authorTag,
                    id:
                        authorID,
                    fromIndex:
                        authorIndex,
                    length:
                        authorTag.length
                });
            }

        } else {

            const tag =
                `@${leftName}`;

            message =
`👋 TẠM BIỆT
👤 ${tag}
🏠 Nhóm: ${threadName}
🕐 Thời gian: ${time}
${leftName} đã tự rời khỏi nhóm.
Chúc bạn luôn vui vẻ!`;

            const index =
                message.indexOf(
                    tag
                );

            if (
                index !== -1
            ) {

                mentions.push({
                    tag,
                    id: leftID,
                    fromIndex:
                        index,
                    length:
                        tag.length
                });
            }
        }

        // ==================================================
        // GỬI THÔNG BÁO
        // ==================================================

        await sendLeaveVideo(
            api,
            threadID,
            message,
            mentions
        );

    } catch (error) {

        console.error(
            "[LEAVENOTI] ERROR:",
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
        "[LEAVENOTI] leavenoti.js loaded successfully."
    );