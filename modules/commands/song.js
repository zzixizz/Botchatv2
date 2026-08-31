"use strict";

const fs = require("fs");
const path = require("path");
const http = require("http");
const https = require("https");
const { URL } = require("url");
const { spawn } = require("child_process");

/* =========================================================
 * CONFIG
 * ========================================================= */

module.exports.config = {
    name: "song",
    version: "15.0.0",
    hasPermssion: 0,
    credits: "ChatGPT",
    description: "Tìm nhạc YouTube và gửi voice",
    commandCategory: "music",
    usages: ".song <tên bài hát>",
    cooldowns: 5
};

/* =========================================================
 * API - GIỮ NGUYÊN API CŨ
 * ========================================================= */

const YOUTUBE_API_KEY =
    process.env.YOUTUBE_API_KEY ||
    "AIzaSyAhkrXn-tLAZcBpqq5ACWDQJfU8mZikMG8";

const ALLDL_API =
    process.env.ALLDL_API ||
    "https://ahm7xmakki.com/api/alldl";

const COBALT_API =
    process.env.COBALT_API_URL ||
    "https://api.cobalt.tools/";

/* =========================================================
 * LIMIT
 * ========================================================= */

const MAX_SEND_BYTES =
    23 * 1024 * 1024;

const MAX_AUDIO_SECONDS =
    2 * 60 * 60;

/* =========================================================
 * FFMPEG
 * ========================================================= */

const FFMPEG_BIN =
    process.env.FFMPEG_PATH ||
    "ffmpeg";

const FFPROBE_BIN =
    process.env.FFPROBE_PATH ||
    "ffprobe";

/* =========================================================
 * RETRY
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

const RETRY_DELAY = 800;

/* =========================================================
 * CACHE
 * ========================================================= */

const CACHE_DIR =
    path.join(
        __dirname,
        "cache_song"
    );

const CACHE_EXPIRE =
    30 * 60 * 1000;

if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(
        CACHE_DIR,
        {
            recursive: true
        }
    );
}

/* =========================================================
 * MEMORY
 * ========================================================= */

const audioCache = new Map();
const downloading = new Map();

/* =========================================================
 * UTILS
 * ========================================================= */

function sleep(ms) {
    return new Promise(resolve => {
        setTimeout(resolve, ms);
    });
}

function deleteFile(file) {
    try {
        if (
            file &&
            fs.existsSync(file)
        ) {
            fs.unlinkSync(file);
        }
    } catch {}
}

function getFileSize(file) {
    try {
        return fs.statSync(file).size;
    } catch {
        return 0;
    }
}

function formatFileSize(bytes) {
    if (!Number.isFinite(bytes)) {
        return "0 B";
    }

    if (bytes < 1024) {
        return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
        return (
            (bytes / 1024).toFixed(2) +
            " KB"
        );
    }

    return (
        (bytes / 1024 / 1024).toFixed(2) +
        " MB"
    );
}

function formatSeconds(seconds) {
    seconds = Math.max(
        0,
        Math.floor(
            Number(seconds) || 0
        )
    );

    const h =
        Math.floor(seconds / 3600);

    const m =
        Math.floor(
            (seconds % 3600) / 60
        );

    const s =
        seconds % 60;

    if (h > 0) {
        return (
            String(h).padStart(2, "0") +
            ":" +
            String(m).padStart(2, "0") +
            ":" +
            String(s).padStart(2, "0")
        );
    }

    return (
        String(m).padStart(2, "0") +
        ":" +
        String(s).padStart(2, "0")
    );
}

function cleanText(text) {
    return String(text || "")
        .replace(/<[^>]*>/g, "")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/\s+/g, " ")
        .trim();
}

function parseDuration(duration) {
    if (
        !duration ||
        typeof duration !== "string"
    ) {
        return 0;
    }

    const match =
        duration.match(
            /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/
        );

    if (!match) {
        return 0;
    }

    return (
        Number(match[1] || 0) * 3600 +
        Number(match[2] || 0) * 60 +
        Number(match[3] || 0)
    );
}

function formatISO8601Duration(duration) {
    return formatSeconds(
        parseDuration(duration)
    );
}

/* =========================================================
 * VALID AUDIO
 * ========================================================= */

function isValidAudio(file) {
    try {
        if (!fs.existsSync(file)) {
            return false;
        }

        const stat =
            fs.statSync(file);

        return (
            stat.isFile() &&
            stat.size > 1000
        );
    } catch {
        return false;
    }
}

/* =========================================================
 * HTTP ERROR
 * ========================================================= */

function createHttpError(
    status,
    body
) {
    const error =
        new Error(
            `HTTP ${status}`
        );

    error.status = status;

    error.body =
        String(body || "")
            .slice(0, 2000);

    return error;
}

/* =========================================================
 * GET JSON
 * ========================================================= */

function getJSONOnce(
    url,
    timeout = 30000
) {
    return new Promise(
        (resolve, reject) => {

            let parsed;

            try {
                parsed =
                    new URL(url);
            } catch {
                return reject(
                    new Error(
                        "URL không hợp lệ"
                    )
                );
            }

            const protocol =
                parsed.protocol === "https:"
                    ? https
                    : http;

            let finished = false;

            const req =
                protocol.get(
                    parsed,
                    {
                        headers: {
                            "User-Agent":
                                "Mozilla/5.0",
                            "Accept":
                                "application/json,*/*"
                        }
                    },
                    res => {

                        const status =
                            res.statusCode || 0;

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
                                body += chunk;

                                if (
                                    body.length >
                                    8 * 1024 * 1024
                                ) {
                                    body =
                                        body.slice(
                                            0,
                                            8 * 1024 * 1024
                                        );
                                }
                            }
                        );

                        res.on(
                            "end",
                            () => {

                                if (finished) {
                                    return;
                                }

                                finished = true;

                                if (
                                    status < 200 ||
                                    status >= 300
                                ) {

                                    return reject(
                                        createHttpError(
                                            status,
                                            body
                                        )
                                    );
                                }

                                try {
                                    resolve(
                                        JSON.parse(body)
                                    );
                                } catch {
                                    reject(
                                        new Error(
                                            "API trả JSON không hợp lệ"
                                        )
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
                            "Request timeout"
                        )
                    );
                }
            );

            req.on(
                "error",
                error => {

                    if (finished) {
                        return;
                    }

                    finished = true;

                    reject(error);
                }
            );
        }
    );
}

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
        options.timeout || 30000;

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

            if (
                result &&
                result.redirect
            ) {
                return getJSON(
                    result.redirect,
                    options
                );
            }

            return result;

        } catch (error) {

            lastError = error;

            console.log(
                `[SONG API] GET ${attempt}/${maxRetry}: ${error.message}`
            );

            const status =
                Number(
                    error.status || 0
                );

            if (
                !RETRY_STATUS.includes(
                    status
                ) ||
                attempt >= maxRetry
            ) {
                break;
            }

            await sleep(
                RETRY_DELAY * attempt
            );
        }
    }

    throw lastError;
}

/* =========================================================
 * POST JSON
 * ========================================================= */

function postJSONOnce(
    url,
    body,
    timeout = 90000
) {
    return new Promise(
        (resolve, reject) => {

            let parsed;

            try {
                parsed =
                    new URL(url);
            } catch {
                return reject(
                    new Error(
                        "URL API không hợp lệ"
                    )
                );
            }

            const protocol =
                parsed.protocol === "https:"
                    ? https
                    : http;

            const payload =
                JSON.stringify(body);

            const req =
                protocol.request(
                    {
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
                            (
                                parsed.search || ""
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
                    },
                    res => {

                        const status =
                            res.statusCode || 0;

                        let response = "";

                        res.setEncoding(
                            "utf8"
                        );

                        res.on(
                            "data",
                            chunk => {
                                response += chunk;
                            }
                        );

                        res.on(
                            "end",
                            () => {

                                if (
                                    status < 200 ||
                                    status >= 300
                                ) {
                                    return reject(
                                        createHttpError(
                                            status,
                                            response
                                        )
                                    );
                                }

                                try {
                                    resolve(
                                        JSON.parse(
                                            response
                                        )
                                    );
                                } catch {
                                    reject(
                                        new Error(
                                            "API POST trả JSON không hợp lệ"
                                        )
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
                            "POST timeout"
                        )
                    );
                }
            );

            req.on(
                "error",
                reject
            );

            req.write(
                payload
            );

            req.end();
        }
    );
}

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
        options.timeout || 90000;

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

            lastError = error;

            console.log(
                `[SONG API] POST ${attempt}/${maxRetry}: ${error.message}`
            );

            const status =
                Number(
                    error.status || 0
                );

            if (
                !RETRY_STATUS.includes(
                    status
                ) ||
                attempt >= maxRetry
            ) {
                break;
            }

            await sleep(
                RETRY_DELAY * attempt
            );
        }
    }

    throw lastError;
}

/* =========================================================
 * DOWNLOAD
 * ========================================================= */

function downloadFileOnce(
    url,
    output,
    timeout = 300000,
    redirects = 0
) {
    return new Promise(
        (resolve, reject) => {

            if (redirects > 10) {
                return reject(
                    new Error(
                        "Quá nhiều redirect"
                    )
                );
            }

            let parsed;

            try {
                parsed =
                    new URL(url);
            } catch {
                return reject(
                    new Error(
                        "Audio URL không hợp lệ"
                    )
                );
            }

            const protocol =
                parsed.protocol === "https:"
                    ? https
                    : http;

            let finished = false;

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
                            res.statusCode || 0;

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
                                createHttpError(
                                    status,
                                    ""
                                );

                            return reject(
                                error
                            );
                        }

                        const stream =
                            fs.createWriteStream(
                                output
                            );

                        res.pipe(stream);

                        stream.on(
                            "finish",
                            () => {

                                if (finished) {
                                    return;
                                }

                                finished = true;

                                stream.close();

                                resolve(
                                    output
                                );
                            }
                        );

                        stream.on(
                            "error",
                            error => {

                                if (finished) {
                                    return;
                                }

                                finished = true;

                                try {
                                    stream.destroy();
                                } catch {}

                                deleteFile(
                                    output
                                );

                                reject(error);
                            }
                        );

                        res.on(
                            "error",
                            error => {

                                if (finished) {
                                    return;
                                }

                                finished = true;

                                try {
                                    stream.destroy();
                                } catch {}

                                deleteFile(
                                    output
                                );

                                reject(error);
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
                error => {

                    deleteFile(
                        output
                    );

                    reject(error);
                }
            );
        }
    );
}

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

            lastError = error;

            console.log(
                `[SONG DOWNLOAD] ${attempt}/${MAX_API_RETRY}: ${error.message}`
            );

            const status =
                Number(
                    error.status || 0
                );

            if (
                !RETRY_STATUS.includes(
                    status
                ) ||
                attempt >= MAX_API_RETRY
            ) {
                break;
            }

            await sleep(
                RETRY_DELAY * attempt
            );
        }
    }

    throw lastError;
}

/* =========================================================
 * FFMPEG / FFPROBE
 * ========================================================= */

function checkFFmpeg() {
    return new Promise(resolve => {

        const proc =
            spawn(
                FFMPEG_BIN,
                ["-version"],
                {
                    stdio: "ignore"
                }
            );

        proc.on(
            "error",
            () => resolve(false)
        );

        proc.on(
            "close",
            code =>
                resolve(code === 0)
        );
    });
}

function getMediaDuration(file) {
    return new Promise(
        (resolve, reject) => {

            const proc =
                spawn(
                    FFPROBE_BIN,
                    [
                        "-v",
                        "error",
                        "-show_entries",
                        "format=duration",
                        "-of",
                        "default=noprint_wrappers=1:nokey=1",
                        file
                    ]
                );

            let output = "";

            proc.stdout.on(
                "data",
                data => {
                    output +=
                        data.toString();
                }
            );

            proc.on(
                "error",
                reject
            );

            proc.on(
                "close",
                code => {

                    if (code !== 0) {
                        return reject(
                            new Error(
                                "Không đọc được duration"
                            )
                        );
                    }

                    const duration =
                        Number(
                            output.trim()
                        );

                    if (
                        !Number.isFinite(
                            duration
                        )
                    ) {
                        return reject(
                            new Error(
                                "Duration không hợp lệ"
                            )
                        );
                    }

                    resolve(duration);
                }
            );
        }
    );
}

function runFFmpeg(
    input,
    output,
    bitrate
) {
    return new Promise(
        (resolve, reject) => {

            const args = [
                "-y",
                "-i",
                input,
                "-ac",
                "1",
                "-codec:a",
                "libmp3lame",
                "-b:a",
                `${bitrate}k`,
                "-ar",
                "44100",
                "-vn",
                output
            ];

            console.log(
                `[SONG FFMPEG] Encoding ${bitrate}k`
            );

            const proc =
                spawn(
                    FFMPEG_BIN,
                    args,
                    {
                        stdio: [
                            "ignore",
                            "ignore",
                            "pipe"
                        ]
                    }
                );

            let stderr = "";

            proc.stderr.on(
                "data",
                data => {
                    stderr +=
                        data.toString();

                    if (
                        stderr.length > 5000
                    ) {
                        stderr =
                            stderr.slice(-5000);
                    }
                }
            );

            proc.on(
                "error",
                reject
            );

            proc.on(
                "close",
                code => {

                    if (code !== 0) {
                        return reject(
                            new Error(
                                "FFmpeg lỗi: " +
                                stderr
                            )
                        );
                    }

                    if (
                        !isValidAudio(
                            output
                        )
                    ) {
                        return reject(
                            new Error(
                                "FFmpeg tạo file không hợp lệ"
                            )
                        );
                    }

                    resolve(output);
                }
            );
        }
    );
}

/* =========================================================
 * PREPARE AUDIO
 * ========================================================= */

async function prepareAudio(
    input,
    output,
    duration
) {

    const size =
        getFileSize(input);

    /*
     * FILE ĐÃ NHỎ:
     * KHÔNG FFMPEG
     */

    if (
        size <=
        MAX_SEND_BYTES
    ) {

        console.log(
            "[SONG] File <=23MB → gửi thẳng"
        );

        return {
            file: input,
            duration
        };
    }

    console.log(
        "[SONG] File >23MB → bắt đầu FFmpeg"
    );

    const ffmpegOK =
        await checkFFmpeg();

    if (!ffmpegOK) {
        throw new Error(
            "Không tìm thấy FFmpeg."
        );
    }

    const safeBytes =
        MAX_SEND_BYTES;

    let bitrate =
        Math.floor(
            (
                safeBytes *
                8
            ) /
            Math.max(
                duration,
                1
            ) /
            1000
        ) - 2;

    bitrate =
        Math.min(
            96,
            bitrate
        );

    bitrate =
        Math.max(
            16,
            bitrate
        );

    bitrate =
        Math.floor(
            bitrate / 4
        ) * 4;

    for (
        let attempt = 1;
        attempt <= 6;
        attempt++
    ) {

        const temp =
            `${output}.${attempt}.tmp.mp3`;

        deleteFile(temp);

        await runFFmpeg(
            input,
            temp,
            bitrate
        );

        const resultSize =
            getFileSize(temp);

        console.log(
            `[SONG FFMPEG] ${formatFileSize(resultSize)}`
        );

        if (
            resultSize <=
            MAX_SEND_BYTES
        ) {

            deleteFile(output);

            fs.renameSync(
                temp,
                output
            );

            return {
                file: output,
                duration
            };
        }

        deleteFile(temp);

        bitrate =
            Math.max(
                16,
                bitrate - 4
            );
    }

    throw new Error(
        "Không thể nén audio xuống dưới 23 MB."
    );
}

/* =========================================================
 * YOUTUBE SEARCH
 * ========================================================= */

async function searchYouTube(
    query
) {

    const params =
        new URLSearchParams({
            part: "snippet",
            q: query,
            type: "video",
            maxResults: "10",
            regionCode: "VN",
            relevanceLanguage: "vi",
            order: "relevance",
            key: YOUTUBE_API_KEY
        });

    const url =
        "https://www.googleapis.com/youtube/v3/search?" +
        params.toString();

    const data =
        await getJSON(
            url,
            {
                timeout: 30000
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
                    item.snippet || {};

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
                        "00:00",

                    seconds:
                        0
                };
            }
        );
}

/* =========================================================
 * YOUTUBE DURATION
 * ========================================================= */

async function getYouTubeDurations(
    ids
) {

    if (
        !Array.isArray(ids) ||
        !ids.length
    ) {
        return {};
    }

    const params =
        new URLSearchParams({
            part:
                "contentDetails",

            id:
                ids.join(","),

            key:
                YOUTUBE_API_KEY
        });

    const url =
        "https://www.googleapis.com/youtube/v3/videos?" +
        params.toString();

    const data =
        await getJSON(
            url,
            {
                timeout: 30000
            }
        );

    const result = {};

    for (
        const item of (
            data &&
            data.items ||
            []
        )
    ) {

        if (
            !item ||
            !item.id
        ) {
            continue;
        }

        const iso =
            item.contentDetails &&
            item.contentDetails.duration;

        result[item.id] = {
            duration:
                formatISO8601Duration(
                    iso
                ),

            seconds:
                parseDuration(
                    iso
                )
        };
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
            video.title || ""
        ).toLowerCase();

    const channel =
        String(
            video.channel || ""
        ).toLowerCase();

    const words =
        String(query || "")
            .toLowerCase()
            .split(/\s+/)
            .filter(
                word =>
                    word.length >= 2
            );

    let score = 0;

    for (
        const word of words
    ) {

        if (
            title.includes(word)
        ) {
            score += 10;
        }

        if (
            channel.includes(word)
        ) {
            score += 3;
        }
    }

    const good = [
        "official",
        "music video",
        "mv",
        "lyrics",
        "lyric",
        "audio",
        "music"
    ];

    for (
        const word of good
    ) {

        if (
            title.includes(word)
        ) {
            score += 4;
        }
    }

    const bad = [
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
        const word of bad
    ) {

        if (
            title.includes(word)
        ) {
            score -= 5;
        }
    }

    if (
        video.seconds >
        MAX_AUDIO_SECONDS
    ) {
        score -= 100;
    }

    return score;
}

/* =========================================================
 * ALLDL
 * ========================================================= */

async function getAudioAllDL(
    videoId
) {

    const youtubeURL =
        "https://www.youtube.com/watch?v=" +
        encodeURIComponent(
            videoId
        );

    const url =
        ALLDL_API +
        "?url=" +
        encodeURIComponent(
            youtubeURL
        );

    console.log(
        "[SONG] API 1: ALLDL"
    );

    const data =
        await getJSON(
            url,
            {
                timeout:
                    120000
            }
        );

    const media =
        data &&
        (
            data.mediaInfo ||
            data.data ||
            data.result ||
            {}
        );

    const audioUrl =
        media.audioUrl ||
        media.audio ||
        media.mp3 ||
        media.downloadUrl ||
        media.url ||
        data.audioUrl ||
        data.audio ||
        data.mp3 ||
        data.downloadUrl;

    if (
        !audioUrl ||
        typeof audioUrl !== "string"
    ) {
        throw new Error(
            "AllDL không trả audio URL"
        );
    }

    return {
        audioUrl,
        provider: "AllDL"
    };
}

/* =========================================================
 * COBALT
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
        "[SONG] API 2: COBALT"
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
                    false
            },
            {
                timeout:
                    120000
            }
        );

    if (
        data &&
        data.status === "error"
    ) {
        throw new Error(
            (
                data.error &&
                data.error.code
            ) ||
            "Cobalt error"
        );
    }

    if (
        data &&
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
 * GET AUDIO
 * ========================================================= */

async function getAudio(
    videoId
) {

    try {

        return await getAudioAllDL(
            videoId
        );

    } catch (error) {

        console.log(
            "[SONG] ALLDL FAILED:",
            error.message
        );

        try {

            return await getAudioCobalt(
                videoId
            );

        } catch (cobaltError) {

            console.log(
                "[SONG] COBALT FAILED:",
                cobaltError.message
            );

            throw new Error(
                "AllDL và Cobalt đều không tải được audio."
            );
        }
    }
}

/* =========================================================
 * CACHE FILE
 * ========================================================= */

function getCacheFile(
    videoId
) {

    const safe =
        String(videoId)
            .replace(
                /[^a-zA-Z0-9_-]/g,
                ""
            );

    return path.join(
        CACHE_DIR,
        `${safe}.mp3`
    );
}

/* =========================================================
 * GET CACHED AUDIO
 * ========================================================= */

async function getCachedAudio(
    videoId
) {

    const file =
        getCacheFile(videoId);

    /*
     * CACHE HIT
     */

    if (
        isValidAudio(file)
    ) {

        console.log(
            "[SONG CACHE] HIT:",
            videoId
        );

        audioCache.set(
            videoId,
            file
        );

        return {
            file,
            provider: "Cache"
        };
    }

    /*
     * LOCK
     */

    if (
        downloading.has(videoId)
    ) {

        console.log(
            "[SONG CACHE] WAIT:",
            videoId
        );

        return downloading.get(
            videoId
        );
    }

    const task =
        (async () => {

            const audio =
                await getAudio(
                    videoId
                );

            console.log(
                "[SONG CACHE] Provider:",
                audio.provider
            );

            const temp =
                `${file}.download.tmp`;

            deleteFile(temp);

            try {

                console.log(
                    "[SONG DOWNLOAD] Start"
                );

                await downloadFile(
                    audio.audioUrl,
                    temp
                );

                if (
                    !isValidAudio(temp)
                ) {
                    throw new Error(
                        "Audio tải về không hợp lệ."
                    );
                }

                const size =
                    getFileSize(temp);

                console.log(
                    "[SONG CACHE] Downloaded:",
                    formatFileSize(size)
                );

                deleteFile(file);

                fs.renameSync(
                    temp,
                    file
                );

                audioCache.set(
                    videoId,
                    file
                );

                return {
                    file,
                    provider:
                        audio.provider
                };

            } catch (error) {

                deleteFile(temp);
                deleteFile(file);

                throw error;
            }
        })();

    downloading.set(
        videoId,
        task
    );

    try {
        return await task;
    } finally {
        downloading.delete(
            videoId
        );
    }
}

/* =========================================================
 * SEND MESSAGE
 * ========================================================= */

function sendMessagePromise(
    api,
    message,
    threadID,
    replyTo
) {

    return new Promise(
        (resolve, reject) => {

            try {

                api.sendMessage(
                    message,
                    threadID,
                    (
                        error,
                        info
                    ) => {

                        if (error) {
                            return reject(
                                error
                            );
                        }

                        resolve(info);
                    },
                    replyTo
                );

            } catch (error) {
                reject(error);
            }
        }
    );
}

/* =========================================================
 * UNSEND
 *
 * QUAN TRỌNG:
 * KHÔNG RETURN PROMISE
 * KHÔNG await
 * ========================================================= */

function unsendMessage(
    api,
    messageID
) {

    if (
        !api ||
        !messageID ||
        typeof api.unsendMessage !==
        "function"
    ) {
        return;
    }

    try {

        api.unsendMessage(
            messageID,
            error => {

                if (error) {

                    console.log(
                        "[SONG UNSEND] Error:",
                        error.message ||
                        error
                    );

                    return;
                }

                console.log(
                    "[SONG UNSEND] Menu removed"
                );
            }
        );

    } catch (error) {

        console.log(
            "[SONG UNSEND] Exception:",
            error.message
        );
    }
}

/* =========================================================
 * REGISTER REPLY
 * ========================================================= */

function registerReply(
    info,
    event,
    results
) {

    if (!global.client) {
        global.client = {};
    }

    if (
        !Array.isArray(
            global.client.handleReply
        )
    ) {
        global.client.handleReply = [];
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

                return !(
                    String(item.author) ===
                    String(event.senderID) &&
                    String(item.threadID) ===
                    String(event.threadID)
                );
            }
        );

    global.client.handleReply.push({
        name:
            module.exports.config.name,

        messageID:
            info &&
            info.messageID ||
            null,

        author:
            event.senderID,

        threadID:
            event.threadID,

        type:
            "song_choose",

        results,

        timestamp:
            Date.now()
    });

    console.log(
        "[SONG HANDLE] REGISTER:",
        info &&
        info.messageID
    );
}

/* =========================================================
 * CLEAN HANDLE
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

                    return (
                        !item.timestamp ||
                        now -
                        item.timestamp <
                        120000
                    );
                }
            );

    },
    15000
);

/* =========================================================
 * CACHE CLEAN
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

    try {

        for (
            const filename of
            fs.readdirSync(CACHE_DIR)
        ) {

            const file =
                path.join(
                    CACHE_DIR,
                    filename
                );

            try {

                const stat =
                    fs.statSync(file);

                if (!stat.isFile()) {
                    continue;
                }

                if (
                    filename.includes(".tmp")
                ) {

                    deleteFile(file);
                    continue;
                }

                if (
                    now -
                    stat.mtimeMs >
                    CACHE_EXPIRE
                ) {

                    deleteFile(file);

                    for (
                        const [
                            videoId,
                            cachedFile
                        ]
                        of audioCache
                    ) {

                        if (
                            cachedFile ===
                            file
                        ) {
                            audioCache.delete(
                                videoId
                            );
                        }
                    }
                }

            } catch {}
        }

    } catch {}
}

cleanCache();

setInterval(
    cleanCache,
    10 * 60 * 1000
);

/* =========================================================
 * RUN
 * ========================================================= */

module.exports.run =
async function ({
    api,
    event
}) {

    let query =
        (
            event.args ||
            []
        )
            .join(" ")
            .trim();

    if (
        !query &&
        event.body
    ) {

        query =
            String(
                event.body
            )
                .replace(
                    /^\s*\.(song|sing)\s*/i,
                    ""
                )
                .trim();
    }

    query =
        query
            .replace(
                /^\s*\.(song|sing)\s+/i,
                ""
            )
            .trim();

    if (!query) {

        return api.sendMessage(
            "🎵 Dùng: .song <tên bài hát>\n\n" +
            "Ví dụ:\n" +
            ".song somewhere only we know",
            event.threadID,
            event.messageID
        );
    }

    try {

        console.log(
            "[SONG] Search:",
            query
        );

        let results =
            await searchYouTube(
                query
            );

        if (
            !results.length
        ) {

            return api.sendMessage(
                "❌ Không tìm thấy bài hát.",
                event.threadID,
                event.messageID
            );
        }

        /*
         * Lấy duration
         */

        try {

            const durations =
                await getYouTubeDurations(
                    results.map(
                        song =>
                            song.videoId
                    )
                );

            results =
                results.map(
                    song => {

                        const d =
                            durations[
                                song.videoId
                            ];

                        return {
                            ...song,

                            duration:
                                d &&
                                d.duration ||
                                "00:00",

                            seconds:
                                d &&
                                Number.isFinite(
                                    d.seconds
                                )
                                    ? d.seconds
                                    : 0
                        };
                    }
                );

        } catch (error) {

            console.log(
                "[SONG] Duration:",
                error.message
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

        const list =
            results.slice(
                0,
                5
            );

        let message =
            "🎵 CHỌN BÀI HÁT\n\n";

        list.forEach(
            (
                song,
                index
            ) => {

                message +=
                    `${index + 1}. ${song.title}\n` +
                    `   👤 ${song.channel} • ⏱️ ${song.duration}\n`;

                if (
                    index <
                    list.length - 1
                ) {
                    message +=
                        "---------------------------\n";
                }
            }
        );

        message +=
            "\n👉 Reply số 1-" +
            list.length +
            " để chọn";

        const info =
            await sendMessagePromise(
                api,
                message,
                event.threadID,
                event.messageID
            );

        registerReply(
            info,
            event,
            list
        );

    } catch (error) {

        console.error(
            "[SONG SEARCH]",
            error
        );

        return api.sendMessage(
            "❌ Lỗi tìm kiếm:\n" +
            (
                error.message ||
                String(error)
            ),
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
        "[SONG HANDLE] Reply received:",
        event.body
    );

    if (
        !handleReply ||
        handleReply.type !==
        "song_choose"
    ) {
        return;
    }

    if (
        String(event.senderID) !==
        String(handleReply.author)
    ) {
        return;
    }

    if (
        handleReply.threadID &&
        String(event.threadID) !==
        String(handleReply.threadID)
    ) {
        return;
    }

    if (
        handleReply.timestamp &&
        Date.now() -
        handleReply.timestamp >
        120000
    ) {

        return api.sendMessage(
            "⏳ Menu đã hết hạn.\nDùng lại .song.",
            event.threadID
        );
    }

    const number =
        parseInt(
            String(
                event.body || ""
            ).trim(),
            10
        );

    const results =
        handleReply.results || [];

    if (
        !Number.isInteger(number) ||
        number < 1 ||
        number > results.length
    ) {

        return api.sendMessage(
            `⚠️ Reply số 1-${results.length}.`,
            event.threadID
        );
    }

    const song =
        results[number - 1];

    if (
        !song ||
        !song.videoId
    ) {

        return api.sendMessage(
            "❌ Bài hát không hợp lệ.",
            event.threadID
        );
    }

    console.log(
        "[SONG HANDLE] Selected:",
        song.title
    );

    /*
     * XÓA HANDLE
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
                        item &&
                        item.name ===
                        module.exports.config.name &&
                        String(
                            item.messageID
                        ) ===
                        String(
                            handleReply.messageID
                        )
                    )
            );
    }

    /*
     * =====================================================
     * STEP 1
     * =====================================================
     */

    console.log(
        "[SONG] Step 1/4: Get audio"
    );

    let audio;

    try {

        audio =
            await getCachedAudio(
                song.videoId
            );

        console.log(
            "[SONG] Step 1/4 OK"
        );

    } catch (error) {

        console.error(
            "[SONG AUDIO]",
            error
        );

        return api.sendMessage(
            "❌ Không lấy được audio.\n" +
            "AllDL và Cobalt đều lỗi.",
            event.threadID
        );
    }

    /*
     * =====================================================
     * STEP 2
     * =====================================================
     */

    console.log(
        "[SONG] Step 2/4: Prepare audio"
    );

    let prepared;

    try {

        const duration =
            await getMediaDuration(
                audio.file
            );

        console.log(
            "[SONG] Audio duration:",
            formatSeconds(duration)
        );

        if (
            duration >
            MAX_AUDIO_SECONDS
        ) {

            return api.sendMessage(
                "❌ Bài hát dài hơn 2 tiếng.",
                event.threadID
            );
        }

        const preparedFile =
            path.join(
                CACHE_DIR,
                `${song.videoId}_send.mp3`
            );

        /*
         * Prepared cache
         */

        if (
            isValidAudio(
                preparedFile
            ) &&
            getFileSize(
                preparedFile
            ) <=
            MAX_SEND_BYTES
        ) {

            const preparedDuration =
                await getMediaDuration(
                    preparedFile
                );

            prepared = {
                file:
                    preparedFile,

                duration:
                    preparedDuration
            };

            console.log(
                "[SONG] Prepared cache HIT"
            );

        } else {

            deleteFile(
                preparedFile
            );

            prepared =
                await prepareAudio(
                    audio.file,
                    preparedFile,
                    duration
                );
        }

        console.log(
            "[SONG] Step 2/4 OK:",
            formatFileSize(
                getFileSize(
                    prepared.file
                )
            )
        );

    } catch (error) {

        console.error(
            "[SONG PREPARE]",
            error
        );

        return api.sendMessage(
            "❌ Không thể chuẩn bị audio.\n\n" +
            error.message,
            event.threadID
        );
    }

    /*
     * =====================================================
     * KIỂM TRA SIZE
     * =====================================================
     */

    const finalSize =
        getFileSize(
            prepared.file
        );

    if (
        finalSize <= 0 ||
        finalSize >
        MAX_SEND_BYTES
    ) {

        return api.sendMessage(
            "❌ Audio quá lớn hoặc không hợp lệ.\n" +
            `📦 ${formatFileSize(finalSize)}\n` +
            "🎯 Giới hạn: 23 MB",
            event.threadID
        );
    }

    /*
     * =====================================================
     * STEP 3
     * =====================================================
     *
     * UNSEND KHÔNG ĐƯỢC CHẶN LUỒNG
     */

    console.log(
        "[SONG] Step 3/4: Unsend menu"
    );

    unsendMessage(
        api,
        handleReply.messageID
    );

    console.log(
        "[SONG] Step 3/4 OK"
    );

    /*
     * =====================================================
     * STEP 4
     * GỬI VOICE NGAY
     * =====================================================
     */

    console.log(
        "[SONG] Step 4/4: Sending voice"
    );

    const body =
        "🎵 " +
        song.title +
        "\n" +
        "👤 " +
        song.channel +
        "\n" +
        "⏱️ " +
        formatSeconds(
            prepared.duration
        ) +
        "\n" +
        "📦 " +
        formatFileSize(
            finalSize
        ) +
        "\n" +
        "🎤 Voice";

    /*
     * Gửi thông tin nhưng KHÔNG chờ 1 giây.
     *
     * Chờ info hoàn thành rồi gửi voice để
     * giữ thứ tự tin nhắn.
     */

    try {

        await sendMessagePromise(
            api,
            body,
            event.threadID
        );

    } catch (error) {

        console.log(
            "[SONG INFO] Không gửi được info:",
            error.message
        );
    }

    /*
     * KIỂM TRA FILE
     */

    if (
        !fs.existsSync(
            prepared.file
        )
    ) {

        return api.sendMessage(
            "❌ File voice không còn tồn tại.",
            event.threadID
        );
    }

    /*
     * CREATE STREAM
     */

    const stream =
        fs.createReadStream(
            prepared.file
        );

    let callbackCalled = false;

    stream.on(
        "error",
        error => {

            console.error(
                "[SONG VOICE STREAM]",
                error
            );

            if (!callbackCalled) {

                api.sendMessage(
                    "❌ Không đọc được file voice.",
                    event.threadID
                );
            }
        }
    );

    try {

        api.sendMessage(
            {
                attachment:
                    stream
            },
            event.threadID,
            error => {

                callbackCalled = true;

                if (error) {

                    console.error(
                        "[SONG VOICE SEND]",
                        error
                    );

                    return;
                }

                /*
                 * TOUCH CACHE
                 */

                try {

                    const now =
                        new Date();

                    if (
                        fs.existsSync(
                            prepared.file
                        )
                    ) {

                        fs.utimesSync(
                            prepared.file,
                            now,
                            now
                        );
                    }

                    if (
                        fs.existsSync(
                            audio.file
                        )
                    ) {

                        fs.utimesSync(
                            audio.file,
                            now,
                            now
                        );
                    }

                } catch {}

                console.log(
                    "[SONG] 🎤 Đã gửi voice:",
                    song.title,
                    "|",
                    formatFileSize(
                        finalSize
                    )
                );
            }
        );

    } catch (error) {

        console.error(
            "[SONG VOICE]",
            error
        );

        return api.sendMessage(
            "❌ Không gửi được voice.\n" +
            error.message,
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
    "[SONG] 🎵 Song V15 loaded"
);

console.log(
    "[SONG] 🔎 YouTube Search: ON"
);

console.log(
    "[SONG] 🎵 Preview: 5 bài"
);

console.log(
    "[SONG] ⚡ Fast Send: ON"
);

console.log(
    "[SONG] ⏰ Max duration: 2 tiếng"
);

console.log(
    "[SONG] 📦 Max send: 23 MB"
);

console.log(
    "[SONG] 💾 Audio Cache: ON"
);

console.log(
    "[SONG] 🔄 API Retry: ON"
);

console.log(
    "[SONG] 🔁 Cobalt Fallback: ON"
);

console.log(
    "[SONG] 🗑️ Cache Cleanup: ON"
);

console.log(
    "[SONG] ↩️ Reply Selection: ON"
);