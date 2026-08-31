"use strict";

const fs = require("fs");
const path = require("path");
const http = require("http");
const https = require("https");
const { URL } = require("url");

/* =========================================================
 * CONFIG
 * ========================================================= */

module.exports.config = {
    name: "sing",
    version: "13.0.0",
    hasPermssion: 0,
    credits: "ChatGPT",
    description: "Tìm nhạc YouTube, chọn bài, retry API, API dự phòng và gửi voice",
    commandCategory: "music",
    usages: ".sing <tên bài hát>",
    cooldowns: 5
};

/* =========================================================
 * API CONFIG
 * =========================================================
 *
 * QUAN TRỌNG:
 *
 * Không để YouTube API key trực tiếp trong code.
 *
 * Replit:
 * Secrets → Add new secret
 *
 * Key:
 * YOUTUBE_API_KEY
 *
 * Value:
 * API KEY CỦA BẠN
 *
 * Có thể cấu hình Cobalt riêng:
 *
 * COBALT_API_URL
 *
 * Nếu không có sẽ dùng:
 * https://api.cobalt.tools/
 *
 * ========================================================= */

const YOUTUBE_API_KEY =
    process.env.YOUTUBE_API_KEY || "AIzaSyAhkrXn-tLAZcBpqq5ACWDQJfU8mZikMG8";

const ALLDL_API =
    process.env.ALLDL_API ||
    "https://ahm7xmakki.com/api/alldl";

const COBALT_API =
    process.env.COBALT_API_URL ||
    "https://api.cobalt.tools/";

/* =========================================================
 * RETRY CONFIG
 * ========================================================= */

const MAX_API_RETRY = 3;

const RETRY_STATUS = [
    408,
    425,
    429,
    500,
    502,
    503,
    504
];

const RETRY_DELAY = 1500;

/* =========================================================
 * CACHE CONFIG
 * ========================================================= */

const CACHE_DIR =
    path.join(
        __dirname,
        "cache_sing"
    );

const CACHE_EXPIRE =
    30 * 60 * 1000; // 30 phút

if (
    !fs.existsSync(
        CACHE_DIR
    )
) {

    fs.mkdirSync(
        CACHE_DIR,
        {
            recursive: true
        }
    );
}

/* =========================================================
 * SLEEP
 * ========================================================= */

function sleep(
    ms
) {

    return new Promise(
        resolve =>
            setTimeout(
                resolve,
                ms
            )
    );
}

/* =========================================================
 * ERROR HELPER
 * ========================================================= */

function createHttpError(
    status,
    body
) {

    const error =
        new Error(
            `HTTP ${status}`
        );

    error.status =
        status;

    error.body =
        String(
            body || ""
        ).slice(
            0,
            1000
        );

    return error;
}

/* =========================================================
 * HTTP GET JSON
 * ========================================================= */

function getJSONOnce(
    url,
    timeout = 30000
) {

    return new Promise(
        (
            resolve,
            reject
        ) => {

            let parsed;

            try {

                parsed =
                    new URL(
                        url
                    );

            } catch (e) {

                return reject(
                    new Error(
                        "URL không hợp lệ"
                    )
                );
            }

            const protocol =
                parsed.protocol ===
                "https:"
                    ? https
                    : http;

            let finished =
                false;

            const req =
                protocol.get(
                    parsed,
                    {
                        headers: {

                            "User-Agent":
                                "Mozilla/5.0 " +
                                "(Windows NT 10.0; Win64; x64) " +
                                "AppleWebKit/537.36 " +
                                "Chrome/131 Safari/537.36",

                            "Accept":
                                "application/json,*/*"
                        }
                    },
                    res => {

                        const status =
                            res.statusCode ||
                            0;

                        /*
                         * REDIRECT
                         */

                        if (
                            status >= 300 &&
                            status < 400 &&
                            res.headers.location
                        ) {

                            res.resume();

                            return resolve({
                                redirect:
                                    new URL(
                                        res.headers.location,
                                        url
                                    ).toString()
                            });
                        }

                        let body = "";

                        res.setEncoding(
                            "utf8"
                        );

                        res.on(
                            "data",
                            chunk => {

                                body +=
                                    chunk;

                                /*
                                 * Không cho body
                                 * quá lớn
                                 */

                                if (
                                    body.length >
                                    5 * 1024 * 1024
                                ) {

                                    body =
                                        body.slice(
                                            0,
                                            5 * 1024 * 1024
                                        );
                                }
                            }
                        );

                        res.on(
                            "end",
                            () => {

                                if (
                                    finished
                                ) {

                                    return;
                                }

                                finished =
                                    true;

                                if (
                                    status < 200 ||
                                    status >= 300
                                ) {

                                    const error =
                                        createHttpError(
                                            status,
                                            body
                                        );

                                    error.retryAfter =
                                        res.headers[
                                            "retry-after"
                                        ];

                                    return reject(
                                        error
                                    );
                                }

                                try {

                                    const json =
                                        JSON.parse(
                                            body
                                        );

                                    resolve(
                                        json
                                    );

                                } catch (e) {

                                    const error =
                                        new Error(
                                            "API trả JSON không hợp lệ"
                                        );

                                    error.body =
                                        body.slice(
                                            0,
                                            500
                                        );

                                    reject(
                                        error
                                    );
                                }
                            }
                        );
                    }
                );

            req.setTimeout(
                timeout,
                () => {

                    if (
                        finished
                    ) {

                        return;
                    }

                    req.destroy(
                        new Error(
                            "API timeout"
                        )
                    );
                }
            );

            req.on(
                "error",
                err => {

                    if (
                        finished
                    ) {

                        return;
                    }

                    finished =
                        true;

                    reject(
                        err
                    );
                }
            );
        }
    );
}

/* =========================================================
 * GET JSON WITH RETRY
 * ========================================================= */

async function getJSON(
    url,
    options = {}
) {

    const maxRetry =
        Number.isInteger(
            options.maxRetry
        )
            ? options.maxRetry
            : MAX_API_RETRY;

    const timeout =
        options.timeout ||
        30000;

    let lastError;

    for (
        let attempt = 1;
        attempt <= maxRetry;
        attempt++
    ) {

        try {

            const result =
                await getJSONOnce(
                    url,
                    timeout
                );

            /*
             * Redirect
             */

            if (
                result &&
                result.redirect
            ) {

                return await getJSON(
                    result.redirect,
                    options
                );
            }

            return result;

        } catch (error) {

            lastError =
                error;

            const status =
                Number(
                    error.status || 0
                );

            const canRetry =
                RETRY_STATUS.includes(
                    status
                );

            console.log(
                `[SING API] GET attempt ${attempt}/${maxRetry} failed:`,
                error.message
            );

            if (
                !canRetry ||
                attempt >= maxRetry
            ) {

                break;
            }

            let wait =
                RETRY_DELAY *
                attempt;

            /*
             * HTTP 429
             * đọc Retry-After
             */

            if (
                status === 429 &&
                error.retryAfter
            ) {

                const retryAfter =
                    Number(
                        error.retryAfter
                    );

                if (
                    Number.isFinite(
                        retryAfter
                    )
                ) {

                    wait =
                        Math.max(
                            retryAfter * 1000,
                            wait
                        );
                }
            }

            console.log(
                `[SING API] Retry sau ${wait}ms`
            );

            await sleep(
                wait
            );
        }
    }

    throw lastError;
}

/* =========================================================
 * HTTP POST JSON
 * ========================================================= */

function postJSONOnce(
    url,
    body,
    timeout = 60000
) {

    return new Promise(
        (
            resolve,
            reject
        ) => {

            let parsed;

            try {

                parsed =
                    new URL(
                        url
                    );

            } catch (e) {

                return reject(
                    new Error(
                        "URL API không hợp lệ"
                    )
                );
            }

            const protocol =
                parsed.protocol ===
                "https:"
                    ? https
                    : http;

            const payload =
                JSON.stringify(
                    body
                );

            const options = {

                hostname:
                    parsed.hostname,

                port:
                    parsed.port ||
                    (
                        parsed.protocol ===
                        "https:"
                            ? 443
                            : 80
                    ),

                path:
                    parsed.pathname +
                    (
                        parsed.search ||
                        ""
                    ),

                method:
                    "POST",

                headers: {

                    "User-Agent":
                        "Mozilla/5.0",

                    "Accept":
                        "application/json",

                    "Content-Type":
                        "application/json",

                    "Content-Length":
                        Buffer.byteLength(
                            payload
                        )
                }
            };

            let finished =
                false;

            const req =
                protocol.request(
                    options,
                    res => {

                        const status =
                            res.statusCode ||
                            0;

                        let response =
                            "";

                        res.setEncoding(
                            "utf8"
                        );

                        res.on(
                            "data",
                            chunk => {

                                response +=
                                    chunk;

                                if (
                                    response.length >
                                    10 * 1024 * 1024
                                ) {

                                    response =
                                        response.slice(
                                            0,
                                            10 * 1024 * 1024
                                        );
                                }
                            }
                        );

                        res.on(
                            "end",
                            () => {

                                if (
                                    finished
                                ) {

                                    return;
                                }

                                finished =
                                    true;

                                if (
                                    status < 200 ||
                                    status >= 300
                                ) {

                                    const error =
                                        createHttpError(
                                            status,
                                            response
                                        );

                                    error.retryAfter =
                                        res.headers[
                                            "retry-after"
                                        ];

                                    return reject(
                                        error
                                    );
                                }

                                try {

                                    resolve(
                                        JSON.parse(
                                            response
                                        )
                                    );

                                } catch (e) {

                                    const error =
                                        new Error(
                                            "API POST trả JSON không hợp lệ"
                                        );

                                    error.body =
                                        response.slice(
                                            0,
                                            500
                                        );

                                    reject(
                                        error
                                    );
                                }
                            }
                        );
                    }
                );

            req.setTimeout(
                timeout,
                () => {

                    req.destroy(
                        new Error(
                            "API POST timeout"
                        )
                    );
                }
            );

            req.on(
                "error",
                err => {

                    if (
                        finished
                    ) {

                        return;
                    }

                    finished =
                        true;

                    reject(
                        err
                    );
                }
            );

            req.write(
                payload
            );

            req.end();
        }
    );
}

/* =========================================================
 * POST JSON WITH RETRY
 * ========================================================= */

async function postJSON(
    url,
    body,
    options = {}
) {

    const maxRetry =
        Number.isInteger(
            options.maxRetry
        )
            ? options.maxRetry
            : MAX_API_RETRY;

    const timeout =
        options.timeout ||
        60000;

    let lastError;

    for (
        let attempt = 1;
        attempt <= maxRetry;
        attempt++
    ) {

        try {

            return await postJSONOnce(
                url,
                body,
                timeout
            );

        } catch (error) {

            lastError =
                error;

            const status =
                Number(
                    error.status || 0
                );

            const canRetry =
                RETRY_STATUS.includes(
                    status
                );

            console.log(
                `[SING API] POST attempt ${attempt}/${maxRetry} failed:`,
                error.message
            );

            if (
                !canRetry ||
                attempt >= maxRetry
            ) {

                break;
            }

            let wait =
                RETRY_DELAY *
                attempt;

            if (
                status === 429 &&
                error.retryAfter
            ) {

                const retryAfter =
                    Number(
                        error.retryAfter
                    );

                if (
                    Number.isFinite(
                        retryAfter
                    )
                ) {

                    wait =
                        Math.max(
                            retryAfter * 1000,
                            wait
                        );
                }
            }

            console.log(
                `[SING API] Retry sau ${wait}ms`
            );

            await sleep(
                wait
            );
        }
    }

    throw lastError;
}

/* =========================================================
 * DOWNLOAD FILE
 * ========================================================= */

function downloadFileOnce(
    url,
    output,
    timeout = 180000,
    redirects = 0
) {

    return new Promise(
        (
            resolve,
            reject
        ) => {

            if (
                redirects > 10
            ) {

                return reject(
                    new Error(
                        "Quá nhiều redirect khi tải audio"
                    )
                );
            }

            let parsed;

            try {

                parsed =
                    new URL(
                        url
                    );

            } catch (e) {

                return reject(
                    new Error(
                        "Audio URL không hợp lệ"
                    )
                );
            }

            const protocol =
                parsed.protocol ===
                "https:"
                    ? https
                    : http;

            const req =
                protocol.get(
                    parsed,
                    {
                        headers: {

                            "User-Agent":
                                "Mozilla/5.0",

                            "Accept":
                                "audio/*,*/*"
                        }
                    },
                    res => {

                        const status =
                            res.statusCode ||
                            0;

                        /*
                         * REDIRECT
                         */

                        if (
                            status >= 300 &&
                            status < 400 &&
                            res.headers.location
                        ) {

                            res.resume();

                            const next =
                                new URL(
                                    res.headers.location,
                                    url
                                ).toString();

                            return resolve(
                                downloadFileOnce(
                                    next,
                                    output,
                                    timeout,
                                    redirects + 1
                                )
                            );
                        }

                        if (
                            status < 200 ||
                            status >= 300
                        ) {

                            res.resume();

                            const error =
                                new Error(
                                    `HTTP ${status}`
                                );

                            error.status =
                                status;

                            error.retryAfter =
                                res.headers[
                                    "retry-after"
                                ];

                            return reject(
                                error
                            );
                        }

                        const stream =
                            fs.createWriteStream(
                                output
                            );

                        let finished =
                            false;

                        res.pipe(
                            stream
                        );

                        stream.on(
                            "finish",
                            () => {

                                if (
                                    finished
                                ) {

                                    return;
                                }

                                finished =
                                    true;

                                stream.close();

                                resolve(
                                    output
                                );
                            }
                        );

                        stream.on(
                            "error",
                            err => {

                                if (
                                    finished
                                ) {

                                    return;
                                }

                                finished =
                                    true;

                                try {

                                    stream.destroy();

                                } catch (e) {}

                                deleteFile(
                                    output
                                );

                                reject(
                                    err
                                );
                            }
                        );

                        res.on(
                            "error",
                            err => {

                                if (
                                    finished
                                ) {

                                    return;
                                }

                                finished =
                                    true;

                                try {

                                    stream.destroy();

                                } catch (e) {}

                                deleteFile(
                                    output
                                );

                                reject(
                                    err
                                );
                            }
                        );
                    }
                );

            req.setTimeout(
                timeout,
                () => {

                    req.destroy(
                        new Error(
                            "Tải audio timeout"
                        )
                    );
                }
            );

            req.on(
                "error",
                err => {

                    deleteFile(
                        output
                    );

                    reject(
                        err
                    );
                }
            );
        }
    );
}

/* =========================================================
 * DOWNLOAD WITH RETRY
 * ========================================================= */

async function downloadFile(
    url,
    output
) {

    let lastError;

    for (
        let attempt = 1;
        attempt <= MAX_API_RETRY;
        attempt++
    ) {

        try {

            return await downloadFileOnce(
                url,
                output
            );

        } catch (error) {

            lastError =
                error;

            const status =
                Number(
                    error.status || 0
                );

            console.log(
                `[SING DOWNLOAD] attempt ${attempt}/${MAX_API_RETRY}:`,
                error.message
            );

            if (
                !RETRY_STATUS.includes(
                    status
                ) ||
                attempt >= MAX_API_RETRY
            ) {

                break;
            }

            let wait =
                RETRY_DELAY *
                attempt;

            if (
                status === 429 &&
                error.retryAfter
            ) {

                const retryAfter =
                    Number(
                        error.retryAfter
                    );

                if (
                    Number.isFinite(
                        retryAfter
                    )
                ) {

                    wait =
                        Math.max(
                            retryAfter * 1000,
                            wait
                        );
                }
            }

            await sleep(
                wait
            );
        }
    }

    throw lastError;
}

/* =========================================================
 * CLEAN TEXT
 * ========================================================= */

function cleanText(
    text
) {

    return String(
        text || ""
    )
        .replace(
            /<[^>]*>/g,
            ""
        )
        .replace(
            /&quot;/g,
            '"'
        )
        .replace(
            /&#39;/g,
            "'"
        )
        .replace(
            /&amp;/g,
            "&"
        )
        .replace(
            /&lt;/g,
            "<"
        )
        .replace(
            /&gt;/g,
            ">"
        )
        .replace(
            /\s+/g,
            " "
        )
        .trim();
}

/* =========================================================
 * FORMAT DURATION
 * ========================================================= */

function formatDuration(
    duration
) {

    if (
        !duration ||
        typeof duration !==
            "string"
    ) {

        return "00:00";
    }

    const match =
        duration.match(
            /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/
        );

    if (
        !match
    ) {

        return "00:00";
    }

    const hours =
        parseInt(
            match[1] || "0",
            10
        );

    const minutes =
        parseInt(
            match[2] || "0",
            10
        );

    const seconds =
        parseInt(
            match[3] || "0",
            10
        );

    if (
        hours > 0
    ) {

        return (
            String(hours)
                .padStart(2, "0") +
            ":" +
            String(minutes)
                .padStart(2, "0") +
            ":" +
            String(seconds)
                .padStart(2, "0")
        );
    }

    return (
        String(minutes)
            .padStart(2, "0") +
        ":" +
        String(seconds)
            .padStart(2, "0")
    );
}

/* =========================================================
 * YOUTUBE SEARCH
 * ========================================================= */

async function searchYouTube(
    query
) {

    if (
        !YOUTUBE_API_KEY
    ) {

        throw new Error(
            "Chưa cấu hình YOUTUBE_API_KEY trong Replit Secrets."
        );
    }

    const params =
        new URLSearchParams({

            part:
                "snippet",

            q:
                query,

            type:
                "video",

            maxResults:
                "10",

            regionCode:
                "VN",

            relevanceLanguage:
                "vi",

            order:
                "relevance",

            key:
                YOUTUBE_API_KEY
        });

    const apiURL =
        "https://www.googleapis.com/youtube/v3/search?" +
        params.toString();

    const data =
        await getJSON(
            apiURL,
            {
                maxRetry:
                    MAX_API_RETRY
            }
        );

    if (
        data &&
        data.error
    ) {

        throw new Error(
            data.error.message ||
            "YouTube API lỗi"
        );
    }

    if (
        !data.items ||
        !data.items.length
    ) {

        return [];
    }

    return data.items
        .filter(
            item =>
                item &&
                item.id &&
                item.id.videoId
        )
        .map(
            item => {

                const snippet =
                    item.snippet ||
                    {};

                return {

                    videoId:
                        item.id.videoId,

                    title:
                        cleanText(
                            snippet.title
                        ),

                    channel:
                        cleanText(
                            snippet.channelTitle
                        ),

                    duration:
                        "00:00"
                };
            }
        );
}

/* =========================================================
 * YOUTUBE DURATION
 * ========================================================= */

async function getYouTubeDurations(
    videoIds
) {

    if (
        !Array.isArray(
            videoIds
        ) ||
        !videoIds.length
    ) {

        return {};
    }

    const params =
        new URLSearchParams({

            part:
                "contentDetails",

            id:
                videoIds.join(","),

            key:
                YOUTUBE_API_KEY
        });

    const apiURL =
        "https://www.googleapis.com/youtube/v3/videos?" +
        params.toString();

    const data =
        await getJSON(
            apiURL,
            {
                maxRetry:
                    MAX_API_RETRY
            }
        );

    if (
        data &&
        data.error
    ) {

        throw new Error(
            data.error.message ||
            "Không lấy được thời lượng YouTube"
        );
    }

    const result =
        {};

    if (
        !Array.isArray(
            data.items
        )
    ) {

        return result;
    }

    for (
        const item of data.items
    ) {

        if (
            !item ||
            !item.id
        ) {

            continue;
        }

        const duration =
            item.contentDetails &&
            item.contentDetails.duration;

        result[
            item.id
        ] =
            formatDuration(
                duration
            );
    }

    return result;
}

/* =========================================================
 * SCORE
 * ========================================================= */

function scoreVideo(
    video,
    query
) {

    const title =
        String(
            video.title ||
            ""
        ).toLowerCase();

    const channel =
        String(
            video.channel ||
            ""
        ).toLowerCase();

    const words =
        String(
            query ||
            ""
        )
            .toLowerCase()
            .split(
                /\s+/
            )
            .filter(
                x =>
                    x.length >= 2
            );

    let score = 0;

    for (
        const word of words
    ) {

        if (
            title.includes(
                word
            )
        ) {

            score += 10;
        }

        if (
            channel.includes(
                word
            )
        ) {

            score += 3;
        }
    }

    const goodWords = [
        "official",
        "official music",
        "music video",
        "mv",
        "lyrics",
        "lyric",
        "audio",
        "nhạc",
        "music"
    ];

    for (
        const word of goodWords
    ) {

        if (
            title.includes(
                word
            )
        ) {

            score += 4;
        }
    }

    const badWords = [
        "reaction",
        "react",
        "karaoke",
        "cover",
        "livestream",
        "live stream",
        "speed up",
        "slowed"
    ];

    for (
        const word of badWords
    ) {

        if (
            title.includes(
                word
            )
        ) {

            score -= 5;
        }
    }

    return score;
}

/* =========================================================
 * AUDIO API - ALLDL
 * ========================================================= */

async function getAudioAllDL(
    videoId
) {

    const youtubeURL =
        "https://www.youtube.com/watch?v=" +
        encodeURIComponent(
            videoId
        );

    const apiURL =
        ALLDL_API +
        "?url=" +
        encodeURIComponent(
            youtubeURL
        );

    console.log(
        "[SING] API 1: ALLDL"
    );

    const data =
        await getJSON(
            apiURL,
            {
                maxRetry:
                    MAX_API_RETRY,
                timeout:
                    60000
            }
        );

    if (
        !data
    ) {

        throw new Error(
            "AllDL không trả dữ liệu"
        );
    }

    const media =
        data.mediaInfo ||
        data.data ||
        data.result ||
        {};

    const audioUrl =
        media.audioUrl ||
        media.audio ||
        media.mp3 ||
        media.downloadUrl ||
        media.url ||
        data.audioUrl ||
        data.audio ||
        data.mp3 ||
        data.downloadUrl ||
        null;

    if (
        !audioUrl ||
        typeof audioUrl !==
            "string"
    ) {

        throw new Error(
            "AllDL không trả audio URL"
        );
    }

    return {
        audioUrl:
            audioUrl,

        provider:
            "AllDL"
    };
}

/* =========================================================
 * AUDIO API - COBALT
 * ========================================================= */

async function getAudioCobalt(
    videoId
) {

    const youtubeURL =
        "https://www.youtube.com/watch?v=" +
        encodeURIComponent(
            videoId
        );

    console.log(
        "[SING] API 2: COBALT"
    );

    const data =
        await postJSON(
            COBALT_API,
            {
                url:
                    youtubeURL,

                downloadMode:
                    "audio",

                audioFormat:
                    "mp3",

                audioBitrate:
                    "128",

                filenameStyle:
                    "basic",

                disableMetadata:
                    true
            },
            {
                maxRetry:
                    MAX_API_RETRY,

                timeout:
                    90000
            }
        );

    if (
        !data
    ) {

        throw new Error(
            "Cobalt không trả dữ liệu"
        );
    }

    /*
     * Cobalt:
     *
     * status:
     * tunnel
     * redirect
     * error
     */

    if (
        data.status ===
        "error"
    ) {

        const code =
            data.error &&
            data.error.code;

        throw new Error(
            "Cobalt: " +
            (
                code ||
                "download error"
            )
        );
    }

    if (
        (
            data.status ===
                "tunnel" ||
            data.status ===
                "redirect"
        ) &&
        data.url
    ) {

        return {

            audioUrl:
                data.url,

            provider:
                "Cobalt"
        };
    }

    /*
     * Một số instance
     * có thể trả URL trực tiếp
     */

    if (
        data.url
    ) {

        return {

            audioUrl:
                data.url,

            provider:
                "Cobalt"
        };
    }

    throw new Error(
        "Cobalt không trả audio URL"
    );
}

/* =========================================================
 * GET AUDIO - FALLBACK
 * ========================================================= */

async function getAudio(
    videoId
) {

    /*
     * API 1
     */

    try {

        return await getAudioAllDL(
            videoId
        );

    } catch (error) {

        console.error(
            "[SING] ALLDL FAILED:",
            error.message
        );

        /*
         * API 2
         */

        try {

            return await getAudioCobalt(
                videoId
            );

        } catch (fallbackError) {

            console.error(
                "[SING] COBALT FAILED:",
                fallbackError.message
            );

            const finalError =
                new Error(
                    "Tất cả API audio đều thất bại"
                );

            finalError.primary =
                error.message;

            finalError.fallback =
                fallbackError.message;

            throw finalError;
        }
    }
}

/* =========================================================
 * FILE NAME
 * ========================================================= */

function makeFileName(
    videoId
) {

    return (
        "sing_" +
        String(
            videoId
        )
            .replace(
                /[^a-zA-Z0-9_-]/g,
                ""
            ) +
        "_" +
        Date.now() +
        ".mp3"
    );
}

/* =========================================================
 * DELETE FILE
 * ========================================================= */

function deleteFile(
    file
) {

    try {

        if (
            file &&
            fs.existsSync(
                file
            )
        ) {

            fs.unlinkSync(
                file
            );

            console.log(
                "[SING CACHE] Deleted:",
                path.basename(
                    file
                )
            );
        }

    } catch (e) {

        console.log(
            "[SING CACHE] Delete error:",
            e.message
        );
    }
}

/* =========================================================
 * CLEAN CACHE
 * ========================================================= */

function cleanCache() {

    if (
        !fs.existsSync(
            CACHE_DIR
        )
    ) {

        return;
    }

    const now =
        Date.now();

    let deleted = 0;

    try {

        const files =
            fs.readdirSync(
                CACHE_DIR
            );

        for (
            const filename of files
        ) {

            const file =
                path.join(
                    CACHE_DIR,
                    filename
                );

            try {

                const stat =
                    fs.statSync(
                        file
                    );

                if (
                    !stat.isFile()
                ) {

                    continue;
                }

                if (
                    now -
                    stat.mtimeMs >
                    CACHE_EXPIRE
                ) {

                    fs.unlinkSync(
                        file
                    );

                    deleted++;
                }

            } catch (e) {}
        }

    } catch (e) {

        console.log(
            "[SING CACHE] Scan error:",
            e.message
        );
    }

    console.log(
        `[SING CACHE] Đã xóa ${deleted} file cũ`
    );
}

/* =========================================================
 * CLEAN CACHE EVERY 10 MINUTES
 * ========================================================= */

cleanCache();

setInterval(
    cleanCache,
    10 * 60 * 1000
);

/* =========================================================
 * REGISTER HANDLE REPLY
 * ========================================================= */

function registerReply(
    info,
    event,
    results
) {

    if (
        !global.client
    ) {

        global.client =
            {};
    }

    if (
        !Array.isArray(
            global.client.handleReply
        )
    ) {

        global.client.handleReply =
            [];
    }

    global.client.handleReply =
        global.client.handleReply.filter(
            item => {

                if (
                    !item ||
                    item.name !==
                        module.exports.config.name
                ) {

                    return true;
                }

                if (
                    String(
                        item.author
                    ) !==
                    String(
                        event.senderID
                    )
                ) {

                    return true;
                }

                if (
                    String(
                        item.threadID
                    ) !==
                    String(
                        event.threadID
                    )
                ) {

                    return true;
                }

                return false;
            }
        );

    global.client.handleReply.push({

        name:
            module.exports.config.name,

        messageID:
            info &&
            info.messageID
                ? info.messageID
                : null,

        author:
            event.senderID,

        threadID:
            event.threadID,

        type:
            "sing_choose",

        results:
            results,

        timestamp:
            Date.now()
    });

    console.log(
        "[SING] HANDLE REPLY REGISTERED"
    );
}

/* =========================================================
 * CLEAN EXPIRED REPLY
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

                    if (
                        !item ||
                        item.name !==
                            module.exports.config.name
                    ) {

                        return true;
                    }

                    if (
                        !item.timestamp
                    ) {

                        return true;
                    }

                    return (
                        now -
                        item.timestamp <
                        60000
                    );
                }
            );

    },
    15000
);

/* =========================================================
 * RUN
 * ========================================================= */

module.exports.run =
async function ({
    api,
    event
}) {

    const query =
        (
            event.args ||
            []
        )
            .join(" ")
            .trim();

    if (
        !query
    ) {

        return api.sendMessage(
            "🎵 SỬ DỤNG\n" +
            "━━━━━━━━━━━━━━\n" +
            ".sing <tên bài hát>\n\n" +
            "Ví dụ:\n" +
            ".sing Sơn Tùng M-TP\n" +
            ".sing Nơi này có anh\n" +
            ".sing Somewhere Only We Know",
            event.threadID,
            event.messageID
        );
    }

    if (
        !YOUTUBE_API_KEY
    ) {

        return api.sendMessage(
            "❌ Chưa cấu hình YouTube API key.\n\n" +
            "Vào Replit → Secrets → thêm:\n" +
            "YOUTUBE_API_KEY",
            event.threadID,
            event.messageID
        );
    }

    try {

        console.log(
            `[SING] Search: ${query}`
        );

        /*
         * SEARCH
         */

        let results =
            await searchYouTube(
                query
            );

        if (
            !results.length
        ) {

            return api.sendMessage(
                "❌ Không tìm thấy bài hát.\n\n" +
                "🔎 Từ khóa: " +
                query,
                event.threadID,
                event.messageID
            );
        }

        /*
         * SORT
         */

        results.sort(
            (a, b) =>
                scoreVideo(
                    b,
                    query
                ) -
                scoreVideo(
                    a,
                    query
                )
        );

        let list =
            results.slice(
                0,
                10
            );

        /*
         * DURATION
         */

        try {

            const videoIds =
                list.map(
                    song =>
                        song.videoId
                );

            const durations =
                await getYouTubeDurations(
                    videoIds
                );

            list =
                list.map(
                    song => ({

                        ...song,

                        duration:
                            durations[
                                song.videoId
                            ] ||
                            "00:00"
                    })
                );

        } catch (error) {

            console.log(
                "[SING] DURATION ERROR:",
                error.message
            );

            list =
                list.map(
                    song => ({

                        ...song,

                        duration:
                            "00:00"
                    })
                );
        }

        /*
         * MENU
         */

        let message =
            "╭─『 🎵 CHỌN BÀI HÁT 』─╮\n" +
            "│\n";

        list.forEach(
            (
                song,
                index
            ) => {

                message +=
                    `│ ${index + 1}️⃣ ${song.title}\n` +
                    `│    👤 ${song.channel}\n` +
                    `│    ⏱️ ${song.duration}\n` +
                    "│\n";
            }
        );

        message +=
            "╰─────────────╯\n" +
            "👉 Reply số 1-" +
            list.length +
            " để chọn.\n" +
            "⏳ Hết hạn sau 60 giây.";

        api.sendMessage(
            message,
            event.threadID,
            (
                err,
                info
            ) => {

                if (
                    err
                ) {

                    console.error(
                        "[SING MENU]",
                        err
                    );

                    return;
                }

                registerReply(
                    info,
                    event,
                    list
                );
            },
            event.messageID
        );

    } catch (error) {

        console.error(
            "[SING SEARCH]",
            error
        );

        return api.sendMessage(
            "❌ Lỗi tìm kiếm.\n\n" +
            "📌 " +
            error.message,
            event.threadID,
            event.messageID
        );
    }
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

    console.log(
        "[SING] NHẬN REPLY:",
        event.body
    );

    if (
        !handleReply ||
        handleReply.type !==
            "sing_choose"
    ) {

        return;
    }

    /*
     * AUTHOR
     */

    if (
        String(
            event.senderID
        ) !==
        String(
            handleReply.author
        )
    ) {

        return;
    }

    /*
     * THREAD
     */

    if (
        handleReply.threadID &&
        String(
            event.threadID
        ) !==
        String(
            handleReply.threadID
        )
    ) {

        return;
    }

    /*
     * EXPIRE
     */

    if (
        handleReply.timestamp &&
        Date.now() -
            handleReply.timestamp >
            60000
    ) {

        return api.sendMessage(
            "⏳ Danh sách bài hát đã hết hạn.\n" +
            "Hãy dùng lại .sing.",
            event.threadID
        );
    }

    /*
     * NUMBER
     */

    const text =
        String(
            event.body ||
            ""
        ).trim();

    const number =
        parseInt(
            text,
            10
        );

    const results =
        handleReply.results ||
        [];

    if (
        !Number.isInteger(
            number
        ) ||
        number < 1 ||
        number > results.length
    ) {

        return api.sendMessage(
            "⚠️ Vui lòng reply số từ 1-" +
            results.length +
            ".",
            event.threadID
        );
    }

    const song =
        results[
            number - 1
        ];

    /*
     * UNSEND MENU
     */

    try {

        if (
            handleReply.messageID &&
            typeof api.unsendMessage ===
                "function"
        ) {

            await new Promise(
                resolve => {

                    api.unsendMessage(
                        handleReply.messageID,
                        () =>
                            resolve()
                    );
                }
            );
        }

    } catch (e) {

        console.log(
            "[SING] UNSEND ERROR:",
            e.message
        );
    }

    /*
     * REMOVE HANDLE
     */

    if (
        global.client &&
        Array.isArray(
            global.client.handleReply
        )
    ) {

        global.client.handleReply =
            global.client.handleReply.filter(
                item =>
                    !(
                        item.name ===
                            module.exports.config.name &&
                        item.messageID ===
                            handleReply.messageID
                    )
            );
    }

    /*
     * AUDIO API
     */

    let audio;

    try {

        audio =
            await getAudio(
                song.videoId
            );

        console.log(
            `[SING] Audio provider: ${audio.provider}`
        );

    } catch (error) {

        console.error(
            "[SING AUDIO] ALL API FAILED:",
            error
        );

        return api.sendMessage(
            "❌ Không lấy được audio.\n\n" +
            `🎵 ${song.title}\n\n` +
            "🔄 API chính và API dự phòng đều lỗi.\n" +
            "Hãy thử lại sau.",
            event.threadID
        );
    }

    if (
        !audio ||
        !audio.audioUrl
    ) {

        return api.sendMessage(
            "❌ Không tìm thấy audio.\n\n" +
            `🎵 ${song.title}`,
            event.threadID
        );
    }

    /*
     * FILE
     */

    const file =
        path.join(
            CACHE_DIR,
            makeFileName(
                song.videoId
            )
        );

    /*
     * DOWNLOAD
     */

    try {

        await downloadFile(
            audio.audioUrl,
            file
        );

    } catch (error) {

        deleteFile(
            file
        );

        console.error(
            "[SING DOWNLOAD] FAILED:",
            error
        );

        return api.sendMessage(
            "❌ Không tải được audio.\n\n" +
            `🎵 ${song.title}\n` +
            `🔌 API: ${audio.provider}`,
            event.threadID
        );
    }

    /*
     * FILE EXISTS
     */

    if (
        !fs.existsSync(
            file
        )
    ) {

        return api.sendMessage(
            "❌ Không tạo được file audio.",
            event.threadID
        );
    }

    /*
     * FILE SIZE
     */

    try {

        const stat =
            fs.statSync(
                file
            );

        if (
            stat.size <= 0
        ) {

            deleteFile(
                file
            );

            return api.sendMessage(
                "❌ File audio bị rỗng.",
                event.threadID
            );
        }

        /*
         * Nếu file quá nhỏ,
         * có thể API trả HTML/error
         */

        if (
            stat.size < 1000
        ) {

            console.log(
                "[SING] WARNING: Audio file rất nhỏ:",
                stat.size
            );
        }

    } catch (error) {

        deleteFile(
            file
        );

        return api.sendMessage(
            "❌ Không kiểm tra được file audio.",
            event.threadID
        );
    }

    /*
     * SEND VOICE
     */

    try {

        const stream =
            fs.createReadStream(
                file
            );

        stream.on(
            "error",
            error => {

                console.error(
                    "[SING STREAM]",
                    error
                );

                deleteFile(
                    file
                );
            }
        );

        api.sendMessage(
            {
                attachment:
                    stream
            },
            event.threadID,
            err => {

                /*
                 * XÓA NGAY SAU KHI GỬI
                 */

                deleteFile(
                    file
                );

                if (
                    err
                ) {

                    console.error(
                        "[SING SEND]",
                        err
                    );
                } else {

                    console.log(
                        `[SING] 🎤 Đã gửi: ${song.title}`
                    );
                }
            }
        );

    } catch (error) {

        deleteFile(
            file
        );

        console.error(
            "[SING SEND]",
            error
        );

        return api.sendMessage(
            "❌ Không gửi được voice.",
            event.threadID
        );
    }
};

/* =========================================================
 * HANDLE EVENT
 * ========================================================= */

module.exports.handleEvent =
function () {};

/* =========================================================
 * START
 * ========================================================= */

console.log(
    "[SING] 🎵 Sing V13.0 loaded"
);

console.log(
    "[SING] 🔎 YouTube Search: ON"
);

console.log(
    "[SING] ⏱️ Video Duration: ON"
);

console.log(
    "[SING] 🎧 AllDL Audio: ON"
);

console.log(
    "[SING] 🔄 Retry: ON"
);

console.log(
    "[SING] 🛡️ HTTP 500/429 Handling: ON"
);

console.log(
    "[SING] 🔁 Cobalt Fallback: ON"
);

console.log(
    "[SING] 🎤 Voice Send: ON"
);

console.log(
    "[SING] 🗑️ Auto Cache Cleanup: ON"
);

console.log(
    "[SING] ↩️ Reply Selection: ON"
);