"use strict";

const fs = require("fs");
const path = require("path");
const http = require("http");
const https = require("https");
const { URL } = require("url");

/* =========================================================
 * SOUNDCLOUD v4.1
 *
 * Giữ nguyên API:
 * - Apify: automation-lab~soundcloud-scraper
 * - RapidAPI:
 *   soundcloud-scraper-and-downloader-api.p.rapidapi.com
 *
 * Luồng:
 * .scl <tên bài>
 *      ↓
 * Apify Search
 *      ↓
 * 5 kết quả
 *      ↓
 * Reply 1-5
 *      ↓
 * RapidAPI
 *      ↓
 * download_url
 *      ↓
 * Stream → Disk
 *      ↓
 * Gửi thông tin
 *      ↓
 * 1 giây
 *      ↓
 * Gửi audio
 *      ↓
 * Xóa file
 * ========================================================= */


/* =========================================================
 * CONFIG
 * ========================================================= */

module.exports.config = {
    name: "scl",
    version: "4.1.0",
    hasPermssion: 0,
    credits: "ChatGPT",
    description: "Tìm kiếm và tải nhạc SoundCloud",
    commandCategory: "music",
    usages: ".scl <tên bài>",
    cooldowns: 5
};


/* =========================================================
 * API CONFIG
 *
 * API CŨ GIỮ NGUYÊN.
 *
 * Ưu tiên ENV.
 * Nếu không có ENV thì dùng token cũ của bạn.
 * ========================================================= */

const APIFY_API_TOKEN =
    process.env.APIFY_API_TOKEN ||
    "apify_api_KQRaOOqkNV6xO76UAgMeDEXJ8JQ8vy2Xt8Pb";

const APIFY_ACTOR_ID =
    "automation-lab~soundcloud-scraper";

const RAPIDAPI_KEY =
    process.env.RAPIDAPI_KEY ||
    "bfed4b2531msh0ef26b25a49dbcap17ea51jsne0e1c0ac9e81";

const RAPIDAPI_HOST =
    "soundcloud-scraper-and-downloader-api.p.rapidapi.com";

const RAPIDAPI_TRACK_PATH =
    "/sc/track/direct";


/* =========================================================
 * SETTINGS
 * ========================================================= */

const MAX_RESULTS = 5;

const SEARCH_TIMEOUT = 180000;

const DOWNLOAD_TIMEOUT = 180000;

const REPLY_EXPIRE = 5 * 60 * 1000;

const CACHE_DIR = path.join(
    __dirname,
    "cache",
    "soundcloud"
);


/* =========================================================
 * CACHE DIRECTORY
 * ========================================================= */

try {
    if (!fs.existsSync(CACHE_DIR)) {
        fs.mkdirSync(CACHE_DIR, {
            recursive: true
        });
    }
} catch (error) {
    console.log(
        "[SOUNDCLOUD] Không thể tạo cache:",
        error.message
    );
}


/* =========================================================
 * UTILS
 * ========================================================= */

function sleep(ms) {
    return new Promise(resolve => {
        setTimeout(resolve, ms);
    });
}


function safeText(value) {
    if (
        value === undefined ||
        value === null
    ) {
        return "";
    }

    return String(value).trim();
}


function cleanTitle(value) {
    return safeText(value)
        .replace(/[\r\n]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}


/* =========================================================
 * FORMAT DURATION
 * ========================================================= */

function formatDuration(value) {
    let number = Number(value);

    if (
        !number ||
        !isFinite(number)
    ) {
        return "??:??";
    }

    /*
     * SoundCloud thường trả milliseconds.
     * Nếu số nhỏ hơn 1000 thì coi là seconds.
     */

    if (number < 1000) {
        number *= 1000;
    }

    const total = Math.floor(number / 1000);

    const hours = Math.floor(total / 3600);

    const minutes = Math.floor(
        (total % 3600) / 60
    );

    const seconds = total % 60;

    if (hours > 0) {
        return (
            String(hours).padStart(2, "0") +
            ":" +
            String(minutes).padStart(2, "0") +
            ":" +
            String(seconds).padStart(2, "0")
        );
    }

    return (
        String(minutes).padStart(2, "0") +
        ":" +
        String(seconds).padStart(2, "0")
    );
}


/* =========================================================
 * FORMAT FILE SIZE
 * ========================================================= */

function formatFileSize(bytes) {
    const size = Number(bytes);

    if (
        !size ||
        size <= 0
    ) {
        return "?? MB";
    }

    if (size < 1024) {
        return `${size} B`;
    }

    if (size < 1024 * 1024) {
        return (
            (size / 1024).toFixed(1) +
            " KB"
        );
    }

    return (
        (size / 1024 / 1024).toFixed(2) +
        " MB"
    );
}


/* =========================================================
 * HTTP JSON REQUEST
 *
 * Retry:
 * - 429
 * - 5xx
 * - timeout
 * - network error
 * ========================================================= */

function requestJSON(
    requestUrl,
    options = {},
    body = null,
    timeout = 60000,
    retry = 0
) {
    return new Promise(
        (resolve, reject) => {

            let parsed;

            try {
                parsed = new URL(requestUrl);
            } catch (error) {
                return reject(
                    new Error(
                        "URL không hợp lệ: " +
                        requestUrl
                    )
                );
            }

            const transport =
                parsed.protocol === "https:"
                    ? https
                    : http;

            const requestOptions = {
                method:
                    options.method || "GET",

                hostname:
                    parsed.hostname,

                port:
                    parsed.port ||
                    (
                        parsed.protocol === "https:"
                            ? 443
                            : 80
                    ),

                path:
                    parsed.pathname +
                    parsed.search,

                headers:
                    options.headers || {},

                timeout
            };

            let settled = false;

            const req =
                transport.request(
                    requestOptions,
                    res => {

                        let data = "";

                        res.setEncoding("utf8");

                        res.on(
                            "data",
                            chunk => {
                                data += chunk;
                            }
                        );

                        res.on(
                            "end",
                            async () => {

                                if (settled) {
                                    return;
                                }

                                const status =
                                    res.statusCode || 0;


                                /* ==========================
                                 * 429
                                 * ========================== */

                                if (
                                    status === 429 &&
                                    retry < 3
                                ) {

                                    const wait =
                                        (retry + 1) * 2500;

                                    console.log(
                                        `[SOUNDCLOUD HTTP] 429 → retry ${retry + 1} sau ${wait}ms`
                                    );

                                    await sleep(wait);

                                    try {
                                        const result =
                                            await requestJSON(
                                                requestUrl,
                                                options,
                                                body,
                                                timeout,
                                                retry + 1
                                            );

                                        if (!settled) {
                                            settled = true;
                                            resolve(result);
                                        }

                                    } catch (error) {

                                        if (!settled) {
                                            settled = true;
                                            reject(error);
                                        }
                                    }

                                    return;
                                }


                                /* ==========================
                                 * 5XX
                                 * ========================== */

                                if (
                                    status >= 500 &&
                                    status <= 599 &&
                                    retry < 3
                                ) {

                                    const wait =
                                        (retry + 1) * 3000;

                                    console.log(
                                        `[SOUNDCLOUD HTTP] ${status} → retry ${retry + 1}`
                                    );

                                    await sleep(wait);

                                    try {

                                        const result =
                                            await requestJSON(
                                                requestUrl,
                                                options,
                                                body,
                                                timeout,
                                                retry + 1
                                            );

                                        if (!settled) {
                                            settled = true;
                                            resolve(result);
                                        }

                                    } catch (error) {

                                        if (!settled) {
                                            settled = true;
                                            reject(error);
                                        }
                                    }

                                    return;
                                }


                                /* ==========================
                                 * HTTP ERROR
                                 * ========================== */

                                if (
                                    status < 200 ||
                                    status >= 300
                                ) {

                                    settled = true;

                                    return reject(
                                        new Error(
                                            `HTTP ${status}: ${data.slice(0, 2000)}`
                                        )
                                    );
                                }


                                /* ==========================
                                 * EMPTY
                                 * ========================== */

                                if (!data) {

                                    settled = true;

                                    return resolve(null);
                                }


                                /* ==========================
                                 * JSON
                                 * ========================== */

                                try {

                                    const parsedData =
                                        JSON.parse(data);

                                    settled = true;

                                    resolve(parsedData);

                                } catch (_) {

                                    /*
                                     * Một số API trả text.
                                     */

                                    settled = true;

                                    resolve(data);
                                }
                            }
                        );
                    }
                );


            /* ==========================
             * TIMEOUT
             * ========================== */

            req.on(
                "timeout",
                () => {

                    if (settled) {
                        return;
                    }

                    req.destroy();

                    if (retry < 3) {

                        const wait =
                            (retry + 1) * 2000;

                        console.log(
                            `[SOUNDCLOUD HTTP] Timeout → retry ${retry + 1}`
                        );

                        setTimeout(
                            async () => {

                                try {

                                    const result =
                                        await requestJSON(
                                            requestUrl,
                                            options,
                                            body,
                                            timeout,
                                            retry + 1
                                        );

                                    if (!settled) {
                                        settled = true;
                                        resolve(result);
                                    }

                                } catch (error) {

                                    if (!settled) {
                                        settled = true;
                                        reject(error);
                                    }
                                }

                            },
                            wait
                        );

                        return;
                    }

                    settled = true;

                    reject(
                        new Error(
                            "Request timeout"
                        )
                    );
                }
            );


            /* ==========================
             * NETWORK ERROR
             * ========================== */

            req.on(
                "error",
                error => {

                    if (settled) {
                        return;
                    }

                    if (retry < 3) {

                        const wait =
                            (retry + 1) * 2000;

                        console.log(
                            `[SOUNDCLOUD HTTP] Network error → retry ${retry + 1}: ${error.message}`
                        );

                        setTimeout(
                            async () => {

                                try {

                                    const result =
                                        await requestJSON(
                                            requestUrl,
                                            options,
                                            body,
                                            timeout,
                                            retry + 1
                                        );

                                    if (!settled) {
                                        settled = true;
                                        resolve(result);
                                    }

                                } catch (err) {

                                    if (!settled) {
                                        settled = true;
                                        reject(err);
                                    }
                                }

                            },
                            wait
                        );

                        return;
                    }

                    settled = true;

                    reject(error);
                }
            );


            if (body) {
                req.write(body);
            }

            req.end();
        }
    );
}


/* =========================================================
 * SET REACTION
 *
 * FCA CỦA BẠN:
 *
 * setMessageReaction(
 *     reaction,
 *     messageID,
 *     threadID,
 *     callback
 * )
 *
 * Đây là phần sửa lỗi chính.
 * ========================================================= */

function setReaction(
    api,
    reaction,
    messageID,
    threadID
) {

    return new Promise(resolve => {

        try {

            if (
                !api ||
                typeof api.setMessageReaction !== "function"
            ) {
                return resolve(false);
            }

            api.setMessageReaction(
                reaction,
                messageID,
                threadID,
                error => {

                    if (error) {
                        console.log(
                            "[SOUNDCLOUD] Reaction error:",
                            error.message ||
                            error
                        );

                        return resolve(false);
                    }

                    resolve(true);
                }
            );

        } catch (error) {

            console.log(
                "[SOUNDCLOUD] Reaction exception:",
                error.message
            );

            resolve(false);
        }
    });
}


/* =========================================================
 * SEARCH SOUNDCLOUD
 * ========================================================= */

async function searchSoundCloud(keyword) {

    const endpoint =
        `https://api.apify.com/v2/actors/` +
        `${APIFY_ACTOR_ID}` +
        `/run-sync-get-dataset-items`;


    const input = {

        mode:
            "searchTracks",

        searchQueries: [
            keyword
        ],

        maxResults:
            MAX_RESULTS,

        includeUserDetails:
            true
    };


    console.log(
        "======================================"
    );

    console.log(
        "[SOUNDCLOUD] Bắt đầu tìm:",
        keyword
    );

    console.log(
        "[SOUNDCLOUD] Actor:",
        APIFY_ACTOR_ID
    );

    console.log(
        "[SOUNDCLOUD] Đang gọi Apify..."
    );


    const result =
        await requestJSON(
            endpoint,
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json",

                    "Accept":
                        "application/json",

                    "Authorization":
                        `Bearer ${APIFY_API_TOKEN}`
                }
            },

            JSON.stringify(input),

            SEARCH_TIMEOUT
        );


    console.log(
        "[SOUNDCLOUD] Apify response:"
    );

    console.log(
        JSON.stringify(result).slice(
            0,
            5000
        )
    );


    if (!Array.isArray(result)) {

        throw new Error(
            "Apify không trả về danh sách kết quả."
        );
    }


    console.log(
        "[SOUNDCLOUD] Raw results:",
        result.length
    );


    const results =
        result
            .filter(item => {

                if (!item) {
                    return false;
                }

                return (
                    item.type === "track" ||
                    item.url ||
                    item.permalink_url ||
                    item.permalink
                );
            })

            .map(item => {

                const user =
                    item.user ||
                    item.creator ||
                    item.author ||
                    {};


                const artist =
                    item.artistUsername ||
                    item.artist ||
                    user.username ||
                    user.name ||
                    "Không rõ nghệ sĩ";


                const duration =
                    item.durationMs ||
                    item.duration ||
                    item.duration_ms ||
                    0;


                const trackURL =
                    item.url ||
                    item.permalink_url ||
                    item.permalink ||
                    "";


                return {

                    id:
                        item.id || "",

                    title:
                        cleanTitle(
                            item.title ||
                            item.name ||
                            "Không rõ tên"
                        ),

                    artist:
                        cleanTitle(
                            artist
                        ),

                    url:
                        trackURL,

                    artwork:
                        item.artworkUrl ||
                        item.artwork_url ||
                        item.artwork ||
                        item.artworkURL ||
                        "",

                    duration:
                        formatDuration(
                            duration
                        ),

                    durationMs:
                        Number(duration),

                    genre:
                        cleanTitle(
                            item.genre || ""
                        ),

                    plays:
                        Number(
                            item.playbackCount ||
                            item.playback_count ||
                            item.plays ||
                            0
                        )
                };
            })

            .filter(item => {

                return (
                    item.url &&
                    /^https?:\/\/(www\.)?soundcloud\.com\//i
                        .test(item.url)
                );
            })

            .slice(
                0,
                MAX_RESULTS
            );


    console.log(
        "[SOUNDCLOUD] Kết quả hợp lệ:",
        results.length
    );


    results.forEach(
        (song, index) => {

            console.log(
                `[SOUNDCLOUD] #${index + 1}`,
                song.title,
                "|",
                song.artist,
                "|",
                song.url
            );
        }
    );


    console.log(
        "======================================"
    );


    return results;
}


/* =========================================================
 * PREVIEW
 * ========================================================= */

function createPreview(
    keyword,
    results
) {

    let text =
        "🎵 SOUNDCLOUD\n" +
        "━━━━━━━━━━━━━━\n" +
        `🔎 ${keyword}\n\n`;


    results.forEach(
        (song, index) => {

            text +=
                `${index + 1}. ${song.title}\n` +
                `   👤 ${song.artist}\n` +
                `   ⏱️ ${song.duration}\n\n`;
        }
    );


    text +=
        "━━━━━━━━━━━━━━\n" +
        "↩️ Reply số để chọn bài";


    return text;
}


/* =========================================================
 * RAPIDAPI DOWNLOAD
 * ========================================================= */

async function rapidDownload(
    soundcloudURL
) {

    const endpoint =
        `https://${RAPIDAPI_HOST}` +
        RAPIDAPI_TRACK_PATH;


    const url =
        new URL(endpoint);


    url.searchParams.set(
        "url",
        soundcloudURL
    );


    console.log(
        "======================================"
    );

    console.log(
        "[SOUNDCLOUD] RAPIDAPI"
    );

    console.log(
        "[SOUNDCLOUD] Track:",
        soundcloudURL
    );

    console.log(
        "[SOUNDCLOUD] Endpoint:",
        url.toString()
    );


    const result =
        await requestJSON(
            url.toString(),
            {
                method: "GET",

                headers: {
                    "Content-Type":
                        "application/json",

                    "Accept":
                        "application/json",

                    "X-RapidAPI-Key":
                        RAPIDAPI_KEY,

                    "X-RapidAPI-Host":
                        RAPIDAPI_HOST
                }
            },

            null,

            DOWNLOAD_TIMEOUT
        );


    console.log(
        "[SOUNDCLOUD] RapidAPI response:"
    );

    console.log(
        JSON.stringify(result).slice(
            0,
            5000
        )
    );


    const downloadURL =
        extractDownloadURL(result);


    if (downloadURL) {

        console.log(
            "[SOUNDCLOUD] download_url FOUND"
        );

    } else {

        console.log(
            "[SOUNDCLOUD] download_url NOT FOUND"
        );
    }


    console.log(
        "======================================"
    );


    return downloadURL;
}


/* =========================================================
 * EXTRACT DOWNLOAD URL
 * ========================================================= */

function extractDownloadURL(
    data,
    depth = 0
) {

    if (
        !data ||
        depth > 8
    ) {
        return null;
    }


    if (
        typeof data === "string"
    ) {

        if (
            /^https?:\/\//i.test(data)
        ) {
            return data;
        }


        try {

            return extractDownloadURL(
                JSON.parse(data),
                depth + 1
            );

        } catch (_) {

            return null;
        }
    }


    if (
        typeof data !== "object"
    ) {
        return null;
    }


    const keys = [

        "download_url",
        "downloadUrl",
        "download",
        "downloadLink",
        "download_link",

        "audio_url",
        "audioUrl",
        "audio",

        "stream_url",
        "streamUrl",
        "stream",

        "direct_url",
        "directUrl",
        "direct",

        "media_url",
        "mediaUrl",

        "link",
        "src",
        "url"
    ];


    for (
        const key of keys
    ) {

        const value =
            data[key];


        if (
            typeof value === "string" &&
            /^https?:\/\//i.test(value)
        ) {

            return value;
        }
    }


    for (
        const key of Object.keys(data)
    ) {

        const value =
            data[key];


        if (
            value &&
            typeof value === "object"
        ) {

            const found =
                extractDownloadURL(
                    value,
                    depth + 1
                );


            if (found) {
                return found;
            }
        }
    }


    return null;
}


/* =========================================================
 * DOWNLOAD STREAM → DISK
 * ========================================================= */

function downloadToFile(
    audioURL,
    outputPath,
    retry = 0
) {

    return new Promise(
        (
            resolve,
            reject
        ) => {

            let parsed;


            try {

                parsed =
                    new URL(audioURL);

            } catch (_) {

                return reject(
                    new Error(
                        "download_url không hợp lệ."
                    )
                );
            }


            const transport =
                parsed.protocol === "https:"
                    ? https
                    : http;


            let file;


            try {

                file =
                    fs.createWriteStream(
                        outputPath
                    );

            } catch (error) {

                return reject(error);
            }


            let finished = false;

            let settled = false;


            function cleanup() {

                try {
                    file.destroy();
                } catch (_) {}


                try {

                    if (
                        fs.existsSync(
                            outputPath
                        )
                    ) {

                        fs.unlinkSync(
                            outputPath
                        );
                    }

                } catch (_) {}
            }


            function finishError(error) {

                if (settled) {
                    return;
                }

                settled = true;

                cleanup();

                reject(error);
            }


            function retryDownload() {

                if (retry >= 2) {
                    return false;
                }


                const wait =
                    (retry + 1) * 2000;


                console.log(
                    `[SOUNDCLOUD] Download retry ${retry + 1} sau ${wait}ms`
                );


                setTimeout(
                    () => {

                        downloadToFile(
                            audioURL,
                            outputPath,
                            retry + 1
                        )
                            .then(resolve)
                            .catch(reject);

                    },
                    wait
                );


                return true;
            }


            console.log(
                "[SOUNDCLOUD] Download stream:",
                audioURL
            );


            const req =
                transport.get(
                    parsed,
                    {
                        timeout:
                            DOWNLOAD_TIMEOUT,

                        headers: {
                            "User-Agent":
                                "Mozilla/5.0"
                        }
                    },

                    res => {

                        const status =
                            res.statusCode || 0;


                        /* ==========================
                         * REDIRECT
                         * ========================== */

                        if (
                            status >= 300 &&
                            status < 400 &&
                            res.headers.location
                        ) {

                            res.resume();

                            cleanup();


                            let redirectURL;


                            try {

                                redirectURL =
                                    new URL(
                                        res.headers.location,
                                        audioURL
                                    ).toString();

                            } catch (_) {

                                return finishError(
                                    new Error(
                                        "Redirect URL không hợp lệ."
                                    )
                                );
                            }


                            return downloadToFile(
                                redirectURL,
                                outputPath,
                                retry
                            )
                                .then(resolve)
                                .catch(reject);
                        }


                        /* ==========================
                         * HTTP ERROR
                         * ========================== */

                        if (
                            status < 200 ||
                            status >= 300
                        ) {

                            res.resume();

                            cleanup();


                            if (
                                retryDownload()
                            ) {
                                return;
                            }


                            return finishError(
                                new Error(
                                    `Audio HTTP ${status}`
                                )
                            );
                        }


                        /* ==========================
                         * STREAM
                         * ========================== */

                        res.pipe(file);


                        res.on(
                            "error",
                            error => {

                                if (finished) {
                                    return;
                                }

                                finished = true;

                                finishError(error);
                            }
                        );


                        file.on(
                            "error",
                            error => {

                                if (finished) {
                                    return;
                                }

                                finished = true;

                                finishError(error);
                            }
                        );


                        file.on(
                            "finish",
                            () => {

                                if (finished) {
                                    return;
                                }

                                finished = true;


                                file.close(
                                    () => {

                                        if (settled) {
                                            return;
                                        }


                                        let size = 0;


                                        try {

                                            size =
                                                fs.statSync(
                                                    outputPath
                                                ).size;

                                        } catch (_) {}


                                        if (
                                            size <= 0
                                        ) {

                                            cleanup();


                                            if (
                                                retryDownload()
                                            ) {
                                                return;
                                            }


                                            return finishError(
                                                new Error(
                                                    "File audio rỗng."
                                                )
                                            );
                                        }


                                        settled = true;


                                        console.log(
                                            "[SOUNDCLOUD] Download OK:",
                                            formatFileSize(size)
                                        );


                                        resolve(
                                            outputPath
                                        );
                                    }
                                );
                            }
                        );
                    }
                );


            /* ==========================
             * REQUEST TIMEOUT
             * ========================== */

            req.on(
                "timeout",
                () => {

                    if (settled) {
                        return;
                    }

                    req.destroy();

                    cleanup();


                    if (
                        retryDownload()
                    ) {
                        return;
                    }


                    finishError(
                        new Error(
                            "Tải audio timeout."
                        )
                    );
                }
            );


            /* ==========================
             * REQUEST ERROR
             * ========================== */

            req.on(
                "error",
                error => {

                    if (settled) {
                        return;
                    }

                    cleanup();


                    if (
                        retryDownload()
                    ) {
                        return;
                    }


                    finishError(error);
                }
            );
        }
    );
}


/* =========================================================
 * FILE PATH
 * ========================================================= */

function createFilePath(song) {

    const safe =
        (
            `${song.artist} - ${song.title}`
        )
            .replace(
                /[<>:"/\\|?*\x00-\x1F]/g,
                "_"
            )
            .replace(
                /\s+/g,
                " "
            )
            .trim()
            .slice(
                0,
                100
            );


    return path.join(
        CACHE_DIR,
        `${Date.now()}_${safe}.mp3`
    );
}


/* =========================================================
 * REMOVE FILE
 * ========================================================= */

function removeFile(filePath) {

    if (!filePath) {
        return;
    }


    try {

        if (
            fs.existsSync(filePath)
        ) {

            fs.unlinkSync(filePath);

            console.log(
                "[SOUNDCLOUD] Đã xóa:",
                filePath
            );
        }

    } catch (error) {

        console.log(
            "[SOUNDCLOUD] Lỗi xóa file:",
            error.message
        );
    }
}


/* =========================================================
 * CONFIG CHECK
 * ========================================================= */

function checkConfig() {

    if (!APIFY_API_TOKEN) {

        return {
            ok: false,
            message:
                "Thiếu APIFY_API_TOKEN."
        };
    }


    if (
        !APIFY_API_TOKEN.startsWith(
            "apify_api_"
        )
    ) {

        return {
            ok: false,
            message:
                "APIFY_API_TOKEN không đúng định dạng."
        };
    }


    if (!RAPIDAPI_KEY) {

        return {
            ok: false,
            message:
                "Thiếu RAPIDAPI_KEY."
        };
    }


    return {
        ok: true
    };
}


/* =========================================================
 * SEND MESSAGE PROMISE
 * ========================================================= */

function sendMessage(
    api,
    message,
    threadID,
    replyToMessageID = null
) {

    return new Promise(
        (
            resolve,
            reject
        ) => {

            let finished = false;


            function done(
                error,
                info
            ) {

                if (finished) {
                    return;
                }

                finished = true;


                if (error) {
                    reject(error);
                    return;
                }


                resolve(info);
            }


            try {

                if (
                    replyToMessageID
                ) {

                    api.sendMessage(
                        message,
                        threadID,
                        done,
                        replyToMessageID
                    );

                } else {

                    api.sendMessage(
                        message,
                        threadID,
                        done
                    );
                }

            } catch (error) {

                done(error);
            }
        }
    );
}


/* =========================================================
 * ADD HANDLE REPLY
 * ========================================================= */

function addHandleReply(
    info,
    event,
    results
) {

    if (
        !info ||
        !info.messageID
    ) {

        console.log(
            "[SOUNDCLOUD] Không có messageID preview."
        );

        return false;
    }


    if (
        !global.client
    ) {

        console.log(
            "[SOUNDCLOUD] global.client không tồn tại."
        );

        return false;
    }


    if (
        !Array.isArray(
            global.client.handleReply
        )
    ) {

        console.log(
            "[SOUNDCLOUD] global.client.handleReply không phải Array."
        );

        return false;
    }


    global.client.handleReply =
        global.client.handleReply.filter(
            item => {

                return !(
                    item &&
                    item.name ===
                        module.exports.config.name &&
                    item.messageID ===
                        info.messageID
                );
            }
        );


    global.client.handleReply.push({

        name:
            module.exports.config.name,

        messageID:
            info.messageID,

        author:
            event.senderID,

        threadID:
            event.threadID,

        results:
            results,

        createdAt:
            Date.now()
    });


    console.log(
        "[SOUNDCLOUD] Đã đăng ký handleReply:",
        info.messageID
    );


    return true;
}


/* =========================================================
 * REMOVE HANDLE REPLY
 * ========================================================= */

function removeHandleReply(
    messageID
) {

    if (
        !global.client ||
        !Array.isArray(
            global.client.handleReply
        )
    ) {
        return;
    }


    global.client.handleReply =
        global.client.handleReply.filter(
            item => {

                return !(
                    item &&
                    item.name ===
                        module.exports.config.name &&
                    item.messageID ===
                        messageID
                );
            }
        );
}


/* =========================================================
 * COMMAND RUN
 * ========================================================= */

module.exports.run =
async function ({
    api,
    event,
    args
}) {

    const threadID =
        event.threadID;

    const messageID =
        event.messageID;

    const keyword =
        Array.isArray(args)
            ? args.join(" ").trim()
            : "";


    console.log(
        "======================================"
    );

    console.log(
        "[SOUNDCLOUD] COMMAND"
    );

    console.log(
        "[SOUNDCLOUD] Keyword:",
        keyword
    );


    /* ==========================
     * NO KEYWORD
     * ========================== */

    if (!keyword) {

        return sendMessage(
            api,
            "🎵 Dùng:\n" +
            ".scl <tên bài>\n\n" +
            "Ví dụ:\n" +
            ".scl faded",
            threadID,
            messageID
        );
    }


    /* ==========================
     * CONFIG
     * ========================== */

    const config =
        checkConfig();


    if (!config.ok) {

        return sendMessage(
            api,
            "❌ " +
            config.message,
            threadID,
            messageID
        );
    }


    /* ==========================
     * SEARCH REACTION
     *
     * FIX:
     * reaction, messageID, threadID
     * ========================== */

    await setReaction(
        api,
        "🔎",
        messageID,
        threadID
    );


    try {

        /* ==========================
         * SEARCH
         * ========================== */

        const results =
            await searchSoundCloud(
                keyword
            );


        /* ==========================
         * NO RESULT
         * ========================== */

        if (!results.length) {

            await setReaction(
                api,
                "❌",
                messageID,
                threadID
            );


            return sendMessage(
                api,
                "❌ Không tìm thấy bài hát:\n" +
                keyword,
                threadID,
                messageID
            );
        }


        /* ==========================
         * PREVIEW REACTION
         * ========================== */

        await setReaction(
            api,
            "🎵",
            messageID,
            threadID
        );


        /* ==========================
         * PREVIEW
         * ========================== */

        const preview =
            createPreview(
                keyword,
                results
            );


        let info;


        try {

            info =
                await sendMessage(
                    api,
                    preview,
                    threadID,
                    messageID
                );

        } catch (error) {

            console.log(
                "[SOUNDCLOUD] Preview send error:",
                error
            );

            return;
        }


        /* ==========================
         * REGISTER HANDLE REPLY
         * ========================== */

        const registered =
            addHandleReply(
                info,
                event,
                results
            );


        if (!registered) {

            await sendMessage(
                api,
                "⚠️ Không thể nhận reply chọn bài.\n" +
                "Vui lòng thử lại.",
                threadID
            );
        }

    } catch (error) {

        console.log(
            "[SOUNDCLOUD SEARCH ERROR]"
        );

        console.log(error);


        await setReaction(
            api,
            "❌",
            messageID,
            threadID
        );


        return sendMessage(
            api,
            "❌ Không thể tìm nhạc SoundCloud.\n\n" +
            "📛 " +
            error.message,
            threadID,
            messageID
        );
    }


    console.log(
        "======================================"
    );
};


/* =========================================================
 * HANDLE REPLY
 * ========================================================= */

module.exports.handleReply =
async function ({
    api,
    event,
    handleReply
}) {

    const threadID =
        event.threadID;

    const messageID =
        event.messageID;

    const senderID =
        event.senderID;

    const body =
        safeText(event.body);


    console.log(
        "======================================"
    );

    console.log(
        "[SOUNDCLOUD] HANDLE REPLY"
    );

    console.log(
        "[SOUNDCLOUD] Body:",
        body
    );

    console.log(
        "[SOUNDCLOUD] Sender:",
        senderID
    );


    /* ==========================
     * ONLY NUMBER
     * ========================== */

    const choice =
        parseInt(
            body,
            10
        );


    if (isNaN(choice)) {

        return sendMessage(
            api,
            "❌ Vui lòng reply bằng số.\n" +
            "Ví dụ: 1",
            threadID,
            messageID
        );
    }


    /* ==========================
     * AUTHOR
     * ========================== */

    if (
        handleReply.author &&
        String(senderID) !==
            String(handleReply.author)
    ) {

        console.log(
            "[SOUNDCLOUD] Reply của người khác."
        );

        return;
    }


    /* ==========================
     * RESULTS
     * ========================== */

    const results =
        Array.isArray(
            handleReply.results
        )
            ? handleReply.results
            : [];


    console.log(
        "[SOUNDCLOUD] Results:",
        results.length
    );


    /* ==========================
     * EXPIRED
     * ========================== */

    if (!results.length) {

        removeHandleReply(
            handleReply.messageID
        );


        return sendMessage(
            api,
            "⌛ Danh sách bài hát đã hết hạn.\n" +
            "Hãy dùng lại:\n" +
            ".scl <tên bài>",
            threadID,
            messageID
        );
    }


    /* ==========================
     * INVALID CHOICE
     * ========================== */

    if (
        choice < 1 ||
        choice > results.length
    ) {

        return sendMessage(
            api,
            `❌ Chọn số từ 1 đến ${results.length}.`,
            threadID,
            messageID
        );
    }


    /* ==========================
     * SONG
     * ========================== */

    const song =
        results[
            choice - 1
        ];


    console.log(
        "[SOUNDCLOUD] ĐÃ CHỌN:"
    );

    console.log(
        "Title:",
        song.title
    );

    console.log(
        "Artist:",
        song.artist
    );

    console.log(
        "URL:",
        song.url
    );


    /* ==========================
     * REMOVE HANDLE
     * ========================== */

    removeHandleReply(
        handleReply.messageID
    );


    let loadingMessageID =
        null;

    let filePath =
        null;


    try {

        /* ==========================
         * UNSEND PREVIEW
         * ========================== */

        try {

            if (
                handleReply.messageID &&
                api.unsendMessage
            ) {

                api.unsendMessage(
                    handleReply.messageID,
                    () => {}
                );
            }

        } catch (error) {

            console.log(
                "[SOUNDCLOUD] Không thu hồi được preview:",
                error.message
            );
        }


        /* ==========================
         * LOADING
         * ========================== */

        try {

            const loading =
                await sendMessage(
                    api,

                    "⏳ Đang tải bài hát...\n" +
                    `🎵 ${song.title}\n` +
                    `👤 ${song.artist}`,

                    threadID
                );


            if (
                loading &&
                loading.messageID
            ) {

                loadingMessageID =
                    loading.messageID;
            }

        } catch (error) {

            console.log(
                "[SOUNDCLOUD] Loading error:",
                error.message
            );
        }


        /* ==========================
         * CHECK URL
         * ========================== */

        if (!song.url) {

            throw new Error(
                "Bài hát không có SoundCloud URL."
            );
        }


        /* ==========================
         * RAPIDAPI
         * ========================== */

        console.log(
            "[SOUNDCLOUD] Đang gọi RapidAPI..."
        );


        const audioURL =
            await rapidDownload(
                song.url
            );


        /* ==========================
         * CHECK DOWNLOAD URL
         * ========================== */

        if (!audioURL) {

            throw new Error(
                "RapidAPI không trả về download_url."
            );
        }


        console.log(
            "[SOUNDCLOUD] Có download URL."
        );


        /* ==========================
         * FILE
         * ========================== */

        filePath =
            createFilePath(
                song
            );


        console.log(
            "[SOUNDCLOUD] File tạm:",
            filePath
        );


        /* ==========================
         * DOWNLOAD
         * ========================== */

        await downloadToFile(
            audioURL,
            filePath
        );


        /* ==========================
         * CHECK FILE
         * ========================== */

        if (
            !fs.existsSync(
                filePath
            )
        ) {

            throw new Error(
                "File audio không tồn tại sau khi tải."
            );
        }


        const stat =
            fs.statSync(
                filePath
            );


        if (
            stat.size <= 0
        ) {

            throw new Error(
                "File audio rỗng."
            );
        }


        console.log(
            "[SOUNDCLOUD] Audio:",
            formatFileSize(
                stat.size
            )
        );


        /* ==========================
         * UNSEND LOADING
         * ========================== */

        if (
            loadingMessageID &&
            api.unsendMessage
        ) {

            try {

                api.unsendMessage(
                    loadingMessageID,
                    () => {}
                );

            } catch (_) {}
        }


        /* ==========================
         * INFO
         * ========================== */

        const infoText =
            "🎵 " +
            song.title +
            "\n" +
            "👤 " +
            song.artist +
            "\n" +
            "⏱️ " +
            song.duration +
            "\n" +
            "📦 " +
            formatFileSize(
                stat.size
            ) +
            "\n" +
            "🎤 Voice";


        await sendMessage(
            api,
            infoText,
            threadID
        );


        /* ==========================
         * WAIT 1 SECOND
         * ========================== */

        await sleep(1000);


        /* ==========================
         * SEND AUDIO
         *
         * Stream từ disk.
         * Không load toàn bộ file RAM.
         * ========================== */

        console.log(
            "[SOUNDCLOUD] Đang gửi voice..."
        );


        await new Promise(
            (
                resolve,
                reject
            ) => {

                let finished = false;


                const stream =
                    fs.createReadStream(
                        filePath
                    );


                stream.on(
                    "error",
                    error => {

                        if (finished) {
                            return;
                        }

                        finished = true;

                        console.log(
                            "[SOUNDCLOUD] Stream error:",
                            error.message
                        );

                        reject(error);
                    }
                );


                try {

                    api.sendMessage(
                        {
                            attachment:
                                stream
                        },

                        threadID,

                        error => {

                            if (finished) {
                                return;
                            }

                            finished = true;


                            if (error) {

                                console.log(
                                    "[SOUNDCLOUD] Send voice error:",
                                    error
                                );

                                reject(error);

                            } else {

                                console.log(
                                    "[SOUNDCLOUD] Voice đã gửi."
                                );

                                resolve();
                            }
                        }
                    );

                } catch (error) {

                    if (!finished) {

                        finished = true;

                        reject(error);
                    }
                }
            }
        );


        /* ==========================
         * REMOVE FILE
         * ========================== */

        removeFile(
            filePath
        );


        filePath = null;


        console.log(
            "[SOUNDCLOUD] HOÀN TẤT:",
            song.title
        );

    } catch (error) {

        console.log(
            "======================================"
        );

        console.log(
            "[SOUNDCLOUD ERROR]"
        );

        console.log(error);


        /* ==========================
         * REMOVE LOADING
         * ========================== */

        if (
            loadingMessageID &&
            api.unsendMessage
        ) {

            try {

                api.unsendMessage(
                    loadingMessageID,
                    () => {}
                );

            } catch (_) {}
        }


        /* ==========================
         * REMOVE FILE
         * ========================== */

        if (filePath) {

            removeFile(
                filePath
            );

            filePath = null;
        }


        /* ==========================
         * ERROR MESSAGE
         * ========================== */

        return sendMessage(
            api,

            "❌ Không thể tải/gửi bài hát.\n\n" +
            `🎵 ${song.title}\n` +
            `👤 ${song.artist}\n` +
            `📛 ${error.message}`,

            threadID,
            messageID
        );
    }


    console.log(
        "======================================"
    );
};


/* =========================================================
 * AUTO CLEAN CACHE
 * ========================================================= */

function cleanOldFiles() {

    try {

        if (
            !fs.existsSync(
                CACHE_DIR
            )
        ) {
            return;
        }


        const files =
            fs.readdirSync(
                CACHE_DIR
            );


        const now =
            Date.now();


        for (
            const file of files
        ) {

            const fullPath =
                path.join(
                    CACHE_DIR,
                    file
                );


            try {

                const stat =
                    fs.statSync(
                        fullPath
                    );


                /*
                 * Xóa file > 10 phút.
                 */

                if (
                    now -
                    stat.mtimeMs >
                    10 * 60 * 1000
                ) {

                    fs.unlinkSync(
                        fullPath
                    );


                    console.log(
                        "[SOUNDCLOUD CLEAN] Xóa:",
                        file
                    );
                }

            } catch (_) {}
        }

    } catch (error) {

        console.log(
            "[SOUNDCLOUD CLEAN ERROR]:",
            error.message
        );
    }
}


setInterval(
    cleanOldFiles,
    5 * 60 * 1000
);


/* =========================================================
 * CLEAN HANDLE REPLY
 * ========================================================= */

setInterval(
    () => {

        if (
            !global.client ||
            !Array.isArray(
                global.client.handleReply
            )
        ) {
            return;
        }


        const now =
            Date.now();


        global.client.handleReply =
            global.client.handleReply.filter(
                item => {

                    if (!item) {
                        return false;
                    }


                    if (
                        item.name !==
                        module.exports.config.name
                    ) {

                        return true;
                    }


                    if (
                        !item.createdAt
                    ) {

                        return true;
                    }


                    return (
                        now -
                        item.createdAt <
                        REPLY_EXPIRE
                    );
                }
            );

    },
    60 * 1000
);


/* =========================================================
 * HANDLE EVENT
 * ========================================================= */

module.exports.handleEvent =
function () {
    /*
     * Không cần xử lý event.
     */
};