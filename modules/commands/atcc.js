"use strict";

const fs = require("fs-extra");
const path = require("path");
const https = require("https");
const http = require("http");

module.exports.config = {
    name: "capcut",
    version: "1.0.0",
    hasPermssion: 0,
    credits: "ChatGPT",
    description: "Tự động tải video CapCut",
    commandCategory: "Tiện ích",
    usages: "Tự động nhận link CapCut",
    cooldowns: 5
};

// =====================================================
// CONFIG
// =====================================================

// DÁN TOKEN APIFY CỦA BẠN VÀO ĐÂY
const APIFY_TOKEN = "apify_api_KQRaOOqkNV6xO76UAgMeDEXJ8JQ8vy2Xt8Pb";

const APIFY_URL =
    "https://api.apify.com/v2/acts/" +
    "easyapi~capcut-video-downloader/" +
    "run-sync-get-dataset-items?token=" +
    encodeURIComponent(APIFY_TOKEN);

const TEMP_DIR = path.join(__dirname, "cache");

fs.ensureDirSync(TEMP_DIR);

// =====================================================
// REQUEST
// =====================================================

function requestJSON(url, options = {}, body = null) {
    return new Promise((resolve, reject) => {
        const lib = url.startsWith("https://") ? https : http;

        const req = lib.request(url, {
            method: options.method || "GET",
            headers: {
                "Content-Type": "application/json",
                "User-Agent": "Mozilla/5.0",
                ...(options.headers || {})
            }
        }, res => {

            let data = "";

            res.on("data", chunk => {
                data += chunk;
            });

            res.on("end", () => {

                if (res.statusCode < 200 || res.statusCode >= 300) {
                    return reject(
                        new Error(
                            `HTTP ${res.statusCode}: ${data.slice(0, 500)}`
                        )
                    );
                }

                try {
                    resolve(JSON.parse(data));
                } catch (e) {
                    reject(
                        new Error(
                            "API trả dữ liệu không phải JSON: " +
                            data.slice(0, 500)
                        )
                    );
                }
            });
        });

        req.on("error", reject);

        req.setTimeout(120000, () => {
            req.destroy();
            reject(new Error("API timeout"));
        });

        if (body) {
            req.write(JSON.stringify(body));
        }

        req.end();
    });
}

// =====================================================
// DOWNLOAD FILE
// =====================================================

function downloadFile(url, filePath, redirectCount = 0) {
    return new Promise((resolve, reject) => {

        if (redirectCount > 5) {
            return reject(new Error("Quá nhiều redirect"));
        }

        const lib = url.startsWith("https://") ? https : http;

        const file = fs.createWriteStream(filePath);

        const req = lib.get(url, {
            headers: {
                "User-Agent": "Mozilla/5.0",
                "Accept": "*/*"
            }
        }, res => {

            // Redirect
            if (
                [301, 302, 303, 307, 308].includes(res.statusCode) &&
                res.headers.location
            ) {
                file.close();
                fs.unlink(filePath, () => {});

                return downloadFile(
                    res.headers.location,
                    filePath,
                    redirectCount + 1
                )
                    .then(resolve)
                    .catch(reject);
            }

            if (res.statusCode !== 200) {
                file.close();
                fs.unlink(filePath, () => {});

                return reject(
                    new Error(`Download HTTP ${res.statusCode}`)
                );
            }

            res.pipe(file);

            file.on("finish", () => {
                file.close(() => resolve(filePath));
            });
        });

        req.on("error", err => {
            file.close();
            fs.unlink(filePath, () => {});
            reject(err);
        });

        req.setTimeout(120000, () => {
            req.destroy();
            file.close();
            fs.unlink(filePath, () => {});
            reject(new Error("Download timeout"));
        });
    });
}

// =====================================================
// TÌM LINK CAPCUT
// =====================================================

function findCapCutLink(text) {
    if (!text) return null;

    const urls = text.match(
        /https?:\/\/[^\s]+/gi
    );

    if (!urls) return null;

    for (let url of urls) {

        url = url.replace(/[),.!?]+$/g, "");

        if (
            /capcut\.com/i.test(url) ||
            /capcut\.net/i.test(url)
        ) {
            return url;
        }
    }

    return null;
}

// =====================================================
// TÌM MP4 TRONG RESPONSE APIFY
// =====================================================

function findVideoURL(data) {

    const keys = [
        "downloadUrl",
        "downloadURL",
        "videoUrl",
        "videoURL",
        "video_url",
        "download_url",
        "url"
    ];

    function scan(obj, depth = 0) {

        if (!obj || depth > 10) return null;

        if (typeof obj === "string") {

            if (
                /^https?:\/\//i.test(obj) &&
                (
                    /\.mp4(\?|$)/i.test(obj) ||
                    /video/i.test(obj) ||
                    /download/i.test(obj)
                )
            ) {
                return obj;
            }

            return null;
        }

        if (Array.isArray(obj)) {
            for (const item of obj) {
                const found = scan(item, depth + 1);
                if (found) return found;
            }

            return null;
        }

        if (typeof obj === "object") {

            // Ưu tiên các field thường dùng
            for (const key of keys) {
                if (obj[key]) {

                    const found = scan(
                        obj[key],
                        depth + 1
                    );

                    if (found) return found;
                }
            }

            for (const key of Object.keys(obj)) {

                const found = scan(
                    obj[key],
                    depth + 1
                );

                if (found) return found;
            }
        }

        return null;
    }

    return scan(data);
}

// =====================================================
// CALL APIFY
// =====================================================

async function getCapCutVideo(url) {

    if (
        !APIFY_TOKEN ||
        APIFY_TOKEN === "DAN_TOKEN_APIFY_VAO_DAY"
    ) {
        throw new Error(
            "Chưa cấu hình APIFY_TOKEN"
        );
    }

    const result = await requestJSON(
        APIFY_URL,
        {
            method: "POST"
        },
        {
            links: [url]
        }
    );

    const videoURL = findVideoURL(result);

    if (!videoURL) {

        console.log(
            "[CAPCUT] API response:",
            JSON.stringify(result).slice(0, 3000)
        );

        throw new Error(
            "Không tìm thấy link MP4 trong kết quả Apify"
        );
    }

    return videoURL;
}

// =====================================================
// SEND VIDEO
// =====================================================

async function sendCapCutVideo(api, event, videoURL, originalURL) {

    const fileName =
        `capcut_${Date.now()}.mp4`;

    const filePath =
        path.join(TEMP_DIR, fileName);

    try {

        console.log(
            "[CAPCUT] Download:",
            videoURL
        );

        await downloadFile(
            videoURL,
            filePath
        );

        const stat =
            await fs.stat(filePath);

        if (stat.size < 1000) {
            throw new Error(
                "File video không hợp lệ"
            );
        }

        console.log(
            "[CAPCUT] File:",
            `${(stat.size / 1024 / 1024).toFixed(2)} MB`
        );

        await api.sendMessage(
            {
                body:
                    `🎬 CAPCUT DOWNLOADER\n` +
                    `━━━━━━━━━━━━━━\n` +
                    `✅ Đã tải video thành công!\n\n` +
                    `🔗 Link gốc:\n` +
                    `${originalURL}\n\n` +
                    `🤖 MiraiPrime`,
                attachment:
                    fs.createReadStream(filePath)
            },
            event.threadID
        );

        console.log(
            "[CAPCUT] ✅ Đã gửi video"
        );

    } finally {

        setTimeout(() => {
            fs.remove(filePath)
                .catch(() => {});
        }, 5000);
    }
}

// =====================================================
// AUTO DETECT
// =====================================================

module.exports.handleEvent = async function ({
    api,
    event
}) {

    if (!event) return;

    const body =
        event.body ||
        event.message ||
        "";

    if (!body) return;

    const capcutURL =
        findCapCutLink(body);

    if (!capcutURL) return;

    console.log(
        "[CAPCUT] 🔎 Phát hiện:",
        capcutURL
    );

    try {

        await api.sendMessage(
            "⏳ Đang tải video CapCut...",
            event.threadID
        );

        const videoURL =
            await getCapCutVideo(capcutURL);

        await sendCapCutVideo(
            api,
            event,
            videoURL,
            capcutURL
        );

    } catch (error) {

        console.error(
            "[CAPCUT] ❌",
            error
        );

        await api.sendMessage(
            `❌ Không thể tải video CapCut.\n\n` +
            `📌 Lỗi: ${error.message}`,
            event.threadID
        );
    }
};

// =====================================================
// COMMAND
// =====================================================

module.exports.run = async function ({
    api,
    event
}) {
    return api.sendMessage(
        "🎬 CapCut Downloader đang hoạt động.\n" +
        "Chỉ cần gửi link CapCut vào nhóm, bot sẽ tự động tải.",
        event.threadID
    );
};