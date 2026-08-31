"use strict";

const fs = require("fs");
const path = require("path");
const axios = require("axios");

// =========================================================
// CONFIG
// =========================================================

module.exports.config = {
    name: "atdfb",
    version: "3.0.0",
    hasPermssion: 0,
    credits: "HưngPrcd",
    description: "Tự động tải video Facebook",
    commandCategory: "Tiện ích",
    usages: "Tự động",
    cooldowns: 0
};

// =========================================================
// RAPIDAPI CONFIG
// =========================================================

const RAPIDAPI_KEY = "14a9a71754msh1b6ba01d334ad42p12e412jsn0bee28880c37";

const RAPIDAPI_HOST =
    "facebook-reel-and-video-downloader.p.rapidapi.com";

const RAPIDAPI_URL =
    "https://facebook-reel-and-video-downloader.p.rapidapi.com/app/main.php";

// =========================================================
// CACHE
// =========================================================

const CACHE_DIR = path.join(
    __dirname,
    "cache"
);

if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, {
        recursive: true
    });
}

// =========================================================
// MEMORY
// =========================================================

const processingLinks = new Set();

const recentLinks = new Map();

const RECENT_TIME = 20 * 1000;

// =========================================================
// USER AGENT
// =========================================================

const USER_AGENT =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) " +
    "AppleWebKit/537.36 (KHTML, like Gecko) " +
    "Chrome/128.0.0.0 Safari/537.36";

// =========================================================
// SLEEP
// =========================================================

function sleep(ms) {
    return new Promise(resolve => {
        setTimeout(resolve, ms);
    });
}

// =========================================================
// FACEBOOK URL
// =========================================================

function isFacebookUrl(text) {

    if (!text) {
        return false;
    }

    return /https?:\/\/(?:www\.|m\.|mbasic\.)?(?:facebook\.com|fb\.watch)\/[^\s]+/i.test(
        text
    );
}

// =========================================================
// EXTRACT FACEBOOK URL
// =========================================================

function extractFacebookUrl(text) {

    if (!text) {
        return null;
    }

    const regex =
        /https?:\/\/(?:www\.|m\.|mbasic\.)?(?:facebook\.com|fb\.watch)\/[^\s]+/gi;

    const matches =
        text.match(regex);

    if (!matches || !matches.length) {
        return null;
    }

    return matches[0]
        .replace(/[)\]}>.,!?]+$/g, "")
        .trim();
}

// =========================================================
// NORMALIZE URL
// =========================================================

function normalizeUrl(url) {

    try {

        const parsed =
            new URL(url);

        parsed.hash = "";

        return parsed.toString();

    } catch {

        return url;
    }
}

// =========================================================
// RAPIDAPI REQUEST
// =========================================================

async function callRapidAPI(fbUrl) {

    const MAX_RETRY = 3;

    let lastError = null;

    for (
        let attempt = 1;
        attempt <= MAX_RETRY;
        attempt++
    ) {

        try {

            console.log(
                `[AUTOFB] Gọi RapidAPI ${attempt}/${MAX_RETRY}`
            );

            const response =
                await axios.get(
                    RAPIDAPI_URL,
                    {
                        params: {
                            url: fbUrl
                        },

                        headers: {
                            "Content-Type":
                                "application/json",

                            "x-rapidapi-host":
                                RAPIDAPI_HOST,

                            "x-rapidapi-key":
                                RAPIDAPI_KEY,

                            "User-Agent":
                                USER_AGENT
                        },

                        timeout: 60000,

                        validateStatus:
                            () => true
                    }
                );

            const status =
                response.status;

            // =================================================
            // SUCCESS
            // =================================================

            if (
                status >= 200 &&
                status < 300
            ) {

                return response.data;
            }

            const raw =
                JSON.stringify(
                    response.data || {}
                );

            // =================================================
            // QUOTA
            // =================================================

            if (
                /monthly quota/i.test(raw) ||
                /quota exceeded/i.test(raw) ||
                /exceeded the monthly/i.test(raw)
            ) {

                const error =
                    new Error(
                        "RAPIDAPI_QUOTA_EXCEEDED"
                    );

                error.responseData =
                    response.data;

                throw error;
            }

            // =================================================
            // 429
            // =================================================

            if (
                status === 429
            ) {

                const retryAfter =
                    Number(
                        response.headers &&
                        response.headers[
                            "retry-after"
                        ]
                    ) || 5;

                console.log(
                    `[AUTOFB] HTTP 429 - chờ ${retryAfter}s`
                );

                lastError =
                    new Error(
                        "HTTP_429"
                    );

                if (
                    attempt < MAX_RETRY
                ) {

                    await sleep(
                        retryAfter * 1000
                    );

                    continue;
                }

                throw lastError;
            }

            // =================================================
            // SERVER ERROR
            // =================================================

            if (
                [
                    500,
                    502,
                    503,
                    504
                ].includes(status)
            ) {

                console.log(
                    `[AUTOFB] HTTP ${status} - retry`
                );

                lastError =
                    new Error(
                        `HTTP_${status}`
                    );

                if (
                    attempt < MAX_RETRY
                ) {

                    await sleep(
                        attempt * 3000
                    );

                    continue;
                }

                throw lastError;
            }

            // =================================================
            // OTHER HTTP
            // =================================================

            const error =
                new Error(
                    `RapidAPI HTTP ${status}`
                );

            error.status =
                status;

            error.responseData =
                response.data;

            throw error;

        } catch (error) {

            lastError =
                error;

            if (
                error.message ===
                "RAPIDAPI_QUOTA_EXCEEDED"
            ) {

                throw error;
            }

            if (
                attempt < MAX_RETRY &&
                !error.responseData
            ) {

                await sleep(
                    attempt * 3000
                );

                continue;
            }

            throw error;
        }
    }

    throw (
        lastError ||
        new Error(
            "RapidAPI request failed"
        )
    );
}

// =========================================================
// CHECK VIDEO URL
// =========================================================

function isPossibleVideoUrl(url) {

    if (
        typeof url !== "string"
    ) {
        return false;
    }

    if (
        !/^https?:\/\//i.test(url)
    ) {
        return false;
    }

    /*
     * Facebook CDN thường không nhất thiết
     * có đuôi .mp4 ở cuối URL.
     */

    if (
        /fbcdn/i.test(url)
    ) {
        return true;
    }

    if (
        /video/i.test(url)
    ) {
        return true;
    }

    if (
        /download/i.test(url)
    ) {
        return true;
    }

    if (
        /\.mp4(?:[?#]|$)/i.test(url)
    ) {
        return true;
    }

    return false;
}

// =========================================================
// FIND VIDEO OBJECTS
// =========================================================

function collectVideoCandidates(
    data,
    results = [],
    depth = 0
) {

    if (
        !data ||
        depth > 12
    ) {
        return results;
    }

    if (
        typeof data === "string"
    ) {

        if (
            isPossibleVideoUrl(data)
        ) {

            results.push({
                url: data,
                score: 10
            });
        }

        return results;
    }

    if (
        Array.isArray(data)
    ) {

        for (
            const item of data
        ) {

            collectVideoCandidates(
                item,
                results,
                depth + 1
            );
        }

        return results;
    }

    if (
        typeof data !== "object"
    ) {
        return results;
    }

    // =====================================================
    // HIGH QUALITY KEYS
    // =====================================================

    const hdKeys = [
        "hd",
        "hd_url",
        "hdUrl",
        "hd_video",
        "hd_video_url",
        "video_hd",
        "video_hd_url",
        "download_hd",
        "download_hd_url",
        "high",
        "high_url",
        "highUrl",
        "high_quality",
        "high_quality_url"
    ];

    const sdKeys = [
        "sd",
        "sd_url",
        "sdUrl",
        "sd_video",
        "sd_video_url",
        "video_sd",
        "video_sd_url",
        "download_sd",
        "download_sd_url",
        "low",
        "low_url",
        "lowUrl",
        "low_quality",
        "low_quality_url"
    ];

    // =====================================================
    // HD
    // =====================================================

    for (
        const key of hdKeys
    ) {

        if (
            data[key]
        ) {

            const value =
                data[key];

            if (
                typeof value === "string" &&
                isPossibleVideoUrl(value)
            ) {

                results.push({
                    url: value,
                    score: 100
                });

            } else if (
                typeof value === "object"
            ) {

                const before =
                    results.length;

                collectVideoCandidates(
                    value,
                    results,
                    depth + 1
                );

                for (
                    let i = before;
                    i < results.length;
                    i++
                ) {

                    results[i].score += 50;
                }
            }
        }
    }

    // =====================================================
    // SD
    // =====================================================

    for (
        const key of sdKeys
    ) {

        if (
            data[key]
        ) {

            const value =
                data[key];

            if (
                typeof value === "string" &&
                isPossibleVideoUrl(value)
            ) {

                results.push({
                    url: value,
                    score: 60
                });

            } else if (
                typeof value === "object"
            ) {

                const before =
                    results.length;

                collectVideoCandidates(
                    value,
                    results,
                    depth + 1
                );

                for (
                    let i = before;
                    i < results.length;
                    i++
                ) {

                    results[i].score += 25;
                }
            }
        }
    }

    // =====================================================
    // GENERIC KEYS
    // =====================================================

    const genericKeys = [
        "video",
        "video_url",
        "videoUrl",
        "download",
        "download_url",
        "downloadUrl",
        "source",
        "source_url",
        "sourceUrl",
        "url",
        "links",
        "videos"
    ];

    for (
        const key of genericKeys
    ) {

        if (
            data[key]
        ) {

            collectVideoCandidates(
                data[key],
                results,
                depth + 1
            );
        }
    }

    // =====================================================
    // RECURSIVE
    // =====================================================

    for (
        const [key, value]
        of Object.entries(data)
    ) {

        if (
            genericKeys.includes(key) ||
            hdKeys.includes(key) ||
            sdKeys.includes(key)
        ) {
            continue;
        }

        if (
            typeof value === "object"
        ) {

            collectVideoCandidates(
                value,
                results,
                depth + 1
            );
        }
    }

    return results;
}

// =========================================================
// GET BEST VIDEO URL
// =========================================================

function findBestVideoUrl(data) {

    const candidates =
        collectVideoCandidates(
            data
        );

    if (
        !candidates.length
    ) {
        return null;
    }

    /*
     * Loại URL trùng
     */

    const unique =
        new Map();

    for (
        const item of candidates
    ) {

        if (
            !unique.has(item.url) ||
            unique.get(item.url).score <
            item.score
        ) {

            unique.set(
                item.url,
                item
            );
        }
    }

    const list =
        Array.from(
            unique.values()
        );

    /*
     * Ưu tiên điểm cao
     */

    list.sort(
        (a, b) =>
            b.score -
            a.score
    );

    console.log(
        `[AUTOFB] Tìm thấy ${list.length} URL video`
    );

    if (
        list.length
    ) {

        console.log(
            "[AUTOFB] Chọn URL video tốt nhất"
        );
    }

    return list[0].url;
}

// =========================================================
// GET TITLE
// =========================================================

function findTitle(data) {

    if (
        !data ||
        typeof data !== "object"
    ) {

        return "Video Facebook";
    }

    const keys = [
        "title",
        "name",
        "caption",
        "description"
    ];

    for (
        const key of keys
    ) {

        if (
            typeof data[key] === "string" &&
            data[key].trim()
        ) {

            return data[key]
                .trim()
                .substring(0, 150);
        }
    }

    return "Video Facebook";
}

// =========================================================
// DOWNLOAD FULL VIDEO
// =========================================================

async function downloadVideo(
    videoUrl
) {

    const filename =
        `fb_${Date.now()}_${Math.random()
            .toString(36)
            .substring(2, 8)}.mp4`;

    const filePath =
        path.join(
            CACHE_DIR,
            filename
        );

    console.log(
        "[AUTOFB] Bắt đầu tải FULL video..."
    );

    const response =
        await axios.get(
            videoUrl,
            {
                responseType:
                    "arraybuffer",

                timeout:
                    180000,

                headers: {
                    "User-Agent":
                        USER_AGENT,

                    "Accept":
                        "video/mp4,video/*;q=0.9,*/*;q=0.8",

                    "Accept-Encoding":
                        "identity"
                },

                maxContentLength:
                    200 * 1024 * 1024,

                maxBodyLength:
                    200 * 1024 * 1024,

                validateStatus:
                    status =>
                        status >= 200 &&
                        status < 300
            }
        );

    const buffer =
        Buffer.from(
            response.data
        );

    console.log(
        `[AUTOFB] Downloaded ${(buffer.length / 1024 / 1024).toFixed(2)} MB`
    );

    if (
        !buffer.length
    ) {

        throw new Error(
            "VIDEO_EMPTY"
        );
    }

    /*
     * Kiểm tra MP4 signature.
     *
     * MP4 thường có "ftyp" ở vị trí
     * khoảng byte 4.
     */

    const header =
        buffer
            .subarray(
                0,
                Math.min(
                    buffer.length,
                    32
                )
            )
            .toString(
                "ascii"
            );

    if (
        !header.includes("ftyp")
    ) {

        console.log(
            "[AUTOFB] Cảnh báo: file không có MP4 ftyp"
        );

        /*
         * Không xóa ngay.
         * Một số CDN có thể trả response
         * khác nhưng vẫn là video.
         */
    }

    /*
     * Không cho phép file quá nhỏ.
     */

    if (
        buffer.length <
        100 * 1024
    ) {

        await removeFile(
            filePath
        );

        throw new Error(
            "VIDEO_TOO_SMALL"
        );
    }

    /*
     * Ghi toàn bộ buffer xuống file
     */

    await fs.promises.writeFile(
        filePath,
        buffer
    );

    /*
     * Kiểm tra lại file
     */

    const stat =
        await fs.promises.stat(
            filePath
        );

    console.log(
        `[AUTOFB] File hoàn chỉnh: ${(stat.size / 1024 / 1024).toFixed(2)} MB`
    );

    return filePath;
}

// =========================================================
// REMOVE FILE
// =========================================================

async function removeFile(
    filePath
) {

    if (
        !filePath
    ) {
        return;
    }

    try {

        if (
            fs.existsSync(
                filePath
            )
        ) {

            await fs.promises.unlink(
                filePath
            );

            console.log(
                `[AUTOFB] Đã xóa cache: ${path.basename(filePath)}`
            );
        }

    } catch (error) {

        console.log(
            "[AUTOFB] Xóa cache lỗi:",
            error.message
        );
    }
}

// =========================================================
// CLEAN OLD CACHE
// =========================================================

async function cleanOldCache() {

    try {

        if (
            !fs.existsSync(
                CACHE_DIR
            )
        ) {
            return;
        }

        const files =
            await fs.promises.readdir(
                CACHE_DIR
            );

        const now =
            Date.now();

        for (
            const file of files
        ) {

            /*
             * Chỉ xóa file video của autofb
             */

            if (
                !/^fb_.*\.mp4$/i.test(
                    file
                )
            ) {
                continue;
            }

            const filePath =
                path.join(
                    CACHE_DIR,
                    file
                );

            try {

                const stat =
                    await fs.promises.stat(
                        filePath
                    );

                /*
                 * Cache quá 10 phút
                 */

                if (
                    now -
                    stat.mtimeMs >
                    10 * 60 * 1000
                ) {

                    await removeFile(
                        filePath
                    );
                }

            } catch {}
        }

    } catch (error) {

        console.log(
            "[AUTOFB] Cleanup error:",
            error.message
        );
    }
}

// =========================================================
// CLEAN CACHE EVERY 2 MINUTES
// =========================================================

setInterval(
    cleanOldCache,
    2 * 60 * 1000
);

// =========================================================
// SEND VIDEO
// =========================================================

async function sendVideo(
    api,
    threadID,
    filePath,
    title
) {

    return new Promise(
        (resolve, reject) => {

            let finished = false;

            const done = (
                error
            ) => {

                if (
                    finished
                ) {
                    return;
                }

                finished = true;

                if (
                    error
                ) {
                    reject(error);
                } else {
                    resolve();
                }
            };

            try {

                const stream =
                    fs.createReadStream(
                        filePath
                    );

                stream.on(
                    "error",
                    done
                );

                api.sendMessage(
                    {
                        body:
                            "🎬 VIDEO FACEBOOK\n" +
                            "━━━━━━━━━━━━━━\n" +
                            `📌 ${title}\n` +
                            "✅ Tải thành công!",

                        attachment:
                            stream
                    },

                    threadID,

                    error => {

                        if (
                            error
                        ) {

                            console.log(
                                "[AUTOFB] FCA SEND ERROR:",
                                error
                            );

                            done(error);

                        } else {

                            console.log(
                                "[AUTOFB] FCA đã gửi video thành công."
                            );

                            done();
                        }
                    }
                );

            } catch (error) {

                done(error);
            }
        }
    );
}

// =========================================================
// HANDLE EVENT
// =========================================================

module.exports.handleEvent =
async function ({
    api,
    event
}) {

    if (
        !event
    ) {
        return;
    }

    const body =
        String(
            event.body || ""
        );

    if (
        !body.trim()
    ) {
        return;
    }

    // =====================================================
    // KHÔNG XỬ LÝ TIN NHẮN CỦA BOT
    // =====================================================

    try {

        if (
            typeof api.getCurrentUserID ===
            "function"
        ) {

            const botID =
                api.getCurrentUserID();

            if (
                event.senderID ===
                botID
            ) {
                return;
            }
        }

    } catch {}

    // =====================================================
    // FACEBOOK URL
    // =====================================================

    if (
        !isFacebookUrl(body)
    ) {
        return;
    }

    const fbUrl =
        extractFacebookUrl(
            body
        );

    if (
        !fbUrl
    ) {
        return;
    }

    const normalized =
        normalizeUrl(
            fbUrl
        );

    // =====================================================
    // CHỐNG TRÙNG
    // =====================================================

    if (
        processingLinks.has(
            normalized
        )
    ) {

        console.log(
            "[AUTOFB] Link đang được xử lý."
        );

        return;
    }

    const recent =
        recentLinks.get(
            normalized
        );

    if (
        recent &&
        Date.now() -
        recent <
        RECENT_TIME
    ) {

        console.log(
            "[AUTOFB] Link vừa được tải."
        );

        return;
    }

    processingLinks.add(
        normalized
    );

    let filePath = null;

    try {

        // =================================================
        // API KEY
        // =================================================

        if (
            !RAPIDAPI_KEY ||
            RAPIDAPI_KEY ===
            "DAN_RAPIDAPI_KEY_MOI_VAO_DAY"
        ) {

            await api.sendMessage(
                "⚠️ Chưa cấu hình RapidAPI Key.",
                event.threadID
            );

            return;
        }

        console.log(
            "========================================"
        );

        console.log(
            "[AUTOFB] Nhận link:",
            fbUrl
        );

        // =================================================
        // GỌI API
        // =================================================

        const data =
            await callRapidAPI(
                fbUrl
            );

        console.log(
            "[AUTOFB] API trả về."
        );

        // =================================================
        // TÌM VIDEO
        // =================================================

        const videoUrl =
            findBestVideoUrl(
                data
            );

        if (
            !videoUrl
        ) {

            console.log(
                "[AUTOFB] Không tìm thấy video URL."
            );

            await api.sendMessage(
                "❌ API không trả về link video.\n\n" +
                "Có thể video không công khai " +
                "hoặc API không hỗ trợ link này.",
                event.threadID
            );

            return;
        }

        console.log(
            "[AUTOFB] Đã lấy URL video."
        );

        // =================================================
        // DOWNLOAD FULL
        // =================================================

        filePath =
            await downloadVideo(
                videoUrl
            );

        // =================================================
        // KIỂM TRA FILE
        // =================================================

        const stat =
            await fs.promises.stat(
                filePath
            );

        if (
            !stat.size
        ) {

            throw new Error(
                "VIDEO_EMPTY"
            );
        }

        console.log(
            `[AUTOFB] File: ${(stat.size / 1024 / 1024).toFixed(2)} MB`
        );

        // =================================================
        // TITLE
        // =================================================

        const title =
            findTitle(
                data
            );

        // =================================================
        // GỬI VIDEO
        // =================================================

        await sendVideo(
            api,
            event.threadID,
            filePath,
            title
        );

        // =================================================
        // MARK RECENT
        // =================================================

        recentLinks.set(
            normalized,
            Date.now()
        );

        console.log(
            "[AUTOFB] Hoàn tất."
        );

        console.log(
            "========================================"
        );

        /*
         * QUAN TRỌNG:
         *
         * Không xóa file ngay lập tức.
         *
         * FCA có thể vẫn còn xử lý attachment
         * sau callback tùy phiên bản.
         *
         * Giữ thêm 15 giây.
         */

        const fileToDelete =
            filePath;

        setTimeout(
            () => {

                removeFile(
                    fileToDelete
                );

            },
            15000
        );

        /*
         * Không để finally xóa file.
         */

        filePath = null;

    } catch (error) {

        console.log(
            "[AUTOFB ERROR]",
            error.response?.data ||
            error.message ||
            error
        );

        const errorMessage =
            String(
                error.message || ""
            );

        // =================================================
        // QUOTA
        // =================================================

        if (
            errorMessage ===
            "RAPIDAPI_QUOTA_EXCEEDED"
        ) {

            await api.sendMessage(
                "⚠️ RapidAPI đã hết quota tháng.\n\n" +
                "Hãy chờ quota reset hoặc nâng gói RapidAPI.",
                event.threadID
            );

            return;
        }

        // =================================================
        // 429
        // =================================================

        if (
            errorMessage ===
            "HTTP_429"
        ) {

            await api.sendMessage(
                "⏳ RapidAPI đang giới hạn request.\n" +
                "Vui lòng thử lại sau.",
                event.threadID
            );

            return;
        }

        // =================================================
        // 500
        // =================================================

        if (
            errorMessage ===
            "HTTP_500"
        ) {

            await api.sendMessage(
                "❌ RapidAPI đang lỗi máy chủ (500).\n" +
                "Bot đã thử lại nhưng chưa thành công.",
                event.threadID
            );

            return;
        }

        // =================================================
        // 502
        // =================================================

        if (
            errorMessage ===
            "HTTP_502"
        ) {

            await api.sendMessage(
                "❌ RapidAPI Gateway đang lỗi (502).\n" +
                "Vui lòng thử lại sau.",
                event.threadID
            );

            return;
        }

        // =================================================
        // 503
        // =================================================

        if (
            errorMessage ===
            "HTTP_503"
        ) {

            await api.sendMessage(
                "❌ RapidAPI đang tạm thời không khả dụng (503).",
                event.threadID
            );

            return;
        }

        // =================================================
        // 504
        // =================================================

        if (
            errorMessage ===
            "HTTP_504"
        ) {

            await api.sendMessage(
                "❌ RapidAPI timeout (504).\n" +
                "Vui lòng thử lại sau.",
                event.threadID
            );

            return;
        }

        // =================================================
        // VIDEO TOO SMALL
        // =================================================

        if (
            errorMessage ===
            "VIDEO_TOO_SMALL"
        ) {

            await api.sendMessage(
                "❌ Video tải về không đầy đủ.\n" +
                "Vui lòng thử lại link khác.",
                event.threadID
            );

            return;
        }

        // =================================================
        // VIDEO EMPTY
        // =================================================

        if (
            errorMessage ===
            "VIDEO_EMPTY"
        ) {

            await api.sendMessage(
                "❌ API trả về video rỗng.",
                event.threadID
            );

            return;
        }

        // =================================================
        // DEFAULT
        // =================================================

        await api.sendMessage(
            "❌ Không thể tải video Facebook.\n\n" +
            "Hãy thử lại với link Facebook công khai khác.",
            event.threadID
        );

    } finally {

        /*
         * Chỉ xóa processing.
         */

        processingLinks.delete(
            normalized
        );

        /*
         * Nếu lỗi trước khi gửi thành công,
         * file vẫn phải được xóa.
         */

        if (
            filePath
        ) {

            await removeFile(
                filePath
            );
        }

        /*
         * Xóa recent sau thời gian chống spam.
         */

        setTimeout(
            () => {

                const time =
                    recentLinks.get(
                        normalized
                    );

                if (
                    time &&
                    Date.now() -
                    time >=
                    RECENT_TIME
                ) {

                    recentLinks.delete(
                        normalized
                    );
                }

            },
            RECENT_TIME + 1000
        );
    }
};

// =========================================================
// RUN
// =========================================================

module.exports.run =
async function () {
    return;
};