"use strict";

const fs = require("fs-extra");
const path = require("path");
const https = require("https");

// =========================================================
// CONFIG
// =========================================================

module.exports.config = {
    name: "timcapcut",
    version: "8.0.0",
    hasPermssion: 0,
    credits: "ChatGPT",
    description: "Tìm kiếm mẫu CapCut và tải video",
    commandCategory: "Tiện ích",
    usages: ".timcapcut <từ khóa>",
    cooldowns: 5
};

// =========================================================
// APIFY TOKEN
// =========================================================

const APIFY_TOKEN =
    "apify_api_KQRaOOqkNV6xO76UAgMeDEXJ8JQ8vy2Xt8Pb";

// =========================================================
// ACTOR TÌM KIẾM
// =========================================================

const SEARCH_API =
    "https://api.apify.com/v2/actors/" +
    "rp_openpro.ai~capcut-trending-scraper/" +
    "run-sync-get-dataset-items";

// =========================================================
// ACTOR DOWNLOAD
// =========================================================

const DOWNLOAD_API =
    "https://api.apify.com/v2/actors/" +
    "scrapers-hub~capcut-video-downloader/" +
    "run-sync-get-dataset-items";

// =========================================================
// CACHE
// =========================================================

const CACHE_DIR =
    path.join(
        __dirname,
        "cache"
    );

fs.ensureDirSync(CACHE_DIR);

// =========================================================
// APIFY REQUEST
// =========================================================

function apifyRequest(
    url,
    input
) {

    return new Promise(
        (resolve, reject) => {

            const request =
                https.request(
                    url,
                    {
                        method: "POST",

                        headers: {
                            "Authorization":
                                `Bearer ${APIFY_TOKEN}`,

                            "Content-Type":
                                "application/json",

                            "Accept":
                                "application/json",

                            "User-Agent":
                                "Mozilla/5.0"
                        },

                        timeout: 300000
                    },

                    response => {

                        let body = "";

                        response.setEncoding(
                            "utf8"
                        );

                        response.on(
                            "data",
                            chunk => {
                                body += chunk;
                            }
                        );

                        response.on(
                            "end",
                            () => {

                                if (
                                    response.statusCode < 200 ||
                                    response.statusCode >= 300
                                ) {

                                    console.error(
                                        "[CAPCUT] HTTP:",
                                        response.statusCode,
                                        body.slice(
                                            0,
                                            2000
                                        )
                                    );

                                    return reject(
                                        new Error(
                                            `Apify HTTP ${response.statusCode}`
                                        )
                                    );
                                }

                                if (
                                    !body.trim()
                                ) {

                                    return reject(
                                        new Error(
                                            "Apify trả dữ liệu rỗng."
                                        )
                                    );
                                }

                                try {

                                    resolve(
                                        JSON.parse(
                                            body
                                        )
                                    );

                                } catch (error) {

                                    console.error(
                                        "[CAPCUT] JSON ERROR:",
                                        body.slice(
                                            0,
                                            3000
                                        )
                                    );

                                    reject(
                                        new Error(
                                            "API trả JSON không hợp lệ."
                                        )
                                    );
                                }
                            }
                        );
                    }
                );

            request.on(
                "error",
                reject
            );

            request.on(
                "timeout",
                () => {

                    request.destroy();

                    reject(
                        new Error(
                            "Apify timeout."
                        )
                    );
                }
            );

            request.write(
                JSON.stringify(
                    input
                )
            );

            request.end();
        }
    );
}

// =========================================================
// LẤY ARRAY TỪ OUTPUT
// =========================================================

function getItems(
    data
) {

    if (
        Array.isArray(data)
    ) {
        return data;
    }

    if (
        data &&
        Array.isArray(data.items)
    ) {
        return data.items;
    }

    if (
        data &&
        Array.isArray(data.data)
    ) {
        return data.data;
    }

    if (
        data &&
        Array.isArray(data.results)
    ) {
        return data.results;
    }

    return [];
}

// =========================================================
// SEARCH
// =========================================================

async function searchCapCut(
    keyword
) {

    console.log(
        "[CAPCUT] 🔎 SEARCH:",
        keyword
    );

    const result =
        await apifyRequest(
            SEARCH_API,
            {
                limit: 100,

                keywords: [
                    keyword
                ],

                sinceDays: 0
            }
        );

    return getItems(
        result
    );
}

// =========================================================
// LINK CAPCUT
// =========================================================

function isCapCutUrl(
    url
) {

    if (
        typeof url !== "string"
    ) {
        return false;
    }

    return /^https?:\/\/(?:www\.)?capcut\.com\//i
        .test(
            url
        );
}

// =========================================================
// LẤY LINK MẪU
// =========================================================

function getTemplateUrl(
    item
) {

    /*
     * Actor mới
     */

    if (
        isCapCutUrl(
            item.templateUrl
        )
    ) {

        return item.templateUrl;
    }

    /*
     * JSON bạn gửi:
     *
     * "url":
     * "https://www.capcut.com/template-detail/..."
     */

    if (
        isCapCutUrl(
            item.url
        )
    ) {

        return item.url;
    }

    return null;
}

// =========================================================
// LẤY VIDEO URL
// =========================================================

function getVideoUrl(
    item
) {

    const urls = [

        item.videoUrl,

        item.videoURL,

        item.video_url,

        item.previewVideoUrl,

        item.preview_video_url
    ];

    for (
        const url of urls
    ) {

        if (
            typeof url === "string" &&
            /^https?:\/\//i.test(
                url
            )
        ) {

            return url;
        }
    }

    return null;
}

// =========================================================
// CHUYỂN DỮ LIỆU
// =========================================================

function normalize(
    item
) {

    return {

        title:
            String(
                item.title ||
                "CapCut Template"
            ),

        author:
            String(
                item.authorName ||
                item.author ||
                "CapCut"
            ),

        usage:
            Number(
                item.usageAmount ||
                0
            ),

        views:
            Number(
                item.playAmount ||
                0
            ),

        likes:
            Number(
                item.likeCount ||
                0
            ),

        velocity:
            Number(
                item.velocity ||
                0
            ),

        templateUrl:
            getTemplateUrl(
                item
            ),

        videoUrl:
            getVideoUrl(
                item
            ),

        publishedAt:
            item.publishedAt ||
            null,

        raw:
            item
    };
}

// =========================================================
// TỪ KHÓA TIẾNG VIỆT
// =========================================================

const VIETNAMESE_WORDS = [

    "việt",
    "việt nam",
    "vietnam",
    "vn",

    "tình",
    "tình yêu",
    "yêu",
    "người yêu",

    "anh",
    "em",

    "mẹ",
    "cha",
    "bố",
    "ba",

    "gia đình",

    "sinh nhật",

    "đám cưới",
    "đám hỏi",
    "cưới",

    "thất tình",

    "buồn",
    "vui",

    "nhạc",

    "tết",

    "quê",
    "quê hương",

    "thanh xuân",

    "bạn bè",

    "học sinh",
    "sinh viên",

    "du lịch",

    "hà nội",
    "sài gòn",
    "tphcm",
    "hồ chí minh",
    "đà nẵng",

    "cần thơ",
    "hải phòng",

    "kỷ niệm",
    "kỉ niệm",

    "chúc mừng",

    "cô gái",
    "chàng trai",

    "crush",

    "chia tay",

    "cô đơn",

    "mưa",

    "nắng",

    "lãng mạn"
];

// =========================================================
// CHẤM ĐIỂM TIẾNG VIỆT
// =========================================================

function vietnameseScore(
    item,
    keyword
) {

    const title =
        String(
            item.title || ""
        ).toLowerCase();

    const key =
        String(
            keyword || ""
        ).toLowerCase();

    let score = 0;

    // =====================================================
    // KHỚP NGUYÊN TỪ KHÓA
    // =====================================================

    if (
        key &&
        title.includes(
            key
        )
    ) {

        score += 300;
    }

    // =====================================================
    // CÓ DẤU TIẾNG VIỆT
    // =====================================================

    const vietnameseAccent =
        /[ăâđêôơưáàảãạắằẳẵặấầẩẫậéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/i;

    if (
        vietnameseAccent.test(
            title
        )
    ) {

        score += 180;
    }

    // =====================================================
    // TỪ TIẾNG VIỆT
    // =====================================================

    for (
        const word of VIETNAMESE_WORDS
    ) {

        if (
            title.includes(
                word
            )
        ) {

            score += 25;
        }
    }

    // =====================================================
    // HASHTAG VIỆT
    // =====================================================

    if (
        /#vietnam/i.test(
            title
        )
    ) {

        score += 100;
    }

    if (
        /#vietnamese/i.test(
            title
        )
    ) {

        score += 100;
    }

    if (
        /#vn\b/i.test(
            title
        )
    ) {

        score += 50;
    }

    // =====================================================
    // ƯU TIÊN TITLE CÓ NHIỀU KÝ TỰ VIỆT
    // =====================================================

    const matches =
        title.match(
            /[ăâđêôơưáàảãạắằẳẵặấầẩẫậéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/gi
        );

    if (
        matches &&
        matches.length >= 2
    ) {

        score +=
            Math.min(
                matches.length * 5,
                100
            );
    }

    return score;
}

// =========================================================
// ĐIỂM PHÙ HỢP CHUNG
// =========================================================

function relevanceScore(
    item,
    keyword
) {

    const vi =
        vietnameseScore(
            item,
            keyword
        );

    const usage =
        Math.log10(
            Math.max(
                1,
                item.usage
            )
        ) * 10;

    const velocity =
        Math.log10(
            Math.max(
                1,
                item.velocity
            )
        ) * 5;

    return (
        vi +
        usage +
        velocity
    );
}

// =========================================================
// FORMAT SỐ
// =========================================================

function formatNumber(
    number
) {

    number =
        Number(
            number || 0
        );

    if (
        number >= 1000000000
    ) {

        return (
            (number / 1000000000)
                .toFixed(1)
                .replace(
                    ".0",
                    ""
                ) +
            "B"
        );
    }

    if (
        number >= 1000000
    ) {

        return (
            (number / 1000000)
                .toFixed(1)
                .replace(
                    ".0",
                    ""
                ) +
            "M"
        );
    }

    if (
        number >= 1000
    ) {

        return (
            (number / 1000)
                .toFixed(1)
                .replace(
                    ".0",
                    ""
                ) +
            "K"
        );
    }

    return String(
        number
    );
}

// =========================================================
// TÌM VIDEO SÂU TRONG JSON
// =========================================================

function findVideoDeep(
    data,
    depth = 0
) {

    if (
        !data ||
        depth > 15
    ) {
        return null;
    }

    if (
        typeof data === "string"
    ) {

        if (
            /^https?:\/\//i.test(
                data
            ) &&
            (
                /\.mp4(?:\?|$)/i.test(
                    data
                ) ||
                /video/i.test(
                    data
                ) ||
                /ibyteimg/i.test(
                    data
                ) ||
                /capcut/i.test(
                    data
                )
            )
        ) {

            return data;
        }

        return null;
    }

    if (
        Array.isArray(data)
    ) {

        /*
         * Ưu tiên media HD không watermark
         */

        const preferred =
            data.find(
                x =>
                    x &&
                    typeof x ===
                        "object" &&
                    (
                        x.quality ===
                            "hd_no_watermark" ||
                        x.quality ===
                            "no_watermark"
                    ) &&
                    typeof x.url ===
                        "string"
            );

        if (
            preferred
        ) {

            return preferred.url;
        }

        for (
            const value of data
        ) {

            const found =
                findVideoDeep(
                    value,
                    depth + 1
                );

            if (
                found
            ) {

                return found;
            }
        }

        return null;
    }

    if (
        typeof data === "object"
    ) {

        /*
         * Ưu tiên các key thường gặp
         */

        const priorityKeys = [

            "videoUrl",
            "videoURL",
            "video_url",

            "downloadUrl",
            "downloadURL",
            "download_url",

            "playUrl",
            "playURL",
            "play_url",

            "url",

            "medias",
            "media",

            "result"
        ];

        for (
            const key of priorityKeys
        ) {

            if (
                data[key] !==
                undefined
            ) {

                const found =
                    findVideoDeep(
                        data[key],
                        depth + 1
                    );

                if (
                    found
                ) {

                    return found;
                }
            }
        }

        /*
         * Quét phần còn lại
         */

        for (
            const key of Object.keys(
                data
            )
        ) {

            if (
                priorityKeys.includes(
                    key
                )
            ) {
                continue;
            }

            const found =
                findVideoDeep(
                    data[key],
                    depth + 1
                );

            if (
                found
            ) {

                return found;
            }
        }
    }

    return null;
}

// =========================================================
// DOWNLOAD APIFY
// =========================================================

async function downloadFromApify(
    templateUrl
) {

    if (
        !isCapCutUrl(
            templateUrl
        )
    ) {

        throw new Error(
            "Link mẫu CapCut không hợp lệ."
        );
    }

    console.log(
        "[CAPCUT] 📥 DOWNLOAD:",
        templateUrl
    );

    const result =
        await apifyRequest(
            DOWNLOAD_API,
            {
                urls: [
                    templateUrl
                ]
            }
        );

    console.log(
        "[CAPCUT] 📦 DOWNLOAD OUTPUT"
    );

    const video =
        findVideoDeep(
            result
        );

    if (
        !video
    ) {

        console.error(
            "[CAPCUT] Không tìm thấy media:",
            JSON.stringify(
                result
            ).slice(
                0,
                5000
            )
        );

        throw new Error(
            "Downloader không trả về video MP4."
        );
    }

    return video;
}

// =========================================================
// DOWNLOAD FILE
// =========================================================

function downloadFile(
    url,
    filePath,
    redirect = 0
) {

    return new Promise(
        (resolve, reject) => {

            if (
                redirect > 10
            ) {

                return reject(
                    new Error(
                        "Quá nhiều redirect."
                    )
                );
            }

            const request =
                https.get(
                    url,
                    {
                        headers: {
                            "User-Agent":
                                "Mozilla/5.0",

                            "Accept":
                                "*/*"
                        },

                        timeout:
                            180000
                    },

                    response => {

                        /*
                         * Redirect
                         */

                        if (
                            [
                                301,
                                302,
                                303,
                                307,
                                308
                            ].includes(
                                response.statusCode
                            ) &&
                            response.headers.location
                        ) {

                            response.resume();

                            return downloadFile(
                                response.headers.location,
                                filePath,
                                redirect + 1
                            )
                                .then(
                                    resolve
                                )
                                .catch(
                                    reject
                                );
                        }

                        if (
                            response.statusCode !==
                            200
                        ) {

                            response.resume();

                            return reject(
                                new Error(
                                    `Video HTTP ${response.statusCode}`
                                )
                            );
                        }

                        const file =
                            fs.createWriteStream(
                                filePath
                            );

                        response.pipe(
                            file
                        );

                        file.on(
                            "finish",
                            () => {

                                file.close(
                                    () => {

                                        resolve(
                                            filePath
                                        );
                                    }
                                );
                            }
                        );

                        file.on(
                            "error",
                            error => {

                                fs.remove(
                                    filePath
                                ).catch(
                                    () => {}
                                );

                                reject(
                                    error
                                );
                            }
                        );
                    }
                );

            request.on(
                "error",
                error => {

                    fs.remove(
                        filePath
                    ).catch(
                        () => {}
                    );

                    reject(
                        error
                    );
                }
            );

            request.on(
                "timeout",
                () => {

                    request.destroy();

                    fs.remove(
                        filePath
                    ).catch(
                        () => {}
                    );

                    reject(
                        new Error(
                            "Tải video timeout."
                        )
                    );
                }
            );
        }
    );
}

// =========================================================
// GỬI VIDEO
// =========================================================

async function sendVideo(
    api,
    event,
    item
) {

    if (
        !item.templateUrl
    ) {

        throw new Error(
            "Mẫu không có link CapCut."
        );
    }

    if (
        !isCapCutUrl(
            item.templateUrl
        )
    ) {

        throw new Error(
            "Link mẫu không phải link CapCut."
        );
    }

    const fileName =
        "capcut_" +
        Date.now() +
        "_" +
        Math.random()
            .toString(36)
            .slice(2) +
        ".mp4";

    const filePath =
        path.join(
            CACHE_DIR,
            fileName
        );

    try {

        let videoUrl =
            item.videoUrl;

        /*
         * Nếu search Actor đã trả videoUrl
         * thì dùng luôn.
         */

        if (
            videoUrl
        ) {

            console.log(
                "[CAPCUT] 🎥 Dùng videoUrl từ search"
            );

        } else {

            /*
             * Nếu không có thì gọi Downloader
             */

            console.log(
                "[CAPCUT] 🔄 Gọi downloader..."
            );

            videoUrl =
                await downloadFromApify(
                    item.templateUrl
                );
        }

        if (
            !videoUrl
        ) {

            throw new Error(
                "Không lấy được video."
            );
        }

        console.log(
            "[CAPCUT] 🎥 VIDEO:",
            videoUrl.slice(
                0,
                200
            )
        );

        await api.sendMessage(
            "⬇️ Đang tải video CapCut...",
            event.threadID
        );

        await downloadFile(
            videoUrl,
            filePath
        );

        const stat =
            await fs.stat(
                filePath
            );

        if (
            stat.size < 10000
        ) {

            throw new Error(
                "File video quá nhỏ hoặc không hợp lệ."
            );
        }

        const message =
            "╭──────────────╮\n" +
            "│ 🎬 CAPCUT │\n" +
            "╰──────────────╯\n\n" +

            `🎞️ ${item.title}\n` +
            `👤 ${item.author}\n\n` +

            "🔗 Link mẫu:\n" +
            `${item.templateUrl}\n\n` +

            `📊 Lượt dùng: ${formatNumber(item.usage)}\n` +
            `👀 Lượt xem: ${formatNumber(item.views)}\n\n` +

            "✅ Đã tải video.";

        await api.sendMessage(
            {
                body:
                    message,

                attachment:
                    fs.createReadStream(
                        filePath
                    )
            },

            event.threadID
        );

    } finally {

        setTimeout(
            () => {

                fs.remove(
                    filePath
                ).catch(
                    () => {}
                );

            },
            20000
        );
    }
}

// =========================================================
// RUN COMMAND
// =========================================================

module.exports.run =
async function ({
    api,
    event,
    args
}) {

    if (
        !APIFY_TOKEN ||
        APIFY_TOKEN ===
            "DAN_TOKEN_APIFY_CUA_BAN_VAO_DAY"
    ) {

        return api.sendMessage(
            "❌ Bạn chưa nhập APIFY_TOKEN vào timcapcut.js.",
            event.threadID
        );
    }

    const keyword =
        Array.isArray(args)
            ? args.join(" ").trim()
            : "";

    if (
        !keyword
    ) {

        return api.sendMessage(
            "╭──────────────╮\n" +
            "│ 🔎 TÌM CAPCUT │\n" +
            "╰──────────────╯\n\n" +

            "Dùng:\n" +
            ".timcapcut <từ khóa>\n\n" +

            "Ví dụ:\n" +
            ".timcapcut tình yêu\n" +
            ".timcapcut sinh nhật\n" +
            ".timcapcut anime\n" +
            ".timcapcut thất tình",

            event.threadID
        );
    }

    try {

        await api.sendMessage(
            `🔎 Đang tìm mẫu CapCut "${keyword}"...`,
            event.threadID
        );

        const raw =
            await searchCapCut(
                keyword
            );

        console.log(
            "[CAPCUT] 📦 RESULTS:",
            raw.length
        );

        /*
         * Normalize
         */

        let results =
            raw
                .map(
                    normalize
                )
                .filter(
                    item =>
                        item.templateUrl &&
                        isCapCutUrl(
                            item.templateUrl
                        )
                );

        if (
            !results.length
        ) {

            return api.sendMessage(
                "❌ Không tìm thấy mẫu CapCut phù hợp.",
                event.threadID
            );
        }

        /*
         * Chấm điểm
         */

        results =
            results
                .map(
                    item => ({

                        ...item,

                        _score:
                            relevanceScore(
                                item,
                                keyword
                            )
                    })
                )
                .sort(
                    (a, b) =>
                        b._score -
                        a._score
                );

        /*
         * Loại URL trùng
         */

        const seen =
            new Set();

        results =
            results.filter(
                item => {

                    const url =
                        String(
                            item.templateUrl
                        );

                    if (
                        seen.has(
                            url
                        )
                    ) {

                        return false;
                    }

                    seen.add(
                        url
                    );

                    return true;
                }
            );

        /*
         * Lấy 5 mẫu
         */

        results =
            results.slice(
                0,
                5
            );

        // =====================================================
        // HIỂN THỊ
        // =====================================================

        let message =
            "╭────────────────╮\n" +
            "│ 🎬 MẪU CAPCUT │\n" +
            "╰────────────────╯\n\n" +

            `🔎 Từ khóa: ${keyword}\n\n`;

        results.forEach(
            (
                item,
                index
            ) => {

                message +=
                    `${index + 1}️⃣ ${item.title}\n` +
                    `👤 ${item.author}\n` +
                    `🔥 Dùng: ${formatNumber(item.usage)}` +
                    ` • 👀 ${formatNumber(item.views)}\n\n`;
            }
        );

        message +=
            "━━━━━━━━━━━━━━━━━━\n" +
            `👉 Reply 1-${results.length} để chọn mẫu\n` +
            "⏱️ Hết hạn sau 60 giây.";

        const sent =
            await api.sendMessage(
                message,
                event.threadID
            );

        if (
            !sent ||
            !sent.messageID
        ) {

            console.log(
                "[CAPCUT] ❌ Không nhận được messageID"
            );

            return;
        }

        /*
         * Đảm bảo handleReply
         */

        if (
            !Array.isArray(
                global.client.handleReply
            )
        ) {

            global.client.handleReply =
                [];
        }

        /*
         * Xóa handle cũ cùng messageID
         */

        global.client.handleReply =
            global.client.handleReply.filter(
                item =>
                    String(
                        item.messageID
                    ) !==
                    String(
                        sent.messageID
                    )
            );

        /*
         * Thêm handle
         */

        global.client.handleReply.push({

            name:
                module.exports.config.name,

            messageID:
                sent.messageID,

            author:
                event.senderID,

            threadID:
                event.threadID,

            results,

            expire:
                Date.now() +
                60000
        });

        console.log(
            "[CAPCUT] ✅ HANDLE REGISTER:",
            sent.messageID
        );

        /*
         * Tự hết hạn
         */

        setTimeout(
            () => {

                if (
                    !Array.isArray(
                        global.client.handleReply
                    )
                ) {
                    return;
                }

                global.client.handleReply =
                    global.client.handleReply.filter(
                        item =>
                            String(
                                item.messageID
                            ) !==
                            String(
                                sent.messageID
                            )
                    );

            },
            60000
        );

    } catch (
        error
    ) {

        console.error(
            "[CAPCUT] ❌ SEARCH ERROR:",
            error
        );

        return api.sendMessage(
            "❌ Tìm kiếm CapCut thất bại.\n\n" +
            `📌 ${error.message}`,
            event.threadID
        );
    }
};

// =========================================================
// HANDLE REPLY
// =========================================================

module.exports.handleReply =
async function ({
    api,
    event,
    handleReply
}) {

    // =====================================================
    // ANTI DOUBLE
    // =====================================================

    if (
        !global.__CAPCUT_REPLY_LOCK
    ) {

        global.__CAPCUT_REPLY_LOCK =
            new Map();
    }

    const lockKey =
        [
            event.threadID,
            event.senderID,
            handleReply.messageID
        ].join(
            "_"
        );

    if (
        global.__CAPCUT_REPLY_LOCK.has(
            lockKey
        )
    ) {

        console.log(
            "[CAPCUT] ⛔ REPLY TRÙNG:",
            lockKey
        );

        return;
    }

    /*
     * Khóa NGAY LẬP TỨC
     */

    global.__CAPCUT_REPLY_LOCK.set(
        lockKey,
        Date.now()
    );

    setTimeout(
        () => {

            global.__CAPCUT_REPLY_LOCK.delete(
                lockKey
            );

        },
        120000
    );

    // =====================================================
    // CHECK INPUT
    // =====================================================

    const answer =
        String(
            event.body || ""
        ).trim();

    if (
        !/^[1-5]$/.test(
            answer
        )
    ) {

        return api.sendMessage(
            "❌ Hãy reply số 1-5 để chọn mẫu.",
            event.threadID
        );
    }

    // =====================================================
    // CHECK SESSION
    // =====================================================

    if (
        !handleReply ||
        !Array.isArray(
            handleReply.results
        )
    ) {

        return api.sendMessage(
            "❌ Danh sách mẫu không còn.",
            event.threadID
        );
    }

    // =====================================================
    // CHỈ NGƯỜI TÌM MỚI ĐƯỢC CHỌN
    // =====================================================

    if (
        handleReply.author &&
        String(
            event.senderID
        ) !==
        String(
            handleReply.author
        )
    ) {

        return api.sendMessage(
            "⚠️ Chỉ người tìm mẫu mới được chọn.",
            event.threadID
        );
    }

    // =====================================================
    // CHECK EXPIRE
    // =====================================================

    if (
        handleReply.expire &&
        Date.now() >
        handleReply.expire
    ) {

        return api.sendMessage(
            "⏱️ Danh sách mẫu đã hết hạn.",
            event.threadID
        );
    }

    // =====================================================
    // LẤY ITEM
    // =====================================================

    const index =
        parseInt(
            answer,
            10
        ) - 1;

    const item =
        handleReply.results[
            index
        ];

    if (
        !item
    ) {

        return api.sendMessage(
            "❌ Mẫu bạn chọn không tồn tại.",
            event.threadID
        );
    }

    // =====================================================
    // XÓA HANDLE TRƯỚC KHI DOWNLOAD
    // =====================================================

    if (
        Array.isArray(
            global.client.handleReply
        )
    ) {

        global.client.handleReply =
            global.client.handleReply.filter(
                x =>
                    String(
                        x.messageID
                    ) !==
                    String(
                        handleReply.messageID
                    )
            );
    }

    console.log(
        "[CAPCUT] 🎯 CHỌN MẪU:",
        answer
    );

    console.log(
        "[CAPCUT] 🔗 LINK MẪU:",
        item.templateUrl
    );

    try {

        await api.sendMessage(
            `🎬 Đã chọn mẫu ${answer}.\n` +
            "📥 Đang lấy video...",
            event.threadID
        );

        await sendVideo(
            api,
            event,
            item
        );

    } catch (
        error
    ) {

        console.error(
            "[CAPCUT] ❌ DOWNLOAD ERROR:",
            error
        );

        return api.sendMessage(
            "❌ Tải video thất bại.\n\n" +
            `📌 ${error.message}`,
            event.threadID
        );
    }
};