"use strict";

const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const CACHE_DIR = path.join(__dirname, "cache");
fs.ensureDirSync(CACHE_DIR);

// =====================================================
// CONFIG
// =====================================================

exports.config = {
    name: "atdtiktok",
    version: "3.1.0",
    hasPermssion: 0,
    credits: "Công Nam mod all Harin - fixed",
    description: "Tự động tải TikTok và thả ❤ để tải nhạc MP3",
    commandCategory: "Nhóm",
    usages: [],
    cooldowns: 3
};

// =====================================================
// AXIOS
// =====================================================

const http = axios.create({
    timeout: 30000,
    maxRedirects: 5,
    headers: {
        "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) " +
            "AppleWebKit/537.36 (KHTML, like Gecko) " +
            "Chrome/139.0.0.0 Safari/537.36",
        "Accept": "*/*"
    }
});

// =====================================================
// KIỂM TRA LINK TIKTOK
// =====================================================

function isTikTokURL(url) {
    if (!url) return false;

    return /^https?:\/\/(?:(?:vm|vt|www|m)\.)?(?:tiktok|douyin)\.com\//i
        .test(String(url).trim());
}

// =====================================================
// DOWNLOAD FILE
// =====================================================

async function streamURL(url, type = "mp4") {

    if (!url) {
        throw new Error("URL tải file không tồn tại");
    }

    const ext = type || "mp4";

    const file = path.join(
        CACHE_DIR,
        `${Date.now()}_${Math.random()
            .toString(36)
            .slice(2)}.${ext}`
    );

    try {

        console.log(
            `[TIKTOK] Download ${ext}: ${url}`
        );

        const res = await http.get(url, {
            responseType: "arraybuffer",
            timeout: 60000,
            maxContentLength: 100 * 1024 * 1024,
            maxBodyLength: 100 * 1024 * 1024,
            headers: {
                Referer: "https://www.tiktok.com/"
            }
        });

        if (!res.data || !res.data.length) {
            throw new Error("File tải về rỗng");
        }

        fs.writeFileSync(file, res.data);

        console.log(
            `[TIKTOK] Download OK: ` +
            `${(res.data.length / 1024 / 1024).toFixed(2)} MB`
        );

        setTimeout(() => {
            try {
                if (fs.existsSync(file)) {
                    fs.unlinkSync(file);
                }
            } catch (_) {}
        }, 5 * 60 * 1000);

        return fs.createReadStream(file);

    } catch (err) {

        try {
            if (fs.existsSync(file)) {
                fs.unlinkSync(file);
            }
        } catch (_) {}

        console.error(
            "[TIKTOK] DOWNLOAD ERROR:",
            err.response?.status ||
            err.code ||
            err.message
        );

        throw err;
    }
}

// =====================================================
// TIKWM API
// =====================================================

async function infoPostTT(url) {

    try {

        console.log(
            "[TIKTOK] API request:",
            url
        );

        const res = await http.post(
            "https://www.tikwm.com/api/",
            {
                url: url
            },
            {
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                    "User-Agent":
                        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) " +
                        "AppleWebKit/537.36 Chrome/139 Safari/537.36"
                },
                timeout: 30000
            }
        );

        console.log(
            "[TIKTOK] API HTTP:",
            res.status
        );

        console.log(
            "[TIKTOK] API CODE:",
            res.data?.code,
            "| MSG:",
            res.data?.msg
        );

        if (!res.data) {
            throw new Error(
                "TikWM không trả JSON"
            );
        }

        if (Number(res.data.code) !== 0) {
            throw new Error(
                `TikWM lỗi: ${
                    res.data.msg ||
                    "Không rõ lỗi"
                }`
            );
        }

        if (!res.data.data) {
            throw new Error(
                "TikWM không trả data"
            );
        }

        return res.data.data;

    } catch (err) {

        console.error(
            "[TIKTOK] API ERROR:",
            err.response?.data ||
            err.message
        );

        throw err;
    }
}

// =====================================================
// LƯU REACTION
// =====================================================

function saveReaction(info, event, json) {

    if (!global.client) {
        global.client = {};
    }

    if (!global.client.handleReaction) {
        global.client.handleReaction = [];
    }

    global.client.handleReaction.push({
        name: exports.config.name,
        messageID: info.messageID,
        author: event.senderID,
        data: json
    });

    console.log(
        `[TIKTOK] Reaction saved: ${info.messageID}`
    );
}

// =====================================================
// HANDLE EVENT
// =====================================================

exports.handleEvent = async function (o) {

    try {

        const event = o.event;

        if (!event) return;

        const body = String(
            event.body || ""
        ).trim();

        if (!body) return;

        if (!isTikTokURL(body)) {
            return;
        }

        console.log(
            `[TIKTOK] Nhận link từ ${event.senderID}: ${body}`
        );

        // =================================================
        // LẤY DATA
        // =================================================

        const json = await infoPostTT(body);

        if (!json) {
            throw new Error(
                "Không có dữ liệu TikTok"
            );
        }

        // =================================================
        // DOWNLOAD VIDEO / ẢNH
        // =================================================

        let attachment = [];

        if (
            Array.isArray(json.images) &&
            json.images.length > 0
        ) {

            console.log(
                `[TIKTOK] Phát hiện ${json.images.length} ảnh`
            );

            for (const image of json.images) {

                try {

                    const imageFile =
                        await streamURL(
                            image,
                            "jpg"
                        );

                    attachment.push(
                        imageFile
                    );

                } catch (err) {

                    console.error(
                        "[TIKTOK] Lỗi tải ảnh:",
                        err.message
                    );
                }
            }

        } else if (json.play) {

            console.log(
                "[TIKTOK] Download video"
            );

            attachment =
                await streamURL(
                    json.play,
                    "mp4"
                );

        } else {

            throw new Error(
                "TikTok không trả link video/ảnh"
            );
        }

        // =================================================
        // THÔNG TIN TÁC GIẢ
        // =================================================

        const author =
            json.author || {};

        const nickname =
            author.nickname ||
            "Không xác định";

        const uniqueId =
            author.unique_id ||
            "Không xác định";

        // =================================================
        // PREVIEW NGẮN GỌN
        // =================================================

        const message = `
👤 ${nickname} | 😽 ${uniqueId} | 🌐 ${json.region || "N/A"}
💬 ${json.title || "Không có tiêu đề"}
❤️ ${json.digg_count || 0} | 👁️ ${json.play_count || 0} | 💭 ${json.comment_count || 0}
🔗 ${json.share_count || 0} | 📥 ${json.download_count || 0}
        ❤ Thả tim tải MP3
        `;

        // =================================================
        // GỬI
        // =================================================

        o.api.sendMessage(
            {
                body: message,
                attachment: attachment
            },

            event.threadID,

            (error, info) => {

                if (error) {

                    console.error(
                        "[TIKTOK] SEND ERROR:",
                        error
                    );

                    return;
                }

                saveReaction(
                    info,
                    event,
                    json
                );

                console.log(
                    `[TIKTOK] Đã gửi: ${info.messageID}`
                );
            },

            event.messageID
        );

    } catch (e) {

        console.error(
            "[TIKTOK] HANDLE ERROR:",
            e.response?.data ||
            e.message ||
            e
        );

        try {

            o.api.sendMessage(
                `❌ Không thể tải TikTok.\n📌 ${
                    e.message ||
                    "Lỗi không xác định"
                }`,

                o.event.threadID,

                o.event.messageID
            );

        } catch (_) {}
    }
};

// =====================================================
// RUN
// =====================================================

exports.run = function () {};

// =====================================================
// TÌM REACTION DATA
// =====================================================

function findReactionData(messageID) {

    if (
        !global.client ||
        !Array.isArray(
            global.client.handleReaction
        )
    ) {
        return null;
    }

    return global.client.handleReaction.find(
        item =>
            item.name === exports.config.name &&
            item.messageID === messageID
    );
}

// =====================================================
// HANDLE REACTION ❤
// =====================================================

exports.handleReaction = async function (o) {

    try {

        const event = o.event;

        if (!event) return;

        // Chỉ nhận ❤
        if (event.reaction !== "❤") {
            return;
        }

        const messageID =
            event.messageID;

        const threadID =
            event.threadID;

        // =================================================
        // LẤY DATA
        // =================================================

        let reactionData =
            o.handleReaction;

        if (
            !reactionData ||
            !reactionData.data
        ) {

            reactionData =
                findReactionData(
                    messageID
                );
        }

        if (!reactionData) {

            console.error(
                "[TIKTOK MUSIC] Không tìm thấy reaction data"
            );

            return;
        }

        const data =
            reactionData.data;

        // =================================================
        // MUSIC INFO
        // =================================================

        const musicInfo =
            data.music_info || {};

        const musicURL =
            data.music ||
            musicInfo.play;

        if (!musicURL) {

            throw new Error(
                "TikTok không cung cấp link nhạc"
            );
        }

        console.log(
            "[TIKTOK MUSIC] Download:",
            musicURL
        );

        // =================================================
        // DOWNLOAD MP3
        // =================================================

        const attachment =
            await streamURL(
                musicURL,
                "mp3"
            );

        // =================================================
        // THÔNG TIN
        // =================================================

        const title =
            musicInfo.title ||
            data.title ||
            "Không có tiêu đề";

        const musicAuthor =
            musicInfo.author ||
            "Không xác định";

        const duration =
            musicInfo.duration ||
            data.duration ||
            0;

        // =================================================
        // MESSAGE MP3
        // =================================================

        const message = `
🎵 MUSIC TIKTOK

💬 ${title}
🎤 ${musicAuthor}
⏱️ ${duration}s

🎵 Đang gửi file MP3...
`;

        // =================================================
        // GỬI MP3
        // =================================================

        await o.api.sendMessage(
            {
                body: message,
                attachment: attachment
            },

            threadID,

            messageID
        );

        console.log(
            "[TIKTOK MUSIC] Gửi MP3 thành công"
        );

        // =================================================
        // XÓA REACTION DATA
        // =================================================

        if (
            global.client &&
            Array.isArray(
                global.client.handleReaction
            )
        ) {

            global.client.handleReaction =
                global.client.handleReaction.filter(
                    item =>
                        !(
                            item.name ===
                            exports.config.name &&
                            item.messageID ===
                            messageID
                        )
                );
        }

    } catch (e) {

        console.error(
            "[TIKTOK MUSIC] ERROR:",
            e.response?.data ||
            e.message ||
            e
        );

        try {

            await o.api.sendMessage(
                `❌ Không tải được nhạc TikTok.\n📌 ${
                    e.message ||
                    "Lỗi không xác định"
                }`,

                o.event.threadID,

                o.event.messageID
            );

        } catch (_) {}
    }
};